import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView } from 'react-native';
import { SessionScoreEntry } from '../types';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { soundManager } from '../utils/sounds';
import { OpticMeshCard } from './ui/OpticSurface';
import { ModernIcon } from './ui/ModernIcon';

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
  const { tr } = useLanguage();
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
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <View style={styles.overlay}>
        <OpticMeshCard
          tone="obsidian"
          accentGlow={theme.colors.primary}
          luminous
          style={styles.cardWrap}
        >
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Text style={styles.headerTitle}>
                {showSummary
                  ? tr('Resumen de la Noche', 'Night Summary')
                  : tr('Marcador en Vivo', 'Live Scoreboard')}
              </Text>
              <Text style={styles.headerSub}>
                {roundCount} {roundCount === 1 ? tr('ronda', 'round') : tr('rondas', 'rounds')} ·{' '}
                {totalCompleted} {tr('retos', 'cards')} · {totalDrinks} {tr('castigos', 'shots')}
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleClose}
              style={styles.closeIconBtn}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={tr('Cerrar', 'Close')}
            >
              <ModernIcon name="x" size={20} color="#A1A1AA" strokeWidth={2} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
          >
            {sorted.length === 0 ? (
              <View style={styles.emptyBox}>
                <ModernIcon name="trophy" size={34} color="#71717A" strokeWidth={1.6} />
                <Text style={styles.emptyTitle}>
                  {tr('Aún no hay puntos en esta sesión', 'No points in this session yet')}
                </Text>
                <Text style={styles.emptySub}>
                  {tr(
                    'Completa retos para sumar puntos (+10 Suave, +15 Picante, +25 Extremo) y racha.',
                    'Complete cards to earn points (+10 Mild, +15 Spicy, +25 Extreme) and streaks.'
                  )}
                </Text>
              </View>
            ) : showSummary ? (
              <View style={styles.summaryWrap}>
                {mvp && (
                  <OpticMeshCard
                    tone="obsidian"
                    accentGlow="#FBBF24"
                    luminous
                    borderColor="rgba(251, 191, 36, 0.48)"
                    contentStyle={styles.awardCardInner}
                  >
                    <View style={styles.awardIconSlot}>
                      <ModernIcon name="crown" size={26} color="#FBBF24" strokeWidth={1.85} />
                    </View>
                    <View style={styles.awardInfo}>
                      <Text style={styles.awardLabel}>
                        {tr('MVP DE LA NOCHE', 'MVP OF THE NIGHT')}
                      </Text>
                      <Text style={styles.awardName}>{mvp.name}</Text>
                      <Text style={styles.awardMeta}>
                        {mvp.points} pts · {mvp.completed} {tr('cumplidos', 'completed')}
                      </Text>
                    </View>
                  </OpticMeshCard>
                )}

                {bestStreakPlayer && bestStreakPlayer.bestStreak >= 2 && (
                  <OpticMeshCard
                    tone="spicy"
                    luminous
                    borderColor={theme.colors.primary}
                    contentStyle={styles.awardCardInner}
                  >
                    <View style={styles.awardIconSlot}>
                      <ModernIcon
                        name="flame"
                        size={26}
                        color={theme.colors.primary}
                        strokeWidth={1.85}
                      />
                    </View>
                    <View style={styles.awardInfo}>
                      <Text style={styles.awardLabel}>{tr('MEJOR RACHA', 'BEST STREAK')}</Text>
                      <Text style={styles.awardName}>{bestStreakPlayer.name}</Text>
                      <Text style={styles.awardMeta}>
                        {bestStreakPlayer.bestStreak} {tr('retos seguidos', 'in a row')}
                      </Text>
                    </View>
                  </OpticMeshCard>
                )}

                {mostDrinks && mostDrinks.drinks > 0 && (
                  <OpticMeshCard
                    tone="obsidian"
                    accentGlow="#F59E0B"
                    luminous
                    borderColor="rgba(245, 158, 11, 0.45)"
                    contentStyle={styles.awardCardInner}
                  >
                    <View style={styles.awardIconSlot}>
                      <ModernIcon name="glass" size={26} color="#F59E0B" strokeWidth={1.85} />
                    </View>
                    <View style={styles.awardInfo}>
                      <Text style={styles.awardLabel}>
                        {tr('REY/REINA DE SHOTS', 'SHOT CHAMPION')}
                      </Text>
                      <Text style={styles.awardName}>{mostDrinks.name}</Text>
                      <Text style={styles.awardMeta}>
                        {mostDrinks.drinks}{' '}
                        {mostDrinks.drinks === 1
                          ? tr('castigo', 'penalty')
                          : tr('castigos', 'penalties')}
                      </Text>
                    </View>
                  </OpticMeshCard>
                )}
              </View>
            ) : (
              sorted.map((entry, idx) => (
                <View key={entry.key} style={styles.row}>
                  <View style={styles.rankSlot}>
                    {idx === 0 ? (
                      <ModernIcon name="crown" size={18} color="#FACC15" strokeWidth={1.9} />
                    ) : (
                      <Text
                        style={[
                          styles.rankText,
                          idx === 1 && { color: '#E4E4E7' },
                          idx === 2 && { color: '#FB923C' },
                        ]}
                      >
                        #{idx + 1}
                      </Text>
                    )}
                  </View>
                  <View style={[styles.playerDot, { backgroundColor: entry.color }]} />
                  <View style={styles.playerInfo}>
                    <Text style={styles.playerName} numberOfLines={1}>
                      {entry.name}
                    </Text>
                    <View style={styles.statsInline}>
                      <View style={styles.statMini}>
                        <ModernIcon name="check" size={11} color="#34D399" strokeWidth={2.4} />
                        <Text style={styles.playerStatsLine}>{entry.completed}</Text>
                      </View>
                      <Text style={styles.statDot}>·</Text>
                      <View style={styles.statMini}>
                        <ModernIcon name="arrow-right" size={11} color="#A1A1AA" strokeWidth={2.2} />
                        <Text style={styles.playerStatsLine}>{entry.skipped}</Text>
                      </View>
                      <Text style={styles.statDot}>·</Text>
                      <View style={styles.statMini}>
                        <ModernIcon name="glass" size={11} color="#F59E0B" strokeWidth={2} />
                        <Text style={styles.playerStatsLine}>{entry.drinks}</Text>
                      </View>
                      {entry.streak >= 2 && (
                        <>
                          <Text style={styles.statDot}>·</Text>
                          <View style={styles.statMini}>
                            <ModernIcon name="flame" size={11} color="#FB923C" strokeWidth={2} />
                            <Text style={[styles.playerStatsLine, { color: '#FB923C' }]}>
                              {entry.streak}
                            </Text>
                          </View>
                        </>
                      )}
                    </View>
                  </View>
                  <Text style={[styles.pointsText, { color: theme.colors.primary }]}>
                    {entry.points} pts
                  </Text>
                </View>
              ))
            )}
          </ScrollView>

          <View style={styles.footer}>
            {sorted.length > 0 && (
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => {
                  soundManager.playSound('tap');
                  setShowSummary((prev) => !prev);
                }}
              >
                <Text style={styles.secondaryBtnText}>
                  {showSummary ? tr('Tabla', 'Table') : tr('Resumen', 'Summary')}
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
                <ModernIcon name="rotate-ccw" size={14} color="#FF4D5A" strokeWidth={2.1} />
                <Text style={styles.resetBtnText}>{tr('Reiniciar', 'Reset')}</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: theme.colors.primary }]}
              onPress={handleClose}
            >
              <Text style={styles.primaryBtnText}>{tr('Seguir', 'Done')}</Text>
            </TouchableOpacity>
          </View>
        </OpticMeshCard>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  cardWrap: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '84%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingLeft: 20,
    paddingRight: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  headerSub: {
    color: '#A1A1AA',
    fontSize: 12,
    marginTop: 2,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  closeIconBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  body: {
    maxHeight: 360,
  },
  bodyContent: {
    padding: 16,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 14,
    gap: 10,
  },
  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptySub: {
    color: '#A1A1AA',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 12,
    marginBottom: 8,
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  rankSlot: {
    width: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#A1A1AA',
    fontVariant: ['tabular-nums'],
  },
  playerDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  playerInfo: {
    flex: 1,
  },
  playerName: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '700',
  },
  statsInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 3,
  },
  statMini: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  statDot: {
    color: '#52525B',
    fontSize: 11,
  },
  playerStatsLine: {
    color: '#A1A1AA',
    fontSize: 11.5,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  pointsText: {
    fontSize: 14.5,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  summaryWrap: {
    gap: 10,
  },
  awardCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 14,
  },
  awardIconSlot: {
    width: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  awardInfo: {
    flex: 1,
  },
  awardLabel: {
    color: '#A1A1AA',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  awardName: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    marginVertical: 2,
  },
  awardMeta: {
    color: '#E4E4E7',
    fontSize: 12.5,
  },
  footer: {
    flexDirection: 'row',
    gap: 8,
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
    justifyContent: 'flex-end',
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: 'rgba(229, 9, 20, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(229, 9, 20, 0.35)',
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  resetBtnText: {
    color: '#FF4D5A',
    fontSize: 13,
    fontWeight: '700',
  },
  primaryBtn: {
    paddingVertical: 11,
    paddingHorizontal: 18,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});
