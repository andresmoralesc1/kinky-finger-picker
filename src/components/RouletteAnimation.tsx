import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Animated, StyleSheet, Dimensions, Platform } from 'react-native';
import { Player, GameMode, GroupInteractionContext, PlayerPair } from '../types';
import * as Haptics from 'expo-haptics';
import { soundManager } from '../utils/sounds';
import { useLanguage } from '../context/LanguageContext';

interface Props {
  players: Player[];
  mode?: GameMode;
  arenaWidth?: number;
  arenaHeight?: number;
  isPortraitSplit?: boolean;
  onComplete: (selectedPlayer: Player, targetPlayer: Player, groupContext?: GroupInteractionContext) => void;
}

const isJest = Boolean(
  typeof process !== 'undefined' &&
    process.env &&
    (process.env.JEST_WORKER_ID || process.env.NODE_ENV === 'test')
);

export default function RouletteAnimation({
  players,
  mode = 'hetero',
  arenaWidth,
  arenaHeight,
  isPortraitSplit = false,
  onComplete,
}: Props) {
  const { tr } = useLanguage();
  const win = Dimensions.get('window');
  const width = arenaWidth && arenaWidth > 0 ? arenaWidth : win.width;
  const height = arenaHeight && arenaHeight > 0 ? arenaHeight : win.height;
  const isGroupEven = players.length >= 4 && players.length % 2 === 0;

  // Separate players into Zone A (Female / Top or Left) and Zone B (Male / Bottom or Right)
  const isZoneA = (p: Player) => {
    if (p.gender === 'female') return true;
    if (p.gender === 'male') return false;
    return isPortraitSplit ? p.y < height / 2 : p.x < width / 2;
  };

  const leftSidePlayers = players.filter(isZoneA);
  const rightSidePlayers = players.filter((p) => !isZoneA(p));
  const hasBothSides = leftSidePlayers.length > 0 && rightSidePlayers.length > 0;

  const [highlightedLeftIdx, setHighlightedLeftIdx] = useState(0);
  const [highlightedRightIdx, setHighlightedRightIdx] = useState(0);
  const [highlightedAIdx, setHighlightedAIdx] = useState(0);
  const [highlightedBIdx, setHighlightedBIdx] = useState(players.length > 1 ? 1 : 0);
  const [isDone, setIsDone] = useState(false);

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const bannerAnim = useRef(new Animated.Value(0)).current;

  const leftIdxRef = useRef(0);
  const rightIdxRef = useRef(0);
  const aIdxRef = useRef(0);
  const bIdxRef = useRef(players.length > 1 ? 1 : 0);
  const timeoutsRef = useRef<Set<NodeJS.Timeout>>(new Set());

  useEffect(() => {
    // Crisp, suspenseful deceleration curve: rapid scan -> dramatic slow-down -> lock-in
    let delay = 140;
    let iterations = 0;
    const maxIterations = 13 + Math.floor(Math.random() * 5);

    const safeTimeout = (cb: () => void, ms: number) => {
      const id = setTimeout(() => {
        timeoutsRef.current.delete(id);
        cb();
      }, ms);
      timeoutsRef.current.add(id);
      return id;
    };

    const cycle = () => {
      safeTimeout(() => {
        iterations++;

        if (iterations > maxIterations * 0.55) {
          delay += 52;
        }

        if (hasBothSides) {
          const nextL = (leftIdxRef.current + 1) % leftSidePlayers.length;
          const nextR = (rightIdxRef.current + 1) % rightSidePlayers.length;
          leftIdxRef.current = nextL;
          rightIdxRef.current = nextR;
          setHighlightedLeftIdx(nextL);
          setHighlightedRightIdx(nextR);
        } else {
          const nextA = (aIdxRef.current + 1) % players.length;
          let nextB = (bIdxRef.current + 1) % players.length;
          if (nextB === nextA && players.length > 1) {
            nextB = (nextB + 1) % players.length;
          }
          aIdxRef.current = nextA;
          bIdxRef.current = nextB;
          setHighlightedAIdx(nextA);
          setHighlightedBIdx(nextB);
        }

        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        soundManager.playSound('tick');

        Animated.sequence([
          Animated.timing(scaleAnim, {
            toValue: 1.24,
            duration: 95,
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: 95,
            useNativeDriver: true,
          }),
        ]).start();

        if (iterations < maxIterations) {
          cycle();
        } else {
          setIsDone(true);
          safeTimeout(() => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
            soundManager.playSound('winner');

            Animated.parallel([
              Animated.spring(scaleAnim, {
                toValue: 1.38,
                tension: 50,
                friction: 5,
                useNativeDriver: true,
              }),
              Animated.timing(glowAnim, {
                toValue: 1,
                duration: 380,
                useNativeDriver: true,
              }),
              Animated.spring(bannerAnim, {
                toValue: 1,
                tension: 75,
                friction: 8,
                useNativeDriver: true,
              }),
            ]).start(() => {
              safeTimeout(() => {
                if (isGroupEven) {
                  const pairs: PlayerPair[] = [];
                  if (hasBothSides && leftSidePlayers.length === rightSidePlayers.length) {
                    const shuffledL = [...leftSidePlayers].sort(() => 0.5 - Math.random());
                    const shuffledR = [...rightSidePlayers].sort(() => 0.5 - Math.random());
                    for (let i = 0; i < shuffledL.length; i++) {
                      pairs.push({
                        pairIndex: i + 1,
                        player1: shuffledL[i],
                        player2: shuffledR[i],
                      });
                    }
                  } else {
                    const shuffled = [...players].sort(() => 0.5 - Math.random());
                    for (let i = 0; i < shuffled.length; i += 2) {
                      pairs.push({
                        pairIndex: i / 2 + 1,
                        player1: shuffled[i],
                        player2: shuffled[i + 1],
                      });
                    }
                  }

                  const modes: Array<'couples' | 'all_vs_one' | 'single_pair' | 'cross_couples'> = [
                    'all_vs_one',
                    'couples',
                    'single_pair',
                    'cross_couples',
                  ];
                  const chosenMode = modes[Math.floor(Math.random() * modes.length)];

                  const randomSoloIndex = Math.floor(Math.random() * players.length);
                  const soloPlayer = players[randomSoloIndex];
                  const groupMembers = players.filter((_, idx) => idx !== randomSoloIndex);

                  let title = '';
                  let targetDescription = '';

                  switch (chosenMode) {
                    case 'all_vs_one':
                      title = tr(
                        `TODOS CONTRA UNO (${players.length - 1} PARA 1)`,
                        `ALL VS ONE (${players.length - 1} ON 1)`
                      );
                      targetDescription = tr(
                        `1 jugador en el blanco frente a los otros ${players.length - 1}.`,
                        `1 player in the spotlight against the other ${players.length - 1}.`
                      );
                      break;
                    case 'single_pair':
                      title = tr('PAREJA ELEGIDA DEL GRUPO', 'FEATURED GROUP PAIR');
                      targetDescription = tr(
                        'Esta pareja pasa al centro. Los demás son jueces.',
                        'This pair takes center stage. Everyone else judges.'
                      );
                      break;
                    case 'cross_couples':
                      title = tr('INTERCAMBIO CRUZADO', 'CROSS-PAIR SWITCH');
                      targetDescription = tr(
                        'Conexión cruzada entre participantes de distintas parejas.',
                        'Cross-connection between players from different pairs.'
                      );
                      break;
                    case 'couples':
                    default:
                      title =
                        players.length === 4
                          ? tr('DUELO DE PAREJAS (2vs2)', 'COUPLES DUEL (2v2)')
                          : tr(
                              `DINÁMICA DE ${pairs.length} PAREJAS`,
                              `${pairs.length}-PAIR GROUP ROUND`
                            );
                      targetDescription = tr(
                        'Todas las parejas participan al mismo tiempo.',
                        'All pairs play together or face off.'
                      );
                      break;
                  }

                  const groupContext: GroupInteractionContext = {
                    totalPlayers: players.length,
                    pairs,
                    interactionType: chosenMode,
                    title,
                    targetDescription,
                    soloPlayer,
                    groupMembers,
                  };

                  if (chosenMode === 'all_vs_one') {
                    onComplete(soloPlayer, groupMembers[0], groupContext);
                  } else if (chosenMode === 'cross_couples' && pairs.length >= 2) {
                    onComplete(pairs[0].player1, pairs[1].player2, groupContext);
                  } else {
                    onComplete(pairs[0].player1, pairs[0].player2, groupContext);
                  }
                } else {
                  let actor: Player;
                  let target: Player;

                  if (hasBothSides) {
                    const left = leftSidePlayers[leftIdxRef.current];
                    const right = rightSidePlayers[rightIdxRef.current];
                    const leftActs = Math.random() < 0.5;
                    actor = leftActs ? left : right;
                    target = leftActs ? right : left;
                  } else {
                    actor = players[aIdxRef.current];
                    target = players[bIdxRef.current] || players[(aIdxRef.current + 1) % players.length];
                  }

                  onComplete(actor, target);
                }
              }, 950);
            });
          }, 260);
        }
      }, delay);
    };

    cycle();

    return () => {
      timeoutsRef.current.forEach((t) => clearTimeout(t));
      timeoutsRef.current.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const highlightedPlayers: Player[] = (() => {
    if (isGroupEven && isDone) return players;
    if (hasBothSides) {
      return [leftSidePlayers[highlightedLeftIdx], rightSidePlayers[highlightedRightIdx]].filter(
        Boolean
      );
    }
    return [players[highlightedAIdx], players[highlightedBIdx]].filter(Boolean);
  })();

  const highlightedIds = new Set(highlightedPlayers.map((p) => p.id));

  return (
    <View style={styles.container} pointerEvents="none">
      {/* Controlled dark scrim keeping non-selected fingers faintly legible */}
      <View style={[styles.overlay, isDone && styles.overlayDone]} />

      {/* Luminous SVG connection beam between currently highlighted pair */}
      {Platform.OS === 'web' && !isJest && highlightedPlayers.length >= 2 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
          }}
        >
          <svg width={width} height={height} style={{ display: 'block', width: '100%', height: '100%' }}>
            <defs>
              <linearGradient id="rouletteBeam" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={highlightedPlayers[0].color} />
                <stop offset="100%" stopColor={highlightedPlayers[1].color} />
              </linearGradient>
            </defs>
            {highlightedPlayers.length === 2 ? (
              <>
                <line
                  x1={highlightedPlayers[0].x}
                  y1={highlightedPlayers[0].y}
                  x2={highlightedPlayers[1].x}
                  y2={highlightedPlayers[1].y}
                  stroke="url(#rouletteBeam)"
                  strokeWidth={isDone ? 8 : 3}
                  strokeOpacity={isDone ? 0.55 : 0.35}
                  strokeLinecap="round"
                />
                <line
                  x1={highlightedPlayers[0].x}
                  y1={highlightedPlayers[0].y}
                  x2={highlightedPlayers[1].x}
                  y2={highlightedPlayers[1].y}
                  stroke="#FFFFFF"
                  strokeWidth={isDone ? 2.5 : 1.2}
                  strokeOpacity={isDone ? 0.95 : 0.65}
                  strokeDasharray={isDone ? undefined : '6 6'}
                  strokeLinecap="round"
                />
              </>
            ) : (
              highlightedPlayers.map((p, idx) => {
                const next = highlightedPlayers[(idx + 1) % highlightedPlayers.length];
                return (
                  <line
                    key={`${p.id}-${next.id}`}
                    x1={p.x}
                    y1={p.y}
                    x2={next.x}
                    y2={next.y}
                    stroke="#FFFFFF"
                    strokeWidth={2}
                    strokeOpacity={0.5}
                  />
                );
              })
            )}
          </svg>
        </div>
      )}

      {/* Candidate rings */}
      {players.map((player) => {
        const isHighlighted = highlightedIds.has(player.id);
        if (!isHighlighted) {
          return (
            <View
              key={player.id}
              style={[
                styles.dimmedRing,
                {
                  left: player.x - 44,
                  top: player.y - 44,
                  borderColor: player.color,
                },
              ]}
            />
          );
        }

        const glowDiameter = isDone ? 200 : 148;
        const ringDiameter = isDone ? 124 : 112;

        return (
          <View key={player.id} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Animated.View
              style={[
                styles.glow,
                {
                  width: glowDiameter,
                  height: glowDiameter,
                  borderRadius: glowDiameter / 2,
                  left: player.x - glowDiameter / 2,
                  top: player.y - glowDiameter / 2,
                  backgroundColor: player.color,
                  opacity: glowAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.32, 0.72],
                  }),
                },
              ]}
            />
            <Animated.View
              style={[
                styles.highlight,
                {
                  width: ringDiameter,
                  height: ringDiameter,
                  borderRadius: ringDiameter / 2,
                  left: player.x - ringDiameter / 2,
                  top: player.y - ringDiameter / 2,
                  borderColor: isDone ? '#FFFFFF' : player.color,
                  backgroundColor: isDone ? `${player.color}CC` : `${player.color}33`,
                  transform: [{ scale: scaleAnim }],
                },
                isDone && styles.winnerHighlightActive,
              ]}
            />
          </View>
        );
      })}

      {/* Center status banner */}
      <View style={styles.statusCenter} pointerEvents="none">
        {isDone ? (
          <Animated.View
            style={[
              styles.lockedBanner,
              {
                opacity: bannerAnim,
                transform: [
                  {
                    scale: bannerAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.85, 1],
                    }),
                  },
                ],
              },
            ]}
          >
            <Text style={styles.lockedTitle}>
              {isGroupEven ? tr('¡RONDA GRUPAL!', 'GROUP ROUND!') : tr('¡ELEGIDOS!', 'LOCKED IN!')}
            </Text>
            <Text style={styles.lockedSubtitle}>
              {tr('Preparando el reto...', 'Drawing your challenge...')}
            </Text>
          </Animated.View>
        ) : (
          <View style={styles.scanningBanner}>
            <Text style={styles.scanningText}>{tr('Eligiendo...', 'Selecting...')}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.62)',
  },
  overlayDone: {
    backgroundColor: 'rgba(0,0,0,0.78)',
  },
  dimmedRing: {
    position: 'absolute',
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 2,
    opacity: 0.24,
  },
  glow: {
    position: 'absolute',
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.85,
    shadowRadius: 24,
    elevation: 20,
  },
  highlight: {
    position: 'absolute',
    borderWidth: 4,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 18,
    elevation: 18,
  },
  winnerHighlightActive: {
    borderWidth: 5,
    shadowColor: '#FFFFFF',
    shadowOpacity: 1,
    shadowRadius: 28,
    elevation: 24,
  },
  statusCenter: {
    position: 'absolute',
    left: 20,
    right: 20,
    top: '50%',
    marginTop: -36,
    alignItems: 'center',
  },
  scanningBanner: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  scanningText: {
    color: '#D4D4D8',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  lockedBanner: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 20,
    backgroundColor: 'rgba(9, 9, 12, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
  },
  lockedTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  lockedSubtitle: {
    color: '#A1A1AA',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },
});
