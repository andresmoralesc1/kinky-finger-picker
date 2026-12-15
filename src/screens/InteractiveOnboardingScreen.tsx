import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableOpacity,
  GestureResponderEvent,
  Platform,
  useWindowDimensions,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Player } from '../types';
import { getRandomColor } from '../utils/colors';
import ConfettiEffect from '../components/ConfettiEffect';
import FingerTouchNode from '../components/FingerTouchNode';
import { soundManager } from '../utils/sounds';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { OpticAmbientGlow, OpticMeshCard } from '../components/ui/OpticSurface';
import { ModernIcon } from '../components/ui/ModernIcon';

interface Props {
  onComplete: () => void;
}

type OnboardingStep = 'welcome' | 'touch' | 'countdown' | 'selected' | 'question' | 'complete';

export default function InteractiveOnboardingScreen({ onComplete }: Props) {
  const { width, height } = useWindowDimensions();
  const { theme } = useTheme();
  const { tr } = useLanguage();
  const [step, setStep] = useState<OnboardingStep>('welcome');
  const [players, setPlayers] = useState<Player[]>([]);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.96)).current;
  const handsPulse = useRef(new Animated.Value(1)).current;
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const revealTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 340, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, tension: 65, friction: 9, useNativeDriver: true }),
    ]).start();

    return () => {
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
      if (revealTimeoutRef.current) clearTimeout(revealTimeoutRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (step !== 'touch') return;
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(handsPulse, { toValue: 1.08, duration: 820, useNativeDriver: true }),
        Animated.timing(handsPulse, { toValue: 1, duration: 820, useNativeDriver: true }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [step, handsPulse]);

  const selectPlayer = useCallback((currentPlayers: Player[]) => {
    if (currentPlayers.length === 0) return;
    const winner = currentPlayers[Math.floor(Math.random() * currentPlayers.length)];
    setSelectedPlayer(winner);
    setStep('selected');
    setShowConfetti(true);

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    soundManager.playSound('winner');

    revealTimeoutRef.current = setTimeout(() => {
      setShowConfetti(false);
      setStep('question');
    }, 1550);
  }, []);

  const startCountdown = useCallback(
    (currentPlayers: Player[]) => {
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
      setStep('countdown');
      setCountdown(3);

      countdownIntervalRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev === null || prev <= 1) {
            if (countdownIntervalRef.current) {
              clearInterval(countdownIntervalRef.current);
              countdownIntervalRef.current = null;
            }
            selectPlayer(currentPlayers);
            return null;
          }
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          soundManager.playSound('countdown');
          return prev - 1;
        });
      }, 850);
    },
    [selectPlayer]
  );

  const handleStart = () => {
    soundManager.playSound('tap');
    setPlayers([]);
    setStep('touch');
  };

  const triggerTouchDemo = useCallback(
    (coordsList: Array<{ x: number; y: number }>) => {
      if (step !== 'touch' || coordsList.length === 0) return;
      const used: string[] = [];
      let demoPlayers: Player[];

      if (coordsList.length >= 2) {
        demoPlayers = coordsList.slice(0, 2).map((pt, index) => {
          const color = getRandomColor(used);
          used.push(color);
          return { id: index, x: pt.x, y: pt.y, color };
        });
      } else {
        const pt = coordsList[0];
        const c1 = getRandomColor(used);
        used.push(c1);
        const c2 = getRandomColor(used);
        demoPlayers = [
          { id: 0, x: Math.max(70, pt.x - 78), y: pt.y, color: c1 },
          { id: 1, x: Math.min(width - 70, pt.x + 78), y: pt.y, color: c2 },
        ];
      }

      setPlayers(demoPlayers);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      soundManager.playSound('tap');
      startCountdown(demoPlayers);
    },
    [step, width, startCountdown]
  );

  const handleResponderGrant = (evt: GestureResponderEvent) => {
    if (step !== 'touch') return;
    const nativeEvt = evt.nativeEvent as any;
    const rawTouches = nativeEvt?.touches || [];

    if (rawTouches.length > 0) {
      const coords = rawTouches.map((t: any) => ({
        x: typeof t.locationX === 'number' ? t.locationX : t.pageX,
        y: typeof t.locationY === 'number' ? t.locationY : t.pageY,
      }));
      triggerTouchDemo(coords);
      return;
    }

    const x =
      typeof nativeEvt?.locationX === 'number'
        ? nativeEvt.locationX
        : nativeEvt?.pageX ?? width / 2;
    const y =
      typeof nativeEvt?.locationY === 'number'
        ? nativeEvt.locationY
        : nativeEvt?.pageY ?? height / 2;
    triggerTouchDemo([{ x, y }]);
  };

  const stepIndex =
    step === 'welcome'
      ? 1
      : step === 'touch' || step === 'countdown'
      ? 2
      : step === 'selected' || step === 'question'
      ? 3
      : 4;

  const ringSize = Math.min(108, Math.max(92, Math.round(Math.min(width, height) * 0.24)));

  return (
    <View
      style={styles.container}
      onStartShouldSetResponder={() => step === 'touch'}
      onResponderGrant={handleResponderGrant}
    >
      <OpticAmbientGlow color={selectedPlayer?.color || theme.colors.primary} intensity={0.22} showBottom />
      {showConfetti && <ConfettiEffect colors={[theme.colors.primary, '#FFD700', '#FFFFFF']} />}

      <View style={styles.topBar}>
        <View style={styles.progressCluster}>
          <Text style={styles.stepIndicator}>
            {tr(`Guía rápida · ${stepIndex}/4`, `Quick guide · ${stepIndex}/4`)}
          </Text>
          <View style={styles.dotsRow}>
            {[1, 2, 3, 4].map((dot) => (
              <View
                key={dot}
                style={[
                  styles.stepDot,
                  dot === stepIndex && [
                    styles.stepDotActive,
                    { backgroundColor: theme.colors.primary },
                  ],
                  dot < stepIndex && styles.stepDotPassed,
                ]}
              />
            ))}
          </View>
        </View>

        <TouchableOpacity
          style={styles.skipButton}
          onPress={onComplete}
          activeOpacity={0.75}
          accessibilityRole="button"
        >
          <Text style={styles.skipButtonText}>{tr('Saltar', 'Skip')}</Text>
          <ModernIcon name="arrow-right" size={15} color="#A1A1AA" strokeWidth={2} />
        </TouchableOpacity>
      </View>

      {step === 'welcome' && (
        <Animated.View
          style={[styles.centerContent, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}
        >
          <OpticMeshCard
            tone="extreme"
            luminous
            style={styles.cardWrap}
            contentStyle={styles.cardPanelInner}
          >
            <View style={styles.heroIconWrap}>
              <ModernIcon name="flame" size={38} color={theme.colors.primary} strokeWidth={1.7} />
            </View>
            <Text style={styles.welcomeTitle}>{tr('¿Cómo se juega?', 'How to Play')}</Text>
            <Text style={styles.welcomeSubtitle}>
              {tr(
                'Aprende en 15 segundos probando una ronda rápida en vivo.',
                'Learn in 15 seconds with a quick live practice round.'
              )}
            </Text>

            <View style={styles.bulletList}>
              {[
                {
                  num: '01',
                  text: tr(
                    'Todos apoyan un dedo en la pantalla (o usan la Ruleta / Pareja).',
                    'Everyone places a finger on the screen (or uses Spin / Couple mode).'
                  ),
                },
                {
                  num: '02',
                  text: tr(
                    'Tras la cuenta regresiva, la app elige quién actúa y con quién.',
                    'After the countdown, the app picks who goes and with whom.'
                  ),
                },
                {
                  num: '03',
                  text: tr(
                    'Cumple el reto para sumar puntos o paga un castigo divertido.',
                    'Complete the prompt for points or take a playful penalty.'
                  ),
                },
              ].map((item) => (
                <View key={item.num} style={styles.bulletRow}>
                  <Text style={[styles.bulletNum, { color: theme.colors.primary }]}>
                    {item.num}
                  </Text>
                  <Text style={styles.bulletItem}>{item.text}</Text>
                </View>
              ))}
            </View>

            <TouchableOpacity
              style={[styles.primaryButton, { backgroundColor: theme.colors.primary }]}
              onPress={handleStart}
              activeOpacity={0.86}
              accessibilityRole="button"
            >
              <Text style={styles.primaryButtonText}>{tr('Probar ahora', 'Try it now')}</Text>
              <ModernIcon name="arrow-right" size={18} color="#FFFFFF" strokeWidth={2.2} />
            </TouchableOpacity>
          </OpticMeshCard>
        </Animated.View>
      )}

      {(step === 'touch' || step === 'countdown') && (
        <>
          {step === 'touch' && (
            <View style={styles.overlayInstruction} pointerEvents="none">
              <Animated.View style={[styles.touchPromptIcon, { transform: [{ scale: handsPulse }] }]}>
                <ModernIcon name="hand" size={44} color={theme.colors.primary} strokeWidth={1.6} />
              </Animated.View>
              <Text style={styles.instructionText}>
                {Platform.OS === 'web'
                  ? tr('Toca o haz clic en la pantalla', 'Tap or click anywhere')
                  : tr('Apoya 2 dedos en la pantalla', 'Place 2 fingers on the screen')}
              </Text>
              <Text style={styles.instructionSubtext}>
                {Platform.OS === 'web'
                  ? tr(
                      'Simularemos 2 jugadores automáticamente',
                      'We will simulate 2 players automatically'
                    )
                  : tr('En cualquier zona que prefieras', 'Anywhere on the canvas')}
              </Text>
            </View>
          )}

          {players.map((player, idx) => (
            <FingerTouchNode
              key={player.id}
              player={player}
              index={idx}
              ringSize={ringSize}
              isCountingDown={countdown !== null}
              countdownValue={countdown}
              arenaHeight={height}
            />
          ))}

          {countdown !== null && (
            <View
              pointerEvents="none"
              style={[styles.countdownRing, { borderColor: theme.colors.primary }]}
            >
              <Text style={styles.countdownText}>{countdown}</Text>
            </View>
          )}
        </>
      )}

      {step === 'selected' && selectedPlayer && (
        <View style={styles.centerContent}>
          <OpticMeshCard
            tone="obsidian"
            luminous
            accentGlow={selectedPlayer.color}
            borderColor={selectedPlayer.color}
            style={styles.cardWrap}
            contentStyle={styles.cardPanelInner}
          >
            <ModernIcon name="sparkles" size={34} color={selectedPlayer.color} strokeWidth={1.75} />
            <Text style={styles.selectedTitle}>{tr('¡Jugador elegido!', 'Player selected!')}</Text>
            <View
              style={[
                styles.winnerRing,
                { borderColor: selectedPlayer.color, backgroundColor: `${selectedPlayer.color}24` },
              ]}
            >
              <View style={[styles.winnerCore, { backgroundColor: selectedPlayer.color }]}>
                <Text style={styles.winnerNumber}>{selectedPlayer.id + 1}</Text>
              </View>
            </View>
            <Text style={styles.selectedSubtitle}>
              {tr('Preparando tu primer reto...', 'Preparing your first card...')}
            </Text>
          </OpticMeshCard>
        </View>
      )}

      {step === 'question' && (
        <View style={styles.centerContent}>
          <OpticMeshCard
            tone="love"
            luminous
            borderColor={theme.colors.primary}
            style={styles.cardWrap}
            contentStyle={styles.cardPanelInner}
          >
            <Text style={[styles.questionType, { color: theme.colors.primary }]}>
              {tr('TU PRIMER RETO', 'YOUR FIRST PROMPT')}
            </Text>
            <Text style={styles.questionText}>
              {tr(
                'Dile a la persona a tu lado qué es lo que más te gusta de su personalidad.',
                'Tell the person next to you what you admire most about their personality.'
              )}
            </Text>
            <TouchableOpacity
              style={[styles.primaryButton, { backgroundColor: theme.colors.primary }]}
              onPress={() => {
                soundManager.playSound('complete');
                setStep('complete');
              }}
              activeOpacity={0.86}
              accessibilityRole="button"
            >
              <ModernIcon name="check" size={18} color="#FFFFFF" strokeWidth={2.4} />
              <Text style={styles.primaryButtonText}>{tr('¡Listo, entendido!', 'Got it!')}</Text>
            </TouchableOpacity>
          </OpticMeshCard>
        </View>
      )}

      {step === 'complete' && (
        <View style={styles.centerContent}>
          <OpticMeshCard
            tone="extreme"
            luminous
            style={styles.cardWrap}
            contentStyle={styles.cardPanelInner}
          >
            <View style={styles.heroIconWrap}>
              <ModernIcon name="sparkles" size={38} color={theme.colors.primary} strokeWidth={1.7} />
            </View>
            <Text style={styles.completeTitle}>
              {tr('¡Todo listo para jugar!', "You're all set!")}
            </Text>
            <Text style={styles.completeSubtitle}>
              {tr(
                'Ahora elige el modo de juego, ajusta las categorías y que empiece la noche.',
                'Now pick a game mode, tune your intensity, and start the night.'
              )}
            </Text>
            <TouchableOpacity
              style={[styles.primaryButton, { backgroundColor: theme.colors.primary }]}
              onPress={onComplete}
              activeOpacity={0.86}
              accessibilityRole="button"
            >
              <Text style={styles.primaryButtonText}>{tr('Ir a los Modos', 'Go to Modes')}</Text>
              <ModernIcon name="arrow-right" size={18} color="#FFFFFF" strokeWidth={2.2} />
            </TouchableOpacity>
          </OpticMeshCard>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    backgroundColor: '#000000',
  },
  topBar: {
    position: 'absolute',
    top: Platform.OS === 'web' ? 24 : 48,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 100,
  },
  progressCluster: {
    gap: 6,
  },
  stepIndicator: {
    color: '#A1A1AA',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  stepDotActive: {
    width: 20,
  },
  stepDotPassed: {
    backgroundColor: 'rgba(255,255,255,0.55)',
  },
  skipButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 44,
    paddingHorizontal: 10,
    backgroundColor: 'transparent',
  },
  skipButtonText: {
    color: '#A1A1AA',
    fontWeight: '700',
    fontSize: 13.5,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 84,
    paddingBottom: 28,
  },
  cardWrap: {
    width: '100%',
    maxWidth: 480,
  },
  cardPanelInner: {
    padding: 28,
    alignItems: 'center',
  },
  heroIconWrap: {
    marginBottom: 14,
  },
  welcomeTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: -0.4,
  },
  welcomeSubtitle: {
    fontSize: 14,
    color: '#A1A1AA',
    textAlign: 'center',
    marginBottom: 22,
    lineHeight: 21,
  },
  bulletList: {
    width: '100%',
    gap: 12,
    marginBottom: 26,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  bulletNum: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: 3,
    fontVariant: ['tabular-nums'],
  },
  bulletItem: {
    flex: 1,
    color: '#E4E4E7',
    fontSize: 14,
    lineHeight: 20,
  },
  primaryButton: {
    width: '100%',
    minHeight: 50,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  overlayInstruction: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  touchPromptIcon: {
    marginBottom: 16,
  },
  instructionText: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: -0.3,
  },
  instructionSubtext: {
    fontSize: 14,
    color: '#A1A1AA',
    textAlign: 'center',
  },
  countdownRing: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -64,
    marginTop: -64,
    width: 128,
    height: 128,
    borderRadius: 64,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  countdownText: {
    fontSize: 58,
    fontWeight: '800',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  selectedTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 12,
    marginBottom: 18,
    textAlign: 'center',
  },
  winnerRing: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 3,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
  },
  winnerCore: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.65)',
  },
  winnerNumber: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
  },
  selectedSubtitle: {
    fontSize: 14,
    color: '#A1A1AA',
    textAlign: 'center',
  },
  questionType: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
    marginBottom: 14,
  },
  questionText: {
    fontSize: 20,
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 29,
    fontWeight: '700',
    marginBottom: 24,
  },
  completeTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center',
  },
  completeSubtitle: {
    fontSize: 14,
    color: '#A1A1AA',
    marginBottom: 24,
    textAlign: 'center',
    lineHeight: 21,
  },
});
