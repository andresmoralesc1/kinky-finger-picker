import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { Achievement, UserProgress } from '../types';
import { getRarityColor, getXpForNextLevel, getLocalizedAchievement } from '../utils/achievements';
import { soundManager } from '../utils/sounds';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { OpticAmbientGlow, OpticHeader, OpticMeshCard } from '../components/ui/OpticSurface';
import { ModernIcon, ModernIconName } from '../components/ui/ModernIcon';

interface Props {
  userProgress: UserProgress;
  onBack: () => void;
}

function getAchievementVectorIcon(achievement: Achievement): ModernIconName {
  if (achievement.rarity === 'legendary') return 'crown';
  switch (achievement.category) {
    case 'milestone':
      return 'target';
    case 'specialty':
      return 'sparkles';
    case 'collection':
      return 'layers';
    case 'challenge':
      return 'flame';
    default:
      return 'award';
  }
}

export default function AchievementsScreen({ userProgress, onBack }: Props) {
  const { width } = useWindowDimensions();
  const { theme } = useTheme();
  const { lang, tr } = useLanguage();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const isTwoCol = width >= 760;

  const rarityLabels: Record<string, string> = {
    common: tr('COMÚN', 'COMMON'),
    rare: tr('RARO', 'RARE'),
    epic: tr('ÉPICO', 'EPIC'),
    legendary: tr('LEGENDARIO', 'LEGENDARY'),
  };

  const categories: Array<{ id: string; name: string; icon: ModernIconName }> = [
    { id: 'all', name: tr('Todos', 'All'), icon: 'trophy' },
    { id: 'milestone', name: tr('Hitos', 'Milestones'), icon: 'target' },
    { id: 'specialty', name: tr('Especiales', 'Special'), icon: 'star' },
    { id: 'collection', name: tr('Colección', 'Collection'), icon: 'layers' },
    { id: 'challenge', name: tr('Desafíos', 'Challenges'), icon: 'flame' },
  ];

  const filteredAchievements = userProgress.achievements.filter(
    (achievement) => selectedCategory === 'all' || achievement.category === selectedCategory
  );

  const unlockedCount = userProgress.achievements.filter((a) => a.unlocked).length;
  const totalCount = userProgress.achievements.length;
  const nextLevelXp = getXpForNextLevel(userProgress.level);
  const currentLevelXp = userProgress.level > 1 ? getXpForNextLevel(userProgress.level - 1) : 0;
  const xpProgress = Math.max(
    0,
    Math.min(
      ((userProgress.xp - currentLevelXp) / Math.max(1, nextLevelXp - currentLevelXp)) * 100,
      100
    )
  );

  return (
    <View style={styles.container}>
      <OpticAmbientGlow color={theme.colors.primary} intensity={0.2} />
      <OpticHeader
        title={tr('Logros', 'Achievements')}
        backLabel={tr('Volver', 'Back')}
        onBack={onBack}
        rightSlot={
          <Text style={[styles.headerCount, { color: theme.colors.primary }]}>
            {unlockedCount}/{totalCount}
          </Text>
        }
      />

      {/* Luminous Level & XP Card */}
      <View style={styles.levelSection}>
        <OpticMeshCard
          tone="violet"
          luminous
          style={styles.innerContainer}
          contentStyle={styles.levelCardInner}
        >
          <View style={styles.levelInfo}>
            <View style={styles.levelTitleRow}>
              <ModernIcon name="award" size={18} color="#A78BFA" strokeWidth={2} />
              <Text style={styles.levelLabel}>
                {tr(`Nivel ${userProgress.level}`, `Level ${userProgress.level}`)}
              </Text>
            </View>
            <Text style={styles.xpText}>
              {userProgress.xp} / {nextLevelXp} XP
            </Text>
          </View>
          <View style={styles.xpBarContainer}>
            <View
              style={[
                styles.xpBarFill,
                { width: `${xpProgress}%`, backgroundColor: theme.colors.primary },
              ]}
            />
          </View>
        </OpticMeshCard>
      </View>

      {/* Category Filters */}
      <View style={styles.filtersOuter}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.categoryFilters}
          contentContainerStyle={styles.categoryFiltersContent}
        >
          {categories.map((category) => {
            const active = selectedCategory === category.id;
            return (
              <TouchableOpacity
                key={category.id}
                style={[
                  styles.categoryButton,
                  active && {
                    backgroundColor: theme.colors.primary,
                    borderColor: theme.colors.primary,
                  },
                ]}
                onPress={() => {
                  setSelectedCategory(category.id);
                  soundManager.playSound('tap');
                }}
                activeOpacity={0.8}
              >
                <ModernIcon
                  name={category.icon}
                  size={14}
                  color={active ? '#FFFFFF' : '#A1A1AA'}
                  strokeWidth={2}
                />
                <Text style={[styles.categoryText, active && styles.categoryTextActive]}>
                  {category.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Achievements Grid */}
      <ScrollView
        style={styles.achievementsContainer}
        contentContainerStyle={styles.scrollBodyCenter}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.achievementsGrid, !isTwoCol && styles.achievementsGridSingle]}>
          {filteredAchievements.map((achievement) => {
            const localized = getLocalizedAchievement(achievement, lang);
            return (
              <View
                key={achievement.id}
                style={[styles.cardSlot, !isTwoCol && styles.cardSlotFull]}
              >
                <AchievementCard
                  achievement={{
                    ...achievement,
                    title: localized.title,
                    description: localized.description,
                  }}
                  rarityLabel={rarityLabels[achievement.rarity] || achievement.rarity.toUpperCase()}
                  primaryColor={theme.colors.primary}
                />
              </View>
            );
          })}
        </View>

        {filteredAchievements.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>
              {tr('No hay logros en esta categoría todavía', 'No achievements in this category yet')}
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function AchievementCard({
  achievement,
  rarityLabel,
  primaryColor,
}: {
  achievement: Achievement;
  rarityLabel: string;
  primaryColor: string;
}) {
  const rarityColor = getRarityColor(achievement.rarity);
  const progressPercent = Math.min((achievement.progress / achievement.requirement) * 100, 100);
  const iconName = getAchievementVectorIcon(achievement);

  return (
    <OpticMeshCard
      tone="obsidian"
      accentGlow={achievement.unlocked ? rarityColor : undefined}
      luminous={achievement.unlocked}
      borderColor={achievement.unlocked ? rarityColor : 'rgba(255,255,255,0.09)'}
      style={!achievement.unlocked ? styles.achievementCardLocked : undefined}
      contentStyle={styles.achievementCardInner}
    >
      <View style={styles.achievementIconSlot}>
        <ModernIcon
          name={achievement.unlocked ? iconName : 'lock'}
          size={24}
          color={achievement.unlocked ? rarityColor : '#52525B'}
          strokeWidth={1.85}
        />
      </View>

      <View style={styles.achievementInfo}>
        <Text
          style={[
            styles.achievementTitle,
            !achievement.unlocked && styles.achievementTitleLocked,
            achievement.unlocked && { color: rarityColor },
          ]}
        >
          {achievement.title}
        </Text>
        <Text
          style={[
            styles.achievementDescription,
            !achievement.unlocked && styles.achievementDescriptionLocked,
          ]}
        >
          {achievement.description}
        </Text>

        {!achievement.unlocked ? (
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressBarFill,
                  { width: `${progressPercent}%`, backgroundColor: primaryColor },
                ]}
              />
            </View>
            <Text style={styles.progressText}>
              {achievement.progress}/{achievement.requirement}
            </Text>
          </View>
        ) : (
          <View style={styles.unlockedBadge}>
            <Text style={[styles.unlockedText, { color: primaryColor }]}>
              +{achievement.xpReward} XP
            </Text>
            <Text style={[styles.rarityText, { color: rarityColor }]}>{rarityLabel}</Text>
          </View>
        )}
      </View>
    </OpticMeshCard>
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
  levelSection: {
    paddingTop: 14,
    paddingBottom: 6,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  innerContainer: {
    width: '100%',
    maxWidth: 980,
  },
  levelCardInner: {
    paddingVertical: 15,
    paddingHorizontal: 18,
  },
  levelInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  levelTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  levelLabel: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  xpText: {
    fontSize: 13,
    color: '#D4D4D8',
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  xpBarContainer: {
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  xpBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  filtersOuter: {
    alignItems: 'center',
  },
  categoryFilters: {
    width: '100%',
    maxWidth: 1020,
    maxHeight: 62,
  },
  categoryFiltersContent: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
  },
  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 9,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
  },
  categoryText: {
    color: '#A1A1AA',
    fontSize: 13,
    fontWeight: '600',
  },
  categoryTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  achievementsContainer: {
    flex: 1,
  },
  scrollBodyCenter: {
    alignItems: 'center',
    paddingBottom: 52,
  },
  achievementsGrid: {
    width: '100%',
    maxWidth: 1020,
    paddingHorizontal: 20,
    paddingTop: 6,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  achievementsGridSingle: {
    flexDirection: 'column',
  },
  cardSlot: {
    width: '49%',
  },
  cardSlotFull: {
    width: '100%',
  },
  achievementCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  achievementCardLocked: {
    opacity: 0.64,
  },
  achievementIconSlot: {
    width: 42,
    height: 42,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    backgroundColor: 'transparent',
  },
  achievementInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  achievementTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 3,
  },
  achievementTitleLocked: {
    color: '#A1A1AA',
  },
  achievementDescription: {
    fontSize: 13,
    color: '#A1A1AA',
    marginBottom: 8,
    lineHeight: 18,
  },
  achievementDescriptionLocked: {
    color: '#71717A',
  },
  progressContainer: {
    marginTop: 2,
  },
  progressBar: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressBarFill: {
    height: '100%',
  },
  progressText: {
    fontSize: 11,
    color: '#71717A',
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  unlockedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 2,
  },
  unlockedText: {
    fontSize: 12,
    fontWeight: '700',
  },
  rarityText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  emptyStateText: {
    color: '#71717A',
    fontSize: 15,
    textAlign: 'center',
  },
});
