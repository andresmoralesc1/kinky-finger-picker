import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { GameStats, SessionScoreEntry } from '../types';
import { useTheme } from '../context/ThemeContext';

interface Props {
  stats: GameStats;
  sessionScores?: SessionScoreEntry[];
  onBack: () => void;
}

const CATEGORY_NAMES: Record<string, string> = {
  classic: 'Clásico',
  romantic: 'Romántico',
  party: 'Fiesta',
  nsfw: 'Picante (+18)',
  custom: 'Personalizado',
};

export default function StatsScreen({ stats, sessionScores = [], onBack }: Props) {
  const { theme } = useTheme();
  const sortedPlayers = [...stats.currentSession].sort((a, b) => b.timesSelected - a.timesSelected);
  const sortedScores = [...sessionScores].sort((a, b) => b.points - a.points);
  const mostSelectedPlayer = sortedPlayers[0];

  const loveCount = stats.levelDistribution.love || 0;
  const mildCount = stats.levelDistribution.mild || 0;
  const spicyCount = stats.levelDistribution.spicy || 0;
  const extremeCount = stats.levelDistribution.extreme || 0;
  const totalLevelRounds = loveCount + mildCount + spicyCount + extremeCount;
  const barDenominator = Math.max(totalLevelRounds, 1);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={onBack}
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel="Volver"
        >
          <Text style={styles.backButtonText}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Estadísticas</Text>
        <View style={{ width: 68 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.innerContent}>
          {/* Overview */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Resumen General</Text>
            <View style={styles.statsGrid}>
              <View
                style={[
                  styles.statCard,
                  {
                    backgroundColor: theme.colors.cardBackground,
                    borderColor: theme.colors.borderColor,
                  },
                ]}
              >
                <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                  {stats.totalRounds}
                </Text>
                <Text style={styles.statLabel}>Rondas Totales</Text>
              </View>
              <View
                style={[
                  styles.statCard,
                  {
                    backgroundColor: theme.colors.cardBackground,
                    borderColor: theme.colors.borderColor,
                  },
                ]}
              >
                <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                  {Math.max(stats.totalPlayers, stats.currentSession.length, sessionScores.length)}
                </Text>
                <Text style={styles.statLabel}>Jugadores</Text>
              </View>
            </View>
          </View>

          {/* Live Named Scoreboard */}
          {sortedScores.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Marcador de la Fiesta Actual</Text>
              {sortedScores.map((entry, index) => (
                <View
                  key={entry.key}
                  style={[
                    styles.playerRow,
                    {
                      backgroundColor: theme.colors.cardBackground,
                      borderColor: index === 0 ? theme.colors.primary : theme.colors.borderColor,
                    },
                  ]}
                >
                  <Text style={[styles.playerRank, { color: theme.colors.primary }]}>
                    {index === 0 ? '👑' : `#${index + 1}`}
                  </Text>
                  <View style={[styles.playerColor, { backgroundColor: entry.color }]} />
                  <View style={styles.playerStats}>
                    <Text style={styles.playerName}>{entry.name}</Text>
                    <Text style={styles.playerSubStat}>
                      Cumplidos: {entry.completed} · Racha máx: {entry.bestStreak}
                      {entry.drinks > 0 ? ` · Tragos: ${entry.drinks}` : ''}
                    </Text>
                  </View>
                  <Text style={[styles.pointsText, { color: theme.colors.primary }]}>
                    {entry.points} pts
                  </Text>
                </View>
              ))}
            </View>
          )}

          {/* Level Distribution */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Niveles Jugados</Text>
            <View style={styles.barContainer}>
              <View style={styles.barRow}>
                <Text style={styles.barLabel}>💞 Enamorarse</Text>
                <View style={[styles.barBackground, { backgroundColor: theme.colors.cardBackground }]}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${(loveCount / barDenominator) * 100}%`,
                        backgroundColor: '#FF75A0',
                      },
                    ]}
                  />
                </View>
                <Text style={styles.barValue}>{loveCount}</Text>
              </View>

              <View style={styles.barRow}>
                <Text style={styles.barLabel}>🌶️ Suave</Text>
                <View style={[styles.barBackground, { backgroundColor: theme.colors.cardBackground }]}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${(mildCount / barDenominator) * 100}%`,
                        backgroundColor: '#06FFA5',
                      },
                    ]}
                  />
                </View>
                <Text style={styles.barValue}>{mildCount}</Text>
              </View>

              <View style={styles.barRow}>
                <Text style={styles.barLabel}>🌶️🌶️ Picante</Text>
                <View style={[styles.barBackground, { backgroundColor: theme.colors.cardBackground }]}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${(spicyCount / barDenominator) * 100}%`,
                        backgroundColor: '#FF6B35',
                      },
                    ]}
                  />
                </View>
                <Text style={styles.barValue}>{spicyCount}</Text>
              </View>

              <View style={styles.barRow}>
                <Text style={styles.barLabel}>🌶️🌶️🌶️ Extremo</Text>
                <View style={[styles.barBackground, { backgroundColor: theme.colors.cardBackground }]}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${(extremeCount / barDenominator) * 100}%`,
                        backgroundColor: theme.colors.primary,
                      },
                    ]}
                  />
                </View>
                <Text style={styles.barValue}>{extremeCount}</Text>
              </View>
            </View>
          </View>

          {/* Category Distribution */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Categorías Jugadas</Text>
            <View style={styles.categoryGrid}>
              {Object.entries(stats.categoryDistribution).map(([category, count]) => (
                <View
                  key={category}
                  style={[
                    styles.categoryCard,
                    {
                      backgroundColor: theme.colors.cardBackground,
                      borderColor: theme.colors.borderColor,
                    },
                  ]}
                >
                  <Text style={[styles.categoryValue, { color: theme.colors.primary }]}>
                    {count}
                  </Text>
                  <Text style={styles.categoryLabel}>
                    {CATEGORY_NAMES[category] || (category.charAt(0).toUpperCase() + category.slice(1))}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* Historical Player Stats */}
          {sortedPlayers.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Participación por Dedo</Text>
              {mostSelectedPlayer && (
                <View
                  style={[
                    styles.mvpCard,
                    {
                      borderColor: theme.colors.primary,
                      backgroundColor: theme.colors.cardBackground,
                    },
                  ]}
                >
                  <Text style={styles.mvpEmoji}>👑</Text>
                  <Text style={styles.mvpTitle}>Más Elegido</Text>
                  <View
                    style={[styles.mvpColor, { backgroundColor: mostSelectedPlayer.color }]}
                  />
                  <Text style={styles.mvpCount}>
                    {mostSelectedPlayer.timesSelected} {mostSelectedPlayer.timesSelected === 1 ? 'vez' : 'veces'}
                  </Text>
                </View>
              )}

              {sortedPlayers.map((player, index) => (
                <View
                  key={player.playerId}
                  style={[
                    styles.playerRow,
                    {
                      backgroundColor: theme.colors.cardBackground,
                      borderColor: theme.colors.borderColor,
                    },
                  ]}
                >
                  <Text style={[styles.playerRank, { color: theme.colors.primary }]}>
                    #{index + 1}
                  </Text>
                  <View
                    style={[styles.playerColor, { backgroundColor: player.color }]}
                  />
                  <View style={styles.playerStats}>
                    <Text style={styles.playerStat}>
                      Elegido: {player.timesSelected} {player.timesSelected === 1 ? 'vez' : 'veces'}
                    </Text>
                    <Text style={styles.playerSubStat}>
                      Completados: {player.daresCompleted} · Saltados: {player.daresSkipped}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <View
              style={[
                styles.emptySection,
                {
                  backgroundColor: theme.colors.cardBackground,
                  borderColor: theme.colors.borderColor,
                },
              ]}
            >
              <Text style={styles.emptyEmoji}>🎲</Text>
              <Text style={styles.emptyTitle}>Aún no hay rondas registradas</Text>
              <Text style={styles.emptySubtitle}>
                Juega tu primera ronda para ver el ranking de jugadores y estadísticas aquí.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 48,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  backButton: {
    padding: 10,
    minHeight: 44,
    justifyContent: 'center',
  },
  backButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    alignItems: 'center',
  },
  innerContent: {
    width: '100%',
    maxWidth: 720,
  },
  section: {
    marginBottom: 28,
  },
  emptySection: {
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    marginBottom: 30,
  },
  emptyEmoji: {
    fontSize: 38,
    marginBottom: 10,
  },
  emptyTitle: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySubtitle: {
    color: '#999',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 14,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 14,
  },
  statCard: {
    flex: 1,
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
  },
  statValue: {
    fontSize: 36,
    fontWeight: '800',
    marginBottom: 5,
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontSize: 13,
    color: '#BBB',
    fontWeight: '600',
  },
  barContainer: {
    gap: 13,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  barLabel: {
    width: 118,
    fontSize: 13,
    color: '#fff',
    fontWeight: '600',
  },
  barBackground: {
    flex: 1,
    height: 22,
    borderRadius: 11,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 11,
  },
  barValue: {
    width: 34,
    fontSize: 14,
    color: '#fff',
    fontWeight: '700',
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  categoryCard: {
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    minWidth: '47%',
    flexGrow: 1,
    borderWidth: 1,
  },
  categoryValue: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 4,
    fontVariant: ['tabular-nums'],
  },
  categoryLabel: {
    fontSize: 12,
    color: '#BBB',
    fontWeight: '600',
  },
  mvpCard: {
    borderWidth: 1.5,
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 14,
  },
  mvpEmoji: {
    fontSize: 38,
    marginBottom: 8,
  },
  mvpTitle: {
    fontSize: 14,
    color: '#BBB',
    marginBottom: 10,
    fontWeight: '600',
  },
  mvpColor: {
    width: 38,
    height: 38,
    borderRadius: 19,
    marginBottom: 8,
  },
  mvpCount: {
    fontSize: 18,
    fontWeight: '800',
    color: '#fff',
    fontVariant: ['tabular-nums'],
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
    gap: 12,
    borderWidth: 1,
  },
  playerRank: {
    fontSize: 17,
    fontWeight: '800',
    width: 32,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  playerColor: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  playerStats: {
    flex: 1,
  },
  playerName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 2,
  },
  playerStat: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '600',
    marginBottom: 2,
  },
  playerSubStat: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
    fontVariant: ['tabular-nums'],
  },
  pointsText: {
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
});
