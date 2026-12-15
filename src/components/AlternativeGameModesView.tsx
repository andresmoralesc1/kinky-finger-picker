import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Player } from '../types';
import { useTheme } from '../context/ThemeContext';
import { soundManager } from '../utils/sounds';

interface Props {
  mode: 'couple' | 'roulette';
  customNames: string[];
  onUpdateCustomNames: (names: string[]) => void;
  coupleTurnIndex: number;
  onAdvanceCoupleTurn: () => void;
  onPlayerSelected: (player: Player, targetPlayer?: Player) => void;
}

export default function AlternativeGameModesView({
  mode,
  customNames,
  onUpdateCustomNames,
  coupleTurnIndex,
  onAdvanceCoupleTurn,
  onPlayerSelected,
}: Props) {
  const { theme } = useTheme();
  const palette = theme.colors.playerColors;

  // Couple mode state
  const [partner1, setPartner1] = useState(customNames[0] || 'Persona 1');
  const [partner2, setPartner2] = useState(customNames[1] || 'Persona 2');
  const [editingCouple, setEditingCouple] = useState(false);

  // Roulette mode state
  const [newName, setNewName] = useState('');
  const [isSpinning, setIsSpinning] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState<number | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const spinTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!editingCouple) {
      setPartner1(customNames[0] || 'Persona 1');
      setPartner2(customNames[1] || 'Persona 2');
    }
  }, [customNames, editingCouple]);

  useEffect(() => {
    return () => {
      if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
    };
  }, []);

  const rouletteRoster = customNames.length >= 2
    ? customNames
    : ['Jugador 1', 'Jugador 2', 'Jugador 3', 'Jugador 4'];

  const saveCoupleNames = () => {
    const n1 = partner1.trim() || 'Persona 1';
    const n2 = partner2.trim() || 'Persona 2';
    setPartner1(n1);
    setPartner2(n2);
    const rest = customNames.slice(2);
    onUpdateCustomNames([n1, n2, ...rest]);
    setEditingCouple(false);
    soundManager.playSound('tap');
  };

  const launchCoupleTurn = (randomTurn: boolean = false) => {
    const n1 = partner1.trim() || 'Persona 1';
    const n2 = partner2.trim() || 'Persona 2';
    const turn = randomTurn ? (Math.random() < 0.5 ? 0 : 1) : coupleTurnIndex % 2;

    const p1: Player = { id: 2001, x: 0, y: 0, color: palette[0] || '#E50914', name: n1 };
    const p2: Player = { id: 2002, x: 0, y: 0, color: palette[1] || '#8338EC', name: n2 };

    soundManager.playSound('winner');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});

    if (!randomTurn) {
      onAdvanceCoupleTurn();
    }

    if (turn === 0) {
      onPlayerSelected(p1, p2);
    } else {
      onPlayerSelected(p2, p1);
    }
  };

  const handleAddRoulettePlayer = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    if (customNames.includes(trimmed)) {
      setNewName('');
      return;
    }
    onUpdateCustomNames([...customNames, trimmed]);
    setNewName('');
    soundManager.playSound('tap');
  };

  const handleRemoveRoulettePlayer = (idx: number) => {
    onUpdateCustomNames(customNames.filter((_, i) => i !== idx));
    soundManager.playSound('tap');
  };

  const startRouletteSpin = () => {
    if (isSpinning || rouletteRoster.length < 2) return;
    setIsSpinning(true);
    soundManager.playSound('roulette');

    const totalSteps = 16 + Math.floor(Math.random() * 8);
    let step = 0;
    let currentIdx = Math.floor(Math.random() * rouletteRoster.length);

    const runStep = () => {
      currentIdx = (currentIdx + 1) % rouletteRoster.length;
      setHighlightedIdx(currentIdx);
      soundManager.playSound('tick');

      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.07, duration: 55, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 55, useNativeDriver: true }),
      ]).start();

      step += 1;
      if (step < totalSteps) {
        const delay = 65 + Math.floor((step / totalSteps) * 190);
        spinTimeoutRef.current = setTimeout(runStep, delay);
      } else {
        const winnerIdx = currentIdx;
        const otherIndices = rouletteRoster
          .map((_, i) => i)
          .filter(i => i !== winnerIdx);
        const targetIdx = otherIndices[Math.floor(Math.random() * otherIndices.length)];

        const winnerPlayer: Player = {
          id: 3001 + winnerIdx,
          x: 0,
          y: 0,
          color: palette[winnerIdx % palette.length] || '#E50914',
          name: rouletteRoster[winnerIdx],
        };
        const targetPlayer: Player = {
          id: 3001 + targetIdx,
          x: 0,
          y: 0,
          color: palette[targetIdx % palette.length] || '#3A86FF',
          name: rouletteRoster[targetIdx],
        };

        soundManager.playSound('winner');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

        spinTimeoutRef.current = setTimeout(() => {
          setIsSpinning(false);
          setHighlightedIdx(null);
          onPlayerSelected(winnerPlayer, targetPlayer);
        }, 480);
      }
    };

    runStep();
  };

  useEffect(() => {
    if (mode !== 'roulette' || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      if (e.code === 'Space') {
        e.preventDefault();
        startRouletteSpin();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, isSpinning, rouletteRoster.length]);

  if (mode === 'couple') {
    const activeTurn = coupleTurnIndex % 2;
    const actorName = activeTurn === 0 ? partner1 : partner2;
    const targetName = activeTurn === 0 ? partner2 : partner1;

    return (
      <ScrollView contentContainerStyle={styles.scrollCenter} showsVerticalScrollIndicator={false}>
        <View style={[styles.panel, { backgroundColor: theme.colors.cardBackground, borderColor: theme.colors.borderColor }]}>
          <Text style={styles.modeKicker}>💘 MODO SOLO PAREJA</Text>
          <Text style={styles.panelTitle}>Turnos 1 contra 1</Text>

          {editingCouple ? (
            <View style={styles.editCoupleBox}>
              <TextInput
                style={styles.input}
                value={partner1}
                onChangeText={setPartner1}
                placeholder="Nombre persona 1"
                placeholderTextColor="rgba(255,255,255,0.45)"
              />
              <TextInput
                style={styles.input}
                value={partner2}
                onChangeText={setPartner2}
                placeholder="Nombre persona 2"
                placeholderTextColor="rgba(255,255,255,0.45)"
              />
              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: theme.colors.primary }]}
                onPress={saveCoupleNames}
              >
                <Text style={styles.saveBtnText}>Guardar nombres</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={styles.versusRow}>
                <View
                  style={[
                    styles.partnerCard,
                    activeTurn === 0 && { borderColor: theme.colors.primary, backgroundColor: 'rgba(255,255,255,0.1)' },
                  ]}
                >
                  <View style={[styles.avatarCircle, { backgroundColor: palette[0] || '#E50914' }]}>
                    <Text style={styles.avatarLetter}>{partner1.charAt(0).toUpperCase()}</Text>
                  </View>
                  <Text style={styles.partnerName} numberOfLines={1}>{partner1}</Text>
                  <Text style={styles.partnerRole}>{activeTurn === 0 ? 'Su turno ✨' : 'Espera'}</Text>
                </View>

                <Text style={styles.versusHeart}>💘</Text>

                <View
                  style={[
                    styles.partnerCard,
                    activeTurn === 1 && { borderColor: theme.colors.primary, backgroundColor: 'rgba(255,255,255,0.1)' },
                  ]}
                >
                  <View style={[styles.avatarCircle, { backgroundColor: palette[1] || '#8338EC' }]}>
                    <Text style={styles.avatarLetter}>{partner2.charAt(0).toUpperCase()}</Text>
                  </View>
                  <Text style={styles.partnerName} numberOfLines={1}>{partner2}</Text>
                  <Text style={styles.partnerRole}>{activeTurn === 1 ? 'Su turno ✨' : 'Espera'}</Text>
                </View>
              </View>

              <Text style={styles.turnBanner}>
                Ahora le toca a <Text style={{ color: theme.colors.primary, fontWeight: '900' }}>{actorName}</Text> con {targetName}
              </Text>

              <TouchableOpacity
                style={styles.primaryActionWrap}
                onPress={() => launchCoupleTurn(false)}
                activeOpacity={0.88}
              >
                <LinearGradient
                  colors={theme.colors.gradients.primary}
                  style={styles.primaryActionGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                >
                  <Text style={styles.primaryActionText}>Sacar Reto / Verdad →</Text>
                </LinearGradient>
              </TouchableOpacity>

              <View style={styles.secondaryRow}>
                <TouchableOpacity style={styles.secondaryActionBtn} onPress={() => launchCoupleTurn(true)}>
                  <Text style={styles.secondaryActionText}>🎲 Turno al azar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.secondaryActionBtn} onPress={() => setEditingCouple(true)}>
                  <Text style={styles.secondaryActionText}>✏️ Editar nombres</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      </ScrollView>
    );
  }

  // Name Roulette Mode
  return (
    <ScrollView contentContainerStyle={styles.scrollCenter} showsVerticalScrollIndicator={false}>
      <View style={[styles.panel, { backgroundColor: theme.colors.cardBackground, borderColor: theme.colors.borderColor }]}>
        <Text style={styles.modeKicker}>🎡 RULETA DE NOMBRES</Text>
        <Text style={styles.panelTitle}>¿Quién será elegido?</Text>
        <Text style={styles.panelSub}>
          Ideal para jugar desde la mesa o computadora sin poner varios dedos a la vez.
        </Text>

        {/* Quick add player */}
        <View style={styles.addRow}>
          <TextInput
            style={styles.addInput}
            placeholder="Agregar jugador (ej. Sofía)"
            placeholderTextColor="rgba(255,255,255,0.45)"
            value={newName}
            onChangeText={setNewName}
            onSubmitEditing={handleAddRoulettePlayer}
            editable={!isSpinning}
          />
          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: theme.colors.primary }]}
            onPress={handleAddRoulettePlayer}
            disabled={isSpinning}
          >
            <Text style={styles.addBtnText}>+ Añadir</Text>
          </TouchableOpacity>
        </View>

        {/* Roster Grid */}
        <View style={styles.rosterGrid}>
          {rouletteRoster.map((name, idx) => {
            const isHighlighted = highlightedIdx === idx;
            const color = palette[idx % palette.length] || '#E50914';
            const canDelete = customNames.length > 0;
            return (
              <Animated.View
                key={`${name}-${idx}`}
                style={[
                  styles.rosterChip,
                  {
                    borderColor: isHighlighted ? '#fff' : color,
                    backgroundColor: isHighlighted ? color : 'rgba(255,255,255,0.06)',
                    transform: [{ scale: isHighlighted ? pulseAnim : 1 }],
                  },
                ]}
              >
                <View style={[styles.chipDot, { backgroundColor: isHighlighted ? '#fff' : color }]} />
                <Text style={[styles.chipName, isHighlighted && { color: '#fff', fontWeight: '900' }]} numberOfLines={1}>
                  {name}
                </Text>
                {canDelete && !isSpinning && (
                  <TouchableOpacity
                    onPress={() => handleRemoveRoulettePlayer(idx)}
                    style={styles.chipRemove}
                    accessibilityLabel={`Eliminar ${name}`}
                  >
                    <Text style={styles.chipRemoveText}>✕</Text>
                  </TouchableOpacity>
                )}
              </Animated.View>
            );
          })}
        </View>

        {customNames.length < 2 && (
          <Text style={styles.defaultHint}>
            Usando nombres de ejemplo. Añade al menos 2 nombres reales arriba para personalizar.
          </Text>
        )}

        <TouchableOpacity
          style={[styles.primaryActionWrap, isSpinning && { opacity: 0.7 }]}
          onPress={startRouletteSpin}
          disabled={isSpinning}
          activeOpacity={0.88}
        >
          <LinearGradient
            colors={theme.colors.gradients.primary}
            style={styles.primaryActionGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.primaryActionText}>
              {isSpinning ? '🎡 Girando ruleta...' : '🎡 Girar Ruleta'}
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollCenter: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 108,
    paddingBottom: 32,
  },
  panel: {
    width: '100%',
    maxWidth: 540,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  modeKicker: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 6,
  },
  panelTitle: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 6,
  },
  panelSub: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 18,
  },
  versusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    width: '100%',
    marginVertical: 14,
  },
  partnerCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 18,
    padding: 14,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  avatarCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  avatarLetter: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '900',
  },
  partnerName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
  },
  partnerRole: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    marginTop: 3,
    fontWeight: '600',
  },
  versusHeart: {
    fontSize: 28,
  },
  turnBanner: {
    color: 'rgba(255,255,255,0.86)',
    fontSize: 15,
    textAlign: 'center',
    marginBottom: 18,
    fontWeight: '600',
  },
  editCoupleBox: {
    width: '100%',
    gap: 12,
    marginTop: 10,
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    color: '#fff',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  saveBtn: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
  },
  primaryActionWrap: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 12,
  },
  primaryActionGradient: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryActionText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  secondaryActionBtn: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  secondaryActionText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  addRow: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
    marginBottom: 16,
  },
  addInput: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: '#fff',
    fontSize: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  addBtn: {
    borderRadius: 14,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 44,
  },
  addBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800',
  },
  rosterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
    width: '100%',
    marginBottom: 16,
  },
  rosterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  chipDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  chipName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
    maxWidth: 130,
  },
  chipRemove: {
    paddingLeft: 4,
  },
  chipRemoveText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    fontWeight: '800',
  },
  defaultHint: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 14,
  },
});
