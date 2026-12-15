import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { GameStats, SessionScoreEntry } from '../types';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { OpticAmbientGlow, OpticHeader, OpticMeshCard } from '../components/ui/OpticSurface';
import { ModernIcon, ModernIconName } from '../components/ui/ModernIcon';

interface Props {
  stats: GameStats;
  sessionScores?: SessionScoreEntry[];
  onBack: () => void;
}

export default function StatsScreen({ stats, sessionScores = [], onBack }: Props) {
  const { width } = useWindowDimensions();
  const { theme } = useTheme();
  const { tr } = useLanguage();
  const isDesktop = width >= 820;

  const categoryNames: Record<string, string> = {
    classic: tr('Clásico', 'Classic'),
    romantic: tr('Romántico', 'Romantic'),
    party: tr('Fiesta', 'Party'),
    nsfw: tr('Picante (+18)', 'Spicy (18+)'),
    custom: tr('Personalizado', 'Custom'),
  };

  const sortedPlayers = [...stats.currentSession].sort(
    (a, b) => b.timesSelected - a.timesSelected
  );
  const sortedScores = [...sessionScores].sort((a, b) => b.points - a.points);
  const mostSelectedPlayer = sortedPlayers[0];

  const loveCount = stats.levelDistribution.love || 0;
  const mildCount = stats.levelDistribution.mild || 0;
  const spicyCount = stats.levelDistribution.spicy || 0;
  const extremeCount = stats.levelDistribution.extreme || 0;
  const totalLevelRounds = loveCount + mildCount + spicyCount + extremeCount;
  const barDenominator = Math.max(totalLevelRounds, 1);

  const levelRows: Array<{
    label: string;
    count: number;
    color: string;
    icon: ModernIconName;
  }> = [
    {
      label: tr('Enamorarse', 'Fall in Love'),
      count: loveCount,
      color: '#F472B6',
      icon: 'heart',
    },
    {
      label: tr('Suave', 'Mild'),
      count: mildCount,
      color: '#34D399',
      icon: 'sparkles',
    },
    {
      label: tr('Picante', 'Spicy'),
      count: spicyCount,
      color: '#FB923C',
      icon: 'flame',
    },
    {
      label: tr('Extremo', 'Extreme'),
      count: extremeCount,
      color: theme.colors.primary,
      icon: 'zap',
    },
  ];

  const leftColumn = (
    <View style={isDesktop ? styles.column : undefined}>
      {/* Overview */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{tr('RESUMEN GENERAL', 'OVERVIEW')}</Text>
        <View style={styles.statsGrid}>
          <OpticMeshCard
            tone="extreme"
            luminous
            style={styles.statCardWrap}
            contentStyle={styles.statCardInner}
          >
            <ModernIcon name="flame" size={20} color={theme.colors.primary} strokeWidth={1.85} />
            <Text style={[styles.statValue, { color: theme.colors.primary }]}>
              {stats.totalRounds}
            </Text>
            <Text style={styles.statLabel}>{tr('Rondas Totales', 'Total Rounds')}</Text>
          </OpticMeshCard>

          <OpticMeshCard
            tone="sapphire"
            luminous
            style={styles.statCardWrap}
            contentStyle={styles.statCardInner}
          >
            <ModernIcon name="users" size={20} color="#60A5FA" strokeWidth={1.85} />
            <Text style={[styles.statValue, { color: '#60A5FA' }]}>
              {Math.max(stats.totalPlayers, stats.currentSession.length, sessionScores.length)}
            </Text>
            <Text style={styles.statLabel}>{tr('Jugadores', 'Players')}</Text>
          </OpticMeshCard>
        </View>
      </View>

      {/* Level Distribution */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{tr('NIVELES JUGADOS', 'LEVELS PLAYED')}</Text>
        <OpticMeshCard tone="obsidian" contentStyle={styles.barsCardInner}>
          {levelRows.map((row) => (
            <View key={row.label} style={styles.barRow}>
              <View style={styles.barLabelCol}>
                <ModernIcon name={row.icon} size={15} color={row.color} strokeWidth={2} />
                <Text style={styles.barLabel} numberOfLines={1}>
                  {row.label}
                </Text>
              </View>
              <View style={styles.barBackground}>
                <View
                  style={[
                    styles.barFill,
                    {
                      width: `${(row.count / barDenominator) * 100}%`,
                      backgroundColor: row.color,
                    },
                  ]}
                />
              </View>
              <Text style={styles.barValue}>{row.count}</Text>
            </View>
          ))}
        </OpticMeshCard>
      </View>

      {/* Category Distribution */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{tr('CATEGORÍAS', 'CATEGORIES')}</Text>
        <View style={styles.categoryGrid}>
          {Object.entries(stats.categoryDistribution).map(([category, count]) => (
            <OpticMeshCard
              key={category}
              tone="obsidian"
              style={styles.categoryCardWrap}
              contentStyle={styles.categoryCardInner}
            >
              <Text style={[styles.categoryValue, { color: theme.colors.primary }]}>{count}</Text>
              <Text style={styles.categoryLabel}>
                {categoryNames[category] || category.charAt(0).toUpperCase() + category.slice(1)}
              </Text>
            </OpticMeshCard>
          ))}
        </View>
      </View>
    </View>
  );

  const rightColumn = (
    <View style={isDesktop ? styles.column : undefined}>
      {/* Live Named Scoreboard */}
      {sortedScores.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{tr('MARCADOR ACTUAL', 'CURRENT SCOREBOARD')}</Text>
          <OpticMeshCard tone="obsidian">
            {sortedScores.map((entry, index) => (
              <React.Fragment key={entry.key}>
                {index > 0 && <View style={styles.rowDivider} />}
                <View style={styles.playerRow}>
                  <View style={styles.playerRankSlot}>
                    {index === 0 ? (
                      <ModernIcon name="crown" size={18} color="#FACC15" strokeWidth={1.9} />
                    ) : (
                      <Text style={[styles.playerRank, { color: theme.colors.primary }]}>
                        #{index + 1}
                      </Text>
                    )}
                  </View>
                  <View style={[styles.playerColor, { backgroundColor: entry.color }]} />
                  <View style={styles.playerStats}>
                    <Text style={styles.playerName}>{entry.name}</Text>
                    <Text style={styles.playerSubStat}>
                      {tr('Cumplidos', 'Done')}: {entry.completed} · {tr('Racha', 'Streak')}:{' '}
                      {entry.bestStreak}
                      {entry.drinks > 0 ? ` · ${tr('Tragos', 'Shots')}: ${entry.drinks}` : ''}
                    </Text>
                  </View>
                  <Text style={[styles.pointsText, { color: theme.colors.primary }]}>
                    {entry.points} pts
                  </Text>
                </View>
              </React.Fragment>
            ))}
          </OpticMeshCard>
        </View>
      )}

      {/* Historical Player Stats */}
      {sortedPlayers.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {tr('PARTICIPACIÓN POR DEDO', 'FINGER PARTICIPATION')}
          </Text>

          {mostSelectedPlayer && (
            <OpticMeshCard
              tone="extreme"
              luminous
              accentGlow={mostSelectedPlayer.color}
              borderColor={theme.colors.primary}
              style={styles.mvpCardWrap}
              contentStyle={styles.mvpCardInner}
            >
              <ModernIcon name="crown" size={26} color="#FACC15" strokeWidth={1.8} />
              <Text style={styles.mvpTitle}>{tr('Más Elegido', 'Most Selected')}</Text>
              <View style={[styles.mvpColor, { backgroundColor: mostSelectedPlayer.color }]} />
              <Text style={styles.mvpCount}>
                {mostSelectedPlayer.timesSelected}{' '}
                {mostSelectedPlayer.timesSelected === 1 ? tr('vez', 'time') : tr('veces', 'times')}
              </Text>
            </OpticMeshCard>
          )}

          <OpticMeshCard tone="obsidian">
            {sortedPlayers.map((player, index) => (
              <React.Fragment key={player.playerId}>
                {index > 0 && <View style={styles.rowDivider} />}
                <View style={styles.playerRow}>
                  <View style={styles.playerRankSlot}>
                    <Text style={[styles.playerRank, { color: theme.colors.primary }]}>
                      #{index + 1}
                    </Text>
                  </View>
                  <View style={[styles.playerColor, { backgroundColor: player.color }]} />
                  <View style={styles.playerStats}>
                    <Text style={styles.playerStat}>
                      {tr('Elegido', 'Picked')}: {player.timesSelected}{' '}
                      {player.timesSelected === 1 ? tr('vez', 'time') : tr('veces', 'times')}
                    </Text>
                    <Text style={styles.playerSubStat}>
                      {tr('Completados', 'Done')}: {player.daresCompleted} ·{' '}
                      {tr('Saltados', 'Skipped')}: {player.daresSkipped}
                    </Text>
                  </View>
                </View>
              </React.Fragment>
            ))}
          </OpticMeshCard>
        </View>
      ) : (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{tr('ACTIVIDAD', 'ACTIVITY')}</Text>
          <OpticMeshCard tone="obsidian" contentStyle={styles.emptySectionInner}>
            <ModernIcon name="bar-chart" size={32} color="#71717A" strokeWidth={1.6} />
            <Text style={styles.emptyTitle}>
              {tr('Aún no hay rondas registradas', 'No rounds recorded yet')}
            </Text>
            <Text style={styles.emptySubtitle}>
              {tr(
                'Juega tu primera ronda para ver el ranking de jugadores y estadísticas aquí.',
                'Play your first round to see player rankings and stats here.'
              )}
            </Text>
          </OpticMeshCard>
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <OpticAmbientGlow color={theme.colors.primary} intensity={0.2} />
      <OpticHeader
        title={tr('Estadísticas', 'Stats')}
        backLabel={tr('Volver', 'Back')}
        onBack={onBack}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.innerContent}>
          {isDesktop ? (
            <View style={styles.twoColGrid}>
              {leftColumn}
              {rightColumn}
            </View>
          ) : (
            <>
              {leftColumn}
              {rightColumn}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 52,
    alignItems: 'center',
  },
  innerContent: {
    width: '100%',
    maxWidth: 1000,
  },
  twoColGrid: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 24,
  },
  column: {
    flex: 1,
  },
  section: {
    marginBottom: 26,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#71717A',
    letterSpacing: 1.4,
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  statCardWrap: {
    flex: 1,
  },
  statCardInner: {
    padding: 20,
    alignItems: 'center',
    gap: 6,
  },
  statValue: {
    fontSize: 36,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontSize: 12,
    color: '#A1A1AA',
    fontWeight: '600',
  },
  barsCardInner: {
    padding: 18,
    gap: 14,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  barLabelCol: {
    width: 114,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  barLabel: {
    flex: 1,
    fontSize: 13,
    color: '#E4E4E7',
    fontWeight: '600',
  },
  barBackground: {
    flex: 1,
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  barValue: {
    width: 30,
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '700',
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  categoryCardWrap: {
    minWidth: '47%',
    flexGrow: 1,
  },
  categoryCardInner: {
    padding: 16,
    alignItems: 'center',
  },
  categoryValue: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 4,
    fontVariant: ['tabular-nums'],
  },
  categoryLabel: {
    fontSize: 12,
    color: '#A1A1AA',
    fontWeight: '600',
  },
  mvpCardWrap: {
    marginBottom: 12,
  },
  mvpCardInner: {
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  mvpTitle: {
    fontSize: 11.5,
    color: '#D4D4D8',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  mvpColor: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  mvpCount: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  rowDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    marginHorizontal: 16,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  playerRankSlot: {
    width: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playerRank: {
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  playerColor: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  playerStats: {
    flex: 1,
  },
  playerName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  playerStat: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '600',
    marginBottom: 2,
  },
  playerSubStat: {
    fontSize: 12,
    color: '#A1A1AA',
    fontVariant: ['tabular-nums'],
  },
  pointsText: {
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  emptySectionInner: {
    padding: 32,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptySubtitle: {
    color: '#A1A1AA',
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 360,
  },
});
