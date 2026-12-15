import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SessionScoreEntry } from '../types';
import { useTheme } from '../context/ThemeContext';
import { soundManager } from '../utils/sounds';

interface Props {
  visible: boolean;
  scores: SessionScoreEntry[];
  roundCount: number;
  onClose: () => void;
  onResetSession: () => void;
}

export default function PartyScoreboardModal({
  visible,
  scores,
  roundCount,
  onClose,
  onResetSession,
}: Props) {
  const { theme } = useTheme();
  const [showSummary, setShowSummary] = useState(false);

  const sorted = [...scores].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    return b.completed - a.completed;
  });

  const mvp = sorted[0];
  const mostDrinks = [...scores].sort((a, b) => b.drinks - a.drinks)[0];
  const bestStreakPlayer = [...scores].sort((a, b) => b.bestStreak - a.bestStreak)[0];
  const totalDrinks = scores.reduce((sum, s) => sum + s.drinks, 0);
  const totalCompleted = scores.reduce((sum, s) => sum + s.completed, 0);

  const handleClose = () => {
    setShowSummary(false);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: theme.colors.cardBackground, borderColor: theme.colors.borderColor }]}>
          <LinearGradient
            colors={theme.colors.gradients.primary}
            style={styles.header}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View>
              <Text style={styles.headerTitle}>
                {showSummary ? '🎉 Resumen de la Noche' : '🏆 Marcador en Vivo'}
              </Text>
              <Text style={styles.headerSub}>
                {roundCount} {roundCount === 1 ? 'ronda jugada' : 'rondas jugadas'} · {totalCompleted} retos · {totalDrinks} castigos
              </Text>
            </View>
            <TouchableOpacity onPress={handleClose} style={styles.closeIconBtn} accessibilityRole="button" accessibilityLabel="Cerrar marcador">
              <Text style={styles.closeIconText}>✕</Text>
            </TouchableOpacity>
          </LinearGradient>

          <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent} showsVerticalScrollIndicator={false}>
            {sorted.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyEmoji}>🎲</Text>
                <Text style={styles.emptyTitle}>Aún no hay puntos en esta sesión</Text>
                <Text style={styles.emptySub}>
                  Completa retos para sumar puntos (+10 Suave, +15 Picante, +25 Extremo) y racha. Quien tome castigo suma tragos 🥃.
                </Text>
              </View>
            ) : showSummary ? (
              <View style={styles.summaryWrap}>
                {mvp && (
                  <View style={[styles.awardCard, { borderColor: '#FBBF24' }]}>
                    <Text style={styles.awardEmoji}>👑</Text>
                    <View style={styles.awardInfo}>
                      <Text style={styles.awardLabel}>MVP DE LA NOCHE</Text>
                      <Text style={styles.awardName}>{mvp.name}</Text>
                      <Text style={styles.awardMeta}>{mvp.points} pts · {mvp.completed} retos cumplidos</Text>
                    </View>
                  </View>
                )}

                {bestStreakPlayer && bestStreakPlayer.bestStreak >= 2 && (
                  <View style={[styles.awardCard, { borderColor: theme.colors.primary }]}>
                    <Text style={styles.awardEmoji}>🔥</Text>
                    <View style={styles.awardInfo}>
                      <Text style={styles.awardLabel}>MEJOR RACHA</Text>
                      <Text style={styles.awardName}>{bestStreakPlayer.name}</Text>
                      <Text style={styles.awardMeta}>{bestStreakPlayer.bestStreak} retos seguidos sin fallar</Text>
                    </View>
                  </View>
                )}

                {mostDrinks && mostDrinks.drinks > 0 && (
                  <View style={[styles.awardCard, { borderColor: '#F59E0B' }]}>
                    <Text style={styles.awardEmoji}>🥃</Text>
                    <View style={styles.awardInfo}>
                      <Text style={styles.awardLabel}>REY/REINA DE LOS SHOTS</Text>
                      <Text style={styles.awardName}>{mostDrinks.name}</Text>
                      <Text style={styles.awardMeta}>{mostDrinks.drinks} {mostDrinks.drinks === 1 ? 'castigo tomado' : 'castigos tomados'}</Text>
                    </View>
                  </View>
                )}

                <View style={styles.summaryHint}>
                  <Text style={styles.summaryHintText}>
                    ¿Terminaron la partida? Puedes reiniciar el marcador para empezar una noche nueva desde cero.
                  </Text>
                </View>
              </View>
            ) : (
              sorted.map((entry, idx) => {
                const rankIcon = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
                return (
                  <View key={entry.key} style={styles.row}>
                    <Text style={styles.rankText}>{rankIcon}</Text>
                    <View style={[styles.playerDot, { backgroundColor: entry.color }]} />
                    <View style={styles.playerInfo}>
                      <Text style={styles.playerName} numberOfLines={1}>{entry.name}</Text>
                      <Text style={styles.playerStatsLine}>
                        ✓ {entry.completed}  ·  ⏭ {entry.skipped}  ·  🥃 {entry.drinks}
                        {entry.streak >= 2 ? `  ·  🔥 ${entry.streak}` : ''}
                      </Text>
                    </View>
                    <View style={[styles.pointsBadge, { backgroundColor: theme.colors.primary }]}>
                      <Text style={styles.pointsText}>{entry.points} pts</Text>
                    </View>
                  </View>
                );
              })
            )}
          </ScrollView>

          <View style={styles.footer}>
            {sorted.length > 0 && (
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => {
                  soundManager.playSound('tap');
                  setShowSummary(prev => !prev);
                }}
              >
                <Text style={styles.secondaryBtnText}>
                  {showSummary ? '← Ver Tabla' : '🎉 Resumen Final'}
                </Text>
              </TouchableOpacity>
            )}

            {sorted.length > 0 && (
              <TouchableOpacity
                style={styles.resetBtn}
                onPress={() => {
                  soundManager.playSound('skip');
                  onResetSession();
                  setShowSummary(false);
                }}
              >
                <Text style={styles.resetBtnText}>Reiniciar</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: theme.colors.primary }]}
              onPress={handleClose}
            >
              <Text style={styles.primaryBtnText}>Seguir</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.84)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '85%',
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1.5,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '900',
  },
  headerSub: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
    marginTop: 2,
    fontWeight: '600',
  },
  closeIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.28)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeIconText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
  },
  body: {
    maxHeight: 360,
  },
  bodyContent: {
    padding: 16,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 12,
  },
  emptyEmoji: {
    fontSize: 40,
    marginBottom: 10,
  },
  emptyTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySub: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 12,
    marginBottom: 10,
    gap: 10,
  },
  rankText: {
    fontSize: 17,
    fontWeight: '800',
    color: '#fff',
    width: 28,
    textAlign: 'center',
  },
  playerDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  playerInfo: {
    flex: 1,
  },
  playerName: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
  },
  playerStatsLine: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 12,
    marginTop: 2,
    fontWeight: '600',
  },
  pointsBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  pointsText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  summaryWrap: {
    gap: 12,
  },
  awardCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1.5,
    gap: 14,
  },
  awardEmoji: {
    fontSize: 34,
  },
  awardInfo: {
    flex: 1,
  },
  awardLabel: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  awardName: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '900',
    marginVertical: 2,
  },
  awardMeta: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 13,
    fontWeight: '600',
  },
  summaryHint: {
    paddingTop: 6,
  },
  summaryHintText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    gap: 8,
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'flex-end',
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  secondaryBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  resetBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.45)',
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  resetBtnText: {
    color: '#FCA5A5',
    fontSize: 13,
    fontWeight: '700',
  },
  primaryBtn: {
    paddingVertical: 11,
    paddingHorizontal: 18,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  primaryBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
});
