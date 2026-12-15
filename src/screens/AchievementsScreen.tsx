import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Achievement, UserProgress } from '../types';
import { getRarityColor, getRarityGlow, getXpForNextLevel } from '../utils/achievements';
import { soundManager } from '../utils/sounds';
import { useTheme } from '../context/ThemeContext';

const RARITY_LABELS: Record<string, string> = {
  common: 'COMÚN',
  rare: 'RARO',
  epic: 'ÉPICO',
  legendary: 'LEGENDARIO',
};

interface Props {
  userProgress: UserProgress;
  onBack: () => void;
}

export default function AchievementsScreen({ userProgress, onBack }: Props) {
  const { theme } = useTheme();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const categories = [
    { id: 'all', name: 'Todos', emoji: '🏆' },
    { id: 'milestone', name: 'Hitos', emoji: '🎯' },
    { id: 'specialty', name: 'Especiales', emoji: '⭐' },
    { id: 'collection', name: 'Colección', emoji: '📦' },
    { id: 'challenge', name: 'Desafíos', emoji: '⚔️' },
  ];

  const filteredAchievements = userProgress.achievements.filter(
    achievement => selectedCategory === 'all' || achievement.category === selectedCategory
  );

  const unlockedCount = userProgress.achievements.filter(a => a.unlocked).length;
  const totalCount = userProgress.achievements.length;
  const nextLevelXp = getXpForNextLevel(userProgress.level);
  const currentLevelXp = userProgress.level > 1 ? getXpForNextLevel(userProgress.level - 1) : 0;
  const xpProgress = ((userProgress.xp - currentLevelXp) / (nextLevelXp - currentLevelXp)) * 100;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <LinearGradient
        colors={theme.colors.gradients.primary}
        style={styles.header}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Text style={styles.backButtonText}>← Volver</Text>
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Logros</Text>

        <View style={styles.headerStats}>
          <Text style={styles.headerStatsText}>
            {unlockedCount}/{totalCount}
          </Text>
        </View>
      </LinearGradient>

      {/* Level & XP Section */}
      <View style={[styles.levelSection, { backgroundColor: theme.colors.cardBackground }]}>
        <View style={styles.innerContainer}>
          <View style={styles.levelInfo}>
            <Text style={styles.levelLabel}>Nivel {userProgress.level}</Text>
            <Text style={styles.xpText}>
              {userProgress.xp} / {nextLevelXp} XP
            </Text>
          </View>

          {/* XP Progress Bar */}
          <View style={styles.xpBarContainer}>
            <View
              style={[
                styles.xpBarFill,
                { width: `${Math.min(xpProgress, 100)}%`, backgroundColor: theme.colors.primary },
              ]}
            />
          </View>
        </View>
      </View>

      {/* Category Filters */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[styles.categoryFilters, { backgroundColor: theme.colors.background }]}
        contentContainerStyle={styles.categoryFiltersContent}
      >
        {categories.map(category => (
          <TouchableOpacity
            key={category.id}
            style={[
              styles.categoryButton,
              { backgroundColor: theme.colors.cardBackground, borderColor: theme.colors.borderColor },
              selectedCategory === category.id && {
                backgroundColor: theme.colors.primary,
                borderColor: theme.colors.primary,
              },
            ]}
            onPress={() => {
              setSelectedCategory(category.id);
              soundManager.playSound('tap');
            }}
          >
            <Text style={styles.categoryEmoji}>{category.emoji}</Text>
            <Text
              style={[
                styles.categoryText,
                selectedCategory === category.id && styles.categoryTextActive,
              ]}
            >
              {category.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Achievements Grid */}
      <ScrollView
        style={styles.achievementsContainer}
        contentContainerStyle={styles.scrollBodyCenter}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.achievementsGrid}>
          {filteredAchievements.map(achievement => (
            <AchievementCard key={achievement.id} achievement={achievement} />
          ))}
        </View>

        {filteredAchievements.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No hay logros en esta categoría todavía</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

interface AchievementCardProps {
  achievement: Achievement;
}

function AchievementCard({ achievement }: AchievementCardProps) {
  const rarityColor = getRarityColor(achievement.rarity);
  const progressPercent = Math.min((achievement.progress / achievement.requirement) * 100, 100);

  return (
    <View
      style={[
        styles.achievementCard,
        !achievement.unlocked && styles.achievementCardLocked,
        achievement.unlocked && { borderColor: rarityColor },
      ]}
    >
      {achievement.unlocked && (
        <View style={[styles.rarityGlow, { backgroundColor: getRarityGlow(achievement.rarity) }]} />
      )}

      {/* Icon */}
      <View style={styles.achievementIcon}>
        <Text
          style={[
            styles.achievementEmoji,
            !achievement.unlocked && styles.achievementEmojiLocked,
          ]}
        >
          {achievement.icon}
        </Text>
      </View>

      {/* Info */}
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

        {/* Progress Bar */}
        {!achievement.unlocked && (
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
            </View>
            <Text style={styles.progressText}>
              {achievement.progress}/{achievement.requirement}
            </Text>
          </View>
        )}

        {/* Unlocked Badge */}
        {achievement.unlocked && (
          <View style={styles.unlockedBadge}>
            <Text style={styles.unlockedText}>+{achievement.xpReward} XP</Text>
            <Text style={[styles.rarityText, { color: rarityColor }]}>
              {RARITY_LABELS[achievement.rarity] || achievement.rarity.toUpperCase()}
            </Text>
          </View>
        )}
      </View>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  backButton: {
    padding: 8,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerStats: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  headerStatsText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  levelSection: {
    padding: 18,
    backgroundColor: '#111',
    alignItems: 'center',
  },
  innerContainer: {
    width: '100%',
    maxWidth: 820,
  },
  scrollBodyCenter: {
    alignItems: 'center',
  },
  levelInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  levelLabel: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  xpText: {
    fontSize: 14,
    color: '#aaa',
  },
  xpBarContainer: {
    height: 8,
    backgroundColor: '#333',
    borderRadius: 4,
    overflow: 'hidden',
  },
  xpBarFill: {
    height: '100%',
    backgroundColor: '#E50914',
    borderRadius: 4,
  },
  categoryFilters: {
    maxHeight: 70,
    backgroundColor: '#0a0a0a',
  },
  categoryFiltersContent: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    gap: 10,
  },
  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#1a1a1a',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#333',
    marginRight: 10,
  },
  categoryButtonActive: {
    backgroundColor: '#E50914',
    borderColor: '#E50914',
  },
  categoryEmoji: {
    fontSize: 18,
    marginRight: 6,
  },
  categoryText: {
    color: '#aaa',
    fontSize: 14,
    fontWeight: '600',
  },
  categoryTextActive: {
    color: '#fff',
  },
  achievementsContainer: {
    flex: 1,
  },
  achievementsGrid: {
    width: '100%',
    maxWidth: 820,
    padding: 20,
    gap: 14,
  },
  achievementCard: {
    flexDirection: 'row',
    backgroundColor: '#1a1a1a',
    borderRadius: 15,
    padding: 15,
    borderWidth: 2,
    borderColor: '#333',
    marginBottom: 15,
    position: 'relative',
    overflow: 'hidden',
  },
  achievementCardLocked: {
    opacity: 0.6,
  },
  rarityGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.1,
  },
  achievementIcon: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#2a2a2a',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  achievementEmoji: {
    fontSize: 36,
  },
  achievementEmojiLocked: {
    opacity: 0.3,
  },
  achievementInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  achievementTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  achievementTitleLocked: {
    color: '#888',
  },
  achievementDescription: {
    fontSize: 13,
    color: '#bbb',
    marginBottom: 8,
  },
  achievementDescriptionLocked: {
    color: '#666',
  },
  progressContainer: {
    marginTop: 8,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#333',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#E50914',
  },
  progressText: {
    fontSize: 11,
    color: '#888',
    textAlign: 'right',
  },
  unlockedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  unlockedText: {
    fontSize: 12,
    color: '#E50914',
    fontWeight: '600',
  },
  rarityText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  emptyStateText: {
    color: '#666',
    fontSize: 16,
    textAlign: 'center',
  },
});
