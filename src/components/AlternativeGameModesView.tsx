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
import { useLanguage } from '../context/LanguageContext';
import { soundManager } from '../utils/sounds';
import { ModernIcon } from './ui/ModernIcon';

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
  const { tr } = useLanguage();
  const palette = theme.colors.playerColors;

  const defaultP1 = tr('Persona 1', 'Partner 1');
  const defaultP2 = tr('Persona 2', 'Partner 2');

  // Couple mode state
  const [partner1, setPartner1] = useState(customNames[0] || defaultP1);
  const [partner2, setPartner2] = useState(customNames[1] || defaultP2);
  const [editingCouple, setEditingCouple] = useState(false);

  // Roulette mode state
  const [newName, setNewName] = useState('');
  const [isSpinning, setIsSpinning] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState<number | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const spinTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!editingCouple) {
      setPartner1(customNames[0] || defaultP1);
      setPartner2(customNames[1] || defaultP2);
    }
  }, [customNames, editingCouple, defaultP1, defaultP2]);

  useEffect(() => {
    return () => {
      if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
    };
  }, []);

  const rouletteRoster = customNames.length >= 2
    ? customNames
    : [
        tr('Jugador 1', 'Player 1'),
        tr('Jugador 2', 'Player 2'),
        tr('Jugador 3', 'Player 3'),
        tr('Jugador 4', 'Player 4'),
      ];

  const saveCoupleNames = () => {
    const n1 = partner1.trim() || defaultP1;
    const n2 = partner2.trim() || defaultP2;
    setPartner1(n1);
    setPartner2(n2);
    const rest = customNames.slice(2);
    onUpdateCustomNames([n1, n2, ...rest]);
    setEditingCouple(false);
    soundManager.playSound('tap');
  };

  const launchCoupleTurn = (randomTurn: boolean = false) => {
    const n1 = partner1.trim() || defaultP1;
    const n2 = partner2.trim() || defaultP2;
    const turn = randomTurn ? (Math.random() < 0.5 ? 0 : 1) : coupleTurnIndex % 2;

    const p1: Player = { id: 2001, x: 0, y: 0, color: palette[0] || '#E50914', name: n1 };
    const p2: Player = { id: 2002, x: 0, y: 0, color: palette[1] || '#8B5CF6', name: n2 };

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
        Animated.timing(pulseAnim, { toValue: 1.06, duration: 55, useNativeDriver: true }),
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
          color: palette[targetIdx % palette.length] || '#3B82F6',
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
        <View style={[styles.panel, { backgroundColor: theme.colors.cardBackground }]}>
          <Text style={styles.modeKicker}>{tr('Modo solo pareja', 'Couples only mode')}</Text>
          <Text style={styles.panelTitle}>{tr('Turnos 1 contra 1', '1 vs 1 Turns')}</Text>

          {editingCouple ? (
            <View style={styles.editCoupleBox}>
              <TextInput
                style={styles.input}
                value={partner1}
                onChangeText={setPartner1}
                placeholder={tr('Nombre persona 1', 'Partner 1 name')}
                placeholderTextColor="#71717A"
              />
              <TextInput
                style={styles.input}
                value={partner2}
                onChangeText={setPartner2}
                placeholder={tr('Nombre persona 2', 'Partner 2 name')}
                placeholderTextColor="#71717A"
              />
              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: theme.colors.primary }]}
                onPress={saveCoupleNames}
              >
                <Text style={styles.saveBtnText}>{tr('Guardar nombres', 'Save names')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={styles.versusRow}>
                <View
                  style={[
                    styles.partnerCard,
                    activeTurn === 0 && { borderColor: theme.colors.primary, backgroundColor: '#120A0D' },
                  ]}
                >
                  <View style={[styles.avatarCircle, { backgroundColor: palette[0] || '#E50914' }]}>
                    <Text style={styles.avatarLetter}>{partner1.charAt(0).toUpperCase()}</Text>
                  </View>
                  <Text style={styles.partnerName} numberOfLines={1}>{partner1}</Text>
                  <Text style={styles.partnerRole}>
                    {activeTurn === 0 ? tr('Su turno', 'Your turn') : tr('Espera', 'Waiting')}
                  </Text>
                </View>

                <View style={styles.versusHeartWrap}>
                  <ModernIcon name="heart" size={22} color={theme.colors.primary} />
                </View>

                <View
                  style={[
                    styles.partnerCard,
                    activeTurn === 1 && { borderColor: theme.colors.primary, backgroundColor: '#120A0D' },
                  ]}
                >
                  <View style={[styles.avatarCircle, { backgroundColor: palette[1] || '#8B5CF6' }]}>
                    <Text style={styles.avatarLetter}>{partner2.charAt(0).toUpperCase()}</Text>
                  </View>
                  <Text style={styles.partnerName} numberOfLines={1}>{partner2}</Text>
                  <Text style={styles.partnerRole}>
                    {activeTurn === 1 ? tr('Su turno', 'Your turn') : tr('Espera', 'Waiting')}
                  </Text>
                </View>
              </View>

              <Text style={styles.turnBanner}>
                {tr('Turno de ', 'Up now: ')}
                <Text style={{ color: theme.colors.primary, fontWeight: '800' }}>{actorName}</Text>
                {tr(' con ', ' with ')}
                {targetName}
              </Text>

              <TouchableOpacity
                style={styles.primaryActionWrap}
                onPress={() => launchCoupleTurn(false)}
                activeOpacity={0.86}
              >
                <LinearGradient
                  colors={theme.colors.gradients.primary}
                  style={styles.primaryActionGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                >
                  <View style={styles.btnIconRow}>
                    <Text style={styles.primaryActionText}>
                      {tr('Sacar Carta', 'Draw Card')}
                    </Text>
                    <ModernIcon name="arrow-right" size={18} color="#FFFFFF" />
                  </View>
                </LinearGradient>
              </TouchableOpacity>

              <View style={styles.secondaryRow}>
                <TouchableOpacity style={styles.secondaryActionBtn} onPress={() => launchCoupleTurn(true)}>
                  <View style={styles.btnIconRow}>
                    <ModernIcon name="shuffle" size={15} color="#E4E4E7" />
                    <Text style={styles.secondaryActionText}>{tr('Turno al azar', 'Random turn')}</Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity style={styles.secondaryActionBtn} onPress={() => setEditingCouple(true)}>
                  <View style={styles.btnIconRow}>
                    <ModernIcon name="edit" size={15} color="#E4E4E7" />
                    <Text style={styles.secondaryActionText}>{tr('Editar nombres', 'Edit names')}</Text>
                  </View>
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
      <View style={[styles.panel, { backgroundColor: theme.colors.cardBackground }]}>
        <Text style={styles.modeKicker}>{tr('Ruleta de nombres', 'Name roulette')}</Text>
        <Text style={styles.panelTitle}>{tr('¿Quién será elegido?', 'Who gets picked?')}</Text>
        <Text style={styles.panelSub}>
          {tr(
            'Ideal para jugar desde la mesa o computadora sin poner varios dedos a la vez.',
            'Great for tabletop or desktop play without placing fingers on screen.'
          )}
        </Text>

        {/* Quick add player */}
        <View style={styles.addRow}>
          <TextInput
            style={styles.addInput}
            placeholder={tr('Agregar jugador (ej. Sofía)', 'Add player (e.g. Alex)')}
            placeholderTextColor="#71717A"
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
            <View style={styles.btnIconRow}>
              <ModernIcon name="plus" size={15} color="#FFFFFF" />
              <Text style={styles.addBtnText}>{tr('Añadir', 'Add')}</Text>
            </View>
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
                    borderColor: isHighlighted ? '#FFFFFF' : 'rgba(255,255,255,0.12)',
                    backgroundColor: isHighlighted ? color : '#000000',
                    transform: [{ scale: isHighlighted ? pulseAnim : 1 }],
                  },
                ]}
              >
                <View style={[styles.chipDot, { backgroundColor: isHighlighted ? '#FFFFFF' : color }]} />
                <Text style={[styles.chipName, isHighlighted && { color: '#FFFFFF', fontWeight: '800' }]} numberOfLines={1}>
                  {name}
                </Text>
                {canDelete && !isSpinning && (
                  <TouchableOpacity
                    onPress={() => handleRemoveRoulettePlayer(idx)}
                    style={styles.chipRemove}
                    accessibilityLabel={tr(`Eliminar ${name}`, `Remove ${name}`)}
                  >
                    <ModernIcon name="x" size={13} color="#71717A" />
                  </TouchableOpacity>
                )}
              </Animated.View>
            );
          })}
        </View>

        {customNames.length < 2 && (
          <Text style={styles.defaultHint}>
            {tr(
              'Usando nombres de ejemplo. Añade al menos 2 nombres reales arriba.',
              'Using sample names. Add at least 2 real names above to personalize.'
            )}
          </Text>
        )}

        <TouchableOpacity
          style={[styles.primaryActionWrap, isSpinning && { opacity: 0.7 }]}
          onPress={startRouletteSpin}
          disabled={isSpinning}
          activeOpacity={0.86}
        >
          <LinearGradient
            colors={theme.colors.gradients.primary}
            style={styles.primaryActionGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <View style={styles.btnIconRow}>
              <ModernIcon name="refresh" size={17} color="#FFFFFF" />
              <Text style={styles.primaryActionText}>
                {isSpinning ? tr('Girando ruleta...', 'Spinning...') : tr('Girar Ruleta', 'Spin Wheel')}
              </Text>
            </View>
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
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.09)',
    alignItems: 'center',
  },
  modeKicker: {
    color: '#A1A1AA',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  panelTitle: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '800',
    letterSpacing: -0.5,
    textAlign: 'center',
    marginBottom: 6,
  },
  panelSub: {
    color: '#A1A1AA',
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 20,
  },
  versusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    width: '100%',
    marginVertical: 16,
  },
  partnerCard: {
    flex: 1,
    backgroundColor: '#000000',
    borderRadius: 18,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.09)',
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  avatarLetter: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },
  partnerName: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '700',
  },
  partnerRole: {
    color: '#A1A1AA',
    fontSize: 12,
    marginTop: 3,
    fontWeight: '500',
  },
  versusHeartWrap: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  turnBanner: {
    color: '#D4D4D8',
    fontSize: 14.5,
    textAlign: 'center',
    marginBottom: 18,
    fontWeight: '500',
  },
  editCoupleBox: {
    width: '100%',
    gap: 12,
    marginTop: 10,
  },
  input: {
    backgroundColor: '#000000',
    color: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  saveBtn: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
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
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  secondaryActionBtn: {
    flex: 1,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  secondaryActionText: {
    color: '#E4E4E7',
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
    backgroundColor: '#000000',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: '#FFFFFF',
    fontSize: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  addBtn: {
    borderRadius: 14,
    paddingHorizontal: 15,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 44,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  rosterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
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
    borderRadius: 14,
    borderWidth: 1,
  },
  chipDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  chipName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    maxWidth: 130,
  },
  chipRemove: {
    paddingLeft: 4,
  },
  chipRemoveText: {
    color: '#71717A',
    fontSize: 12,
    fontWeight: '800',
  },
  defaultHint: {
    color: '#71717A',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 14,
  },
});
