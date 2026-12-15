import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { DailyChallenge } from '../types';
import {
  getDifficultyColor,
  getDifficultyText,
  getLocalizedDailyChallenge,
} from '../utils/dailyChallenges';
import { useLanguage } from '../context/LanguageContext';
import { OpticMeshCard } from './ui/OpticSurface';
import { ModernIcon, ModernIconName } from './ui/ModernIcon';

interface Props {
  challenge: DailyChallenge;
  index: number;
}

function getChallengeVectorIcon(challenge: DailyChallenge): ModernIconName {
  if (challenge.completed) return 'check';
  switch (challenge.difficulty) {
    case 'epic':
      return 'zap';
    case 'hard':
      return 'flame';
    default:
      return 'target';
  }
}

export default function DailyChallengeCard({ challenge, index }: Props) {
  const { lang } = useLanguage();
  const localized = getLocalizedDailyChallenge(challenge, lang);
  const scaleAnim = useRef(new Animated.Value(0.96)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  const difficultyColor = getDifficultyColor(challenge.difficulty);
  const progressPercent = Math.min((challenge.progress / challenge.requirement) * 100, 100);

  const difficultyLabel =
    lang === 'en'
      ? challenge.difficulty === 'normal'
        ? 'NORMAL'
        : challenge.difficulty === 'hard'
        ? 'HARD'
        : 'EPIC'
      : getDifficultyText(challenge.difficulty);

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 65,
        friction: 8,
        delay: index * 60,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 240,
        delay: index * 60,
        useNativeDriver: true,
      }),
    ]).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: progressPercent,
      duration: 400,
      useNativeDriver: false,
    }).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progressPercent]);

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  const accent = challenge.completed ? '#34D399' : difficultyColor;

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        },
      ]}
    >
      <OpticMeshCard
        tone={challenge.completed ? 'mild' : 'obsidian'}
        accentGlow={accent}
        luminous={challenge.completed}
        borderColor={
          challenge.completed ? 'rgba(52, 211, 153, 0.45)' : 'rgba(255,255,255,0.09)'
        }
        contentStyle={styles.cardInner}
      >
        <View style={styles.iconSlot}>
          <ModernIcon
            name={getChallengeVectorIcon(challenge)}
            size={23}
            color={accent}
            strokeWidth={1.9}
          />
        </View>

        <View style={styles.content}>
          <View style={styles.header}>
            <Text style={styles.title} numberOfLines={1}>
              {localized.title}
            </Text>
            <Text style={[styles.difficultyLabel, { color: accent }]}>{difficultyLabel}</Text>
          </View>

          <Text style={styles.description}>{localized.description}</Text>

          <View style={styles.progressSection}>
            <View style={styles.progressBar}>
              <Animated.View
                style={[
                  styles.progressBarFill,
                  {
                    width: progressWidth,
                    backgroundColor: accent,
                  },
                ]}
              />
            </View>
            <Text style={styles.progressText}>
              {challenge.progress}/{challenge.requirement}
            </Text>
          </View>

          <View style={styles.rewardRow}>
            {challenge.completed && (
              <ModernIcon name="check" size={13} color="#34D399" strokeWidth={2.5} />
            )}
            <Text style={[styles.rewardText, challenge.completed && { color: '#34D399' }]}>
              +{challenge.xpReward} XP
            </Text>
          </View>
        </View>
      </OpticMeshCard>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  cardInner: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconSlot: {
    width: 42,
    height: 42,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    backgroundColor: 'transparent',
  },
  content: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    gap: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    flex: 1,
  },
  difficultyLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  description: {
    fontSize: 13,
    color: '#A1A1AA',
    marginBottom: 10,
    lineHeight: 18,
  },
  progressSection: {
    marginBottom: 6,
  },
  progressBar: {
    height: 5,
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 11,
    color: '#71717A',
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  rewardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  rewardText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#E50914',
  },
});
