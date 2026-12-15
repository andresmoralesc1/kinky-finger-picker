import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableOpacity,
  Modal,
  useWindowDimensions,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Achievement } from '../types';
import { getRarityColor, getRarityGlow, getLocalizedAchievement } from '../utils/achievements';
import { soundManager } from '../utils/sounds';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import ConfettiEffect from './ConfettiEffect';
import { OpticMeshCard } from './ui/OpticSurface';
import { ModernIcon, ModernIconName } from './ui/ModernIcon';

interface Props {
  achievement: Achievement;
  onClose: () => void;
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

export default function AchievementUnlockedModal({ achievement, onClose }: Props) {
  const { width } = useWindowDimensions();
  const { theme } = useTheme();
  const { lang, tr } = useLanguage();
  const scaleAnim = useRef(new Animated.Value(0.86)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const rarityColor = getRarityColor(achievement.rarity);
  const localized = getLocalizedAchievement(achievement, lang);

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    soundManager.playSound('winner');

    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 65,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 260,
        useNativeDriver: true,
      }),
    ]).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();

    const timeout = setTimeout(() => {
      onClose();
    }, 5200);

    return () => {
      loop.stop();
      clearTimeout(timeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const glowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.25, 0.72],
  });

  const rarityLabels: Record<string, string> = {
    common: tr('COMÚN', 'COMMON'),
    rare: tr('RARO', 'RARE'),
    epic: tr('ÉPICO', 'EPIC'),
    legendary: tr('LEGENDARIO', 'LEGENDARY'),
  };

  return (
    <Modal
      visible={true}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent={true}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          activeOpacity={1}
          style={styles.backdrop}
          onPress={onClose}
          accessibilityLabel={tr('Cerrar modal', 'Close modal')}
          accessibilityRole="button"
        />

        <ConfettiEffect colors={[rarityColor, theme.colors.primary, '#FFFFFF']} particleCount={70} />

        <Animated.View
          style={[
            styles.cardAnimWrap,
            {
              width: Math.min(width * 0.9, 400),
              transform: [{ scale: scaleAnim }],
              opacity: fadeAnim,
            },
          ]}
        >
          <OpticMeshCard
            tone="obsidian"
            accentGlow={rarityColor}
            secondaryGlow={getRarityGlow(achievement.rarity)}
            luminous
            borderColor={rarityColor}
            contentStyle={styles.cardContent}
          >
            <TouchableOpacity
              style={styles.closeIconBtn}
              onPress={onClose}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={tr('Cerrar', 'Close')}
            >
              <ModernIcon name="x" size={19} color="#A1A1AA" strokeWidth={2} />
            </TouchableOpacity>

            <Text style={styles.unlockLabel}>
              {tr('LOGRO DESBLOQUEADO', 'ACHIEVEMENT UNLOCKED')}
            </Text>

            <View style={[styles.iconRing, { borderColor: rarityColor }]}>
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.iconGlow,
                  {
                    borderColor: rarityColor,
                    opacity: glowOpacity,
                  },
                ]}
              />
              <ModernIcon
                name={getAchievementVectorIcon(achievement)}
                size={40}
                color={rarityColor}
                strokeWidth={1.7}
              />
            </View>

            <Text style={[styles.title, { color: rarityColor }]}>{localized.title}</Text>
            <Text style={styles.description}>{localized.description}</Text>

            <View style={styles.metaRow}>
              <Text style={[styles.rarityText, { color: rarityColor }]}>
                {rarityLabels[achievement.rarity] || achievement.rarity.toUpperCase()}
              </Text>
              <Text style={styles.metaDivider}>·</Text>
              <Text style={styles.xpValue}>+{achievement.xpReward} XP</Text>
            </View>

            <TouchableOpacity
              style={[styles.closeButton, { backgroundColor: theme.colors.primary }]}
              activeOpacity={0.86}
              onPress={() => {
                try {
                  onClose();
                } catch (err) {
                  console.error('Error closing achievement modal:', err);
                }
              }}
              accessibilityLabel={tr('Continuar', 'Continue')}
              accessibilityRole="button"
            >
              <Text style={styles.closeButtonText}>{tr('Continuar', 'Continue')}</Text>
            </TouchableOpacity>
          </OpticMeshCard>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10000,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.9)',
  },
  cardAnimWrap: {
    position: 'relative',
  },
  cardContent: {
    padding: 28,
    alignItems: 'center',
    position: 'relative',
  },
  closeIconBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  unlockLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#A1A1AA',
    textAlign: 'center',
    letterSpacing: 1.8,
    marginBottom: 20,
    marginTop: 6,
  },
  iconRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(255,255,255,0.03)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    marginBottom: 18,
    position: 'relative',
    overflow: 'visible',
  },
  iconGlow: {
    position: 'absolute',
    width: 114,
    height: 114,
    borderRadius: 57,
    borderWidth: 2.5,
  },
  title: {
    fontSize: 23,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: -0.4,
  },
  description: {
    fontSize: 14.5,
    color: '#D4D4D8',
    textAlign: 'center',
    marginBottom: 18,
    lineHeight: 22,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 22,
  },
  rarityText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  metaDivider: {
    color: '#52525B',
    fontSize: 14,
  },
  xpValue: {
    fontSize: 15,
    fontWeight: '800',
    color: '#34D399',
    fontVariant: ['tabular-nums'],
  },
  closeButton: {
    width: '100%',
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
