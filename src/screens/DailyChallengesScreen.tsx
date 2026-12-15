import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { DailyChallengeProgress } from '../types';
import { getTotalXPReward } from '../utils/dailyChallenges';
import DailyChallengeCard from '../components/DailyChallengeCard';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { OpticAmbientGlow, OpticHeader, OpticMeshCard } from '../components/ui/OpticSurface';
import { ModernIcon } from '../components/ui/ModernIcon';

interface Props {
  challengeProgress: DailyChallengeProgress;
  onBack: () => void;
}

export default function DailyChallengesScreen({ challengeProgress, onBack }: Props) {
  const { width } = useWindowDimensions();
  const { theme } = useTheme();
  const { tr } = useLanguage();
  const isTwoCol = width >= 780;

  const completedCount = challengeProgress.challenges.filter((c) => c.completed).length;
  const totalCount = challengeProgress.challenges.length;
  const allCompleted = completedCount === totalCount && totalCount > 0;
  const totalXP = getTotalXPReward(challengeProgress);

  return (
    <View style={styles.container}>
      <OpticAmbientGlow color={theme.colors.primary} intensity={0.2} />
      <OpticHeader
        title={tr('Desafíos Diarios', 'Daily Challenges')}
        backLabel={tr('Volver', 'Back')}
        onBack={onBack}
        rightSlot={
          <Text style={[styles.headerCount, { color: theme.colors.primary }]}>
            {completedCount}/{totalCount}
          </Text>
        }
      />

      <ScrollView
        style={styles.challengesContainer}
        contentContainerStyle={styles.challengesScrollCenter}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.challengesList}>
          {/* Stats Strip */}
          <View style={styles.statsSection}>
            <OpticMeshCard
              tone="spicy"
              luminous
              style={styles.statCardWrap}
              contentStyle={styles.statCardInner}
            >
              <ModernIcon name="flame" size={22} color="#FB923C" strokeWidth={1.85} />
              <Text style={styles.statValue}>{challengeProgress.streak}</Text>
              <Text style={styles.statLabel}>{tr('Racha', 'Streak')}</Text>
              {challengeProgress.streak > 0 && (
                <Text style={[styles.statBonus, { color: '#FB923C' }]}>
                  +{Math.min(challengeProgress.streak * 50, 500)} XP
                </Text>
              )}
            </OpticMeshCard>

            <OpticMeshCard
              tone="mild"
              luminous
              style={styles.statCardWrap}
              contentStyle={styles.statCardInner}
            >
              <ModernIcon name="star" size={22} color="#34D399" strokeWidth={1.85} />
              <Text style={styles.statValue}>{totalXP}</Text>
              <Text style={styles.statLabel}>{tr('XP Hoy', 'XP Today')}</Text>
              {allCompleted && (
                <Text style={[styles.statBonus, { color: '#34D399' }]}>
                  {tr('¡Completo!', 'Done!')}
                </Text>
              )}
            </OpticMeshCard>

            <OpticMeshCard
              tone="violet"
              luminous
              style={styles.statCardWrap}
              contentStyle={styles.statCardInner}
            >
              <ModernIcon name="trophy" size={22} color="#A78BFA" strokeWidth={1.85} />
              <Text style={styles.statValue}>{challengeProgress.totalChallengesCompleted}</Text>
              <Text style={styles.statLabel}>{tr('Histórico', 'All-Time')}</Text>
            </OpticMeshCard>
          </View>

          <Text style={styles.sectionTitle}>{tr('DESAFÍOS DE HOY', "TODAY'S CHALLENGES")}</Text>
          <Text style={styles.sectionSubtitle}>
            {tr(
              'Completa desafíos para ganar XP adicional. Se renuevan cada medianoche.',
              'Complete challenges to earn bonus XP. Refreshes every midnight.'
            )}
          </Text>

          <View style={[styles.challengesGrid, !isTwoCol && styles.challengesGridSingle]}>
            {challengeProgress.challenges.map((challenge, index) => (
              <View
                key={challenge.id}
                style={[styles.challengeSlot, !isTwoCol && styles.challengeSlotFull]}
              >
                <DailyChallengeCard challenge={challenge} index={index} />
              </View>
            ))}
          </View>

          {allCompleted && (
            <OpticMeshCard
              tone="mild"
              luminous
              borderColor="#34D399"
              style={styles.completedCardWrap}
              contentStyle={styles.completedCardInner}
            >
              <ModernIcon name="sparkles" size={32} color="#34D399" strokeWidth={1.8} />
              <Text style={styles.completedTitle}>
                {tr('¡Todos los desafíos completados!', 'All challenges completed!')}
              </Text>
              <Text style={styles.completedMessage}>
                {tr(
                  'Vuelve mañana por nuevos retos.',
                  'Come back tomorrow for fresh challenges.'
                )}
              </Text>
              <Text style={[styles.completedXP, { color: '#34D399' }]}>
                {tr(`Ganado hoy: ${totalXP} XP`, `Earned today: ${totalXP} XP`)}
              </Text>
            </OpticMeshCard>
          )}

          {/* Tips */}
          <OpticMeshCard
            tone="obsidian"
            style={styles.tipsSectionWrap}
            contentStyle={styles.tipsSectionInner}
          >
            <Text style={styles.tipsTitle}>{tr('CONSEJOS', 'TIPS')}</Text>
            {[
              tr(
                'Completa todos los desafíos para mantener tu racha activa.',
                'Finish all challenges to keep your streak alive.'
              ),
              tr(
                'El bono de racha suma +50 XP por día (máx. 500 XP).',
                'Streak bonus adds +50 XP per day (max 500 XP).'
              ),
              tr(
                'Los desafíos se reinician a medianoche hora local.',
                'Challenges reset at local midnight.'
              ),
            ].map((tip, idx) => (
              <View key={idx} style={styles.tip}>
                <Text style={[styles.tipBullet, { color: theme.colors.primary }]}>•</Text>
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
          </OpticMeshCard>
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
  headerCount: {
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  statsSection: {
    width: '100%',
    flexDirection: 'row',
    gap: 12,
    marginBottom: 28,
  },
  statCardWrap: {
    flex: 1,
  },
  statCardInner: {
    paddingVertical: 18,
    paddingHorizontal: 14,
    alignItems: 'center',
    gap: 5,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontSize: 11.5,
    color: '#A1A1AA',
    textAlign: 'center',
    fontWeight: '600',
  },
  statBonus: {
    fontSize: 10.5,
    marginTop: 2,
    fontWeight: '700',
  },
  challengesContainer: {
    flex: 1,
  },
  challengesScrollCenter: {
    alignItems: 'center',
    paddingBottom: 52,
  },
  challengesList: {
    width: '100%',
    maxWidth: 980,
    padding: 20,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#71717A',
    letterSpacing: 1.4,
    marginBottom: 6,
  },
  sectionSubtitle: {
    fontSize: 13.5,
    color: '#A1A1AA',
    marginBottom: 18,
    lineHeight: 19,
  },
  challengesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  challengesGridSingle: {
    flexDirection: 'column',
  },
  challengeSlot: {
    width: '49%',
  },
  challengeSlotFull: {
    width: '100%',
  },
  completedCardWrap: {
    marginVertical: 18,
  },
  completedCardInner: {
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  completedTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  completedMessage: {
    fontSize: 13.5,
    color: '#A1A1AA',
    textAlign: 'center',
  },
  completedXP: {
    fontSize: 15,
    fontWeight: '800',
    marginTop: 4,
  },
  tipsSectionWrap: {
    marginTop: 22,
  },
  tipsSectionInner: {
    padding: 18,
  },
  tipsTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#71717A',
    letterSpacing: 1.4,
    marginBottom: 12,
  },
  tip: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  tipBullet: {
    fontSize: 15,
    marginRight: 8,
    fontWeight: '800',
  },
  tipText: {
    flex: 1,
    fontSize: 13,
    color: '#A1A1AA',
    lineHeight: 19,
  },
});
