import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ScrollView,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { GameMode, IntensityLevel } from '../types';
import AccessibleTouchable from '../components/AccessibleTouchable';
import RainbowHeroTitle from '../components/RainbowHeroTitle';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { WarpDesignCard, buildModeWarpCards } from '../components/ui/WarpCarousel';
import { OpticAmbientGlow, OpticMeshCard, OPTIC_TONES } from '../components/ui/OpticSurface';
import { ModernIcon, ModernIconName } from '../components/ui/ModernIcon';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

interface Props {
  onSelectMode: (mode: GameMode) => void;
  onQuickPlay?: () => void;
  onQuickLove?: () => void;
  onQuickLevel?: (level: IntensityLevel) => void;
  onOpenSettings?: () => void;
  onOpenStats?: () => void;
  onOpenAchievements?: () => void;
  onOpenDailyChallenges?: () => void;
  onOpenThemes?: () => void;
  onOpenTutorial?: () => void;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  userLevel?: number;
  lastMode?: GameMode;
  lastLevel?: IntensityLevel;
  dailyCompletedCount?: number;
  dailyTotalCount?: number;
}

const MODE_ORDER: GameMode[] = ['hetero', 'gay', 'lesbian', 'couple', 'roulette'];

const MODE_GLOWS: Record<GameMode, string> = {
  hetero: '#E84396',
  gay: '#12B0E8',
  lesbian: '#A855F7',
  couple: '#EC4899',
  roulette: '#F59E0B',
};

export default function ModeSelectionScreen({
  onSelectMode,
  onQuickPlay,
  onQuickLove,
  onOpenSettings,
  onOpenStats,
  onOpenAchievements,
  onOpenDailyChallenges,
  onOpenThemes,
  onOpenTutorial,
  soundEnabled = true,
  onToggleSound,
  userLevel = 1,
  lastMode,
  lastLevel,
  dailyCompletedCount = 0,
  dailyTotalCount = 0,
}: Props) {
  const { width } = useWindowDimensions();
  const { theme } = useTheme();
  const { lang, toggleLang, tr } = useLanguage();
  const isFiveCol = width >= 960;
  const isTablet = width >= 600 && width < 960;
  const isWide = width >= 680;
  const logoScale = React.useRef(new Animated.Value(1)).current;

  const [focusedMode, setFocusedMode] = useState<GameMode>(lastMode || 'hetero');
  const modeCards = useMemo(() => buildModeWarpCards(lang), [lang]);
  const activeGlow = MODE_GLOWS[focusedMode] || '#E84396';

  const modeLabels: Record<GameMode, string> = {
    hetero: tr('Hetero', 'Mixed'),
    gay: 'Gay',
    lesbian: tr('Lesbiana', 'Lesbian'),
    couple: tr('Solo Pareja', 'Couples Only'),
    roulette: tr('Ruleta', 'Roulette'),
  };

  const modeAccessibilityLabels: Record<GameMode, string> = {
    hetero: tr('Modo Hetero', 'Mixed Mode'),
    gay: tr('Modo Gay', 'Gay Mode'),
    lesbian: tr('Modo Lesbiana', 'Lesbian Mode'),
    couple: tr('Modo Solo Pareja', 'Couples Only Mode'),
    roulette: tr('Modo Ruleta de Nombres', 'Name Roulette Mode'),
  };

  const levelLabels: Record<IntensityLevel, string> = {
    love: tr('Enamorarse', 'Fall in Love'),
    mild: tr('Suave', 'Mild'),
    spicy: tr('Picante', 'Spicy'),
    extreme: tr('Extremo', 'Extreme'),
  };

  const quickPlaySubtitle = `${modeLabels[lastMode || 'hetero']} • ${levelLabels[lastLevel || 'mild']}`;

  React.useEffect(() => {
    if (process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID) return;
    const useNative = Platform.OS !== 'web';
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(logoScale, {
          toValue: 1.035,
          duration: 1600,
          useNativeDriver: useNative,
        }),
        Animated.timing(logoScale, {
          toValue: 1,
          duration: 1600,
          useNativeDriver: useNative,
        }),
      ])
    );
    pulseAnimation.start();
    return () => pulseAnimation.stop();
  }, [logoScale]);

  const footerItems: Array<{
    key: string;
    icon: ModernIconName;
    label: string;
    accessibilityLabel: string;
    accessibilityHint: string;
    onPress?: () => void;
    badge?: string;
  }> = [
    ...(onOpenDailyChallenges
      ? [
          {
            key: 'daily',
            icon: 'target' as ModernIconName,
            label: tr('Desafíos', 'Daily'),
            accessibilityLabel: tr('Desafíos diarios', 'Daily challenges'),
            accessibilityHint: tr('Ver tus desafíos diarios y recompensas', 'View your daily challenges and rewards'),
            onPress: onOpenDailyChallenges,
            badge: dailyTotalCount > 0 ? `${dailyCompletedCount}/${dailyTotalCount}` : undefined,
          },
        ]
      : []),
    ...(onOpenAchievements
      ? [
          {
            key: 'achievements',
            icon: 'trophy' as ModernIconName,
            label: tr('Logros', 'Awards'),
            accessibilityLabel: tr('Logros', 'Achievements'),
            accessibilityHint: tr('Ver tus logros desbloqueados', 'View unlocked achievements'),
            onPress: onOpenAchievements,
          },
        ]
      : []),
    ...(onOpenStats
      ? [
          {
            key: 'stats',
            icon: 'bar-chart' as ModernIconName,
            label: tr('Stats', 'Stats'),
            accessibilityLabel: tr('Estadísticas', 'Stats'),
            accessibilityHint: tr('Ver tus estadísticas de juego', 'View your game stats'),
            onPress: onOpenStats,
          },
        ]
      : []),
    ...(onOpenThemes
      ? [
          {
            key: 'themes',
            icon: 'palette' as ModernIconName,
            label: tr('Temas', 'Themes'),
            accessibilityLabel: tr('Temas visuales', 'Visual themes'),
            accessibilityHint: tr('Personaliza los colores de la aplicación', 'Customize app colors'),
            onPress: onOpenThemes,
          },
        ]
      : []),
    ...(onOpenTutorial
      ? [
          {
            key: 'tutorial',
            icon: 'help' as ModernIconName,
            label: tr('Guía', 'Guide'),
            accessibilityLabel: tr('Cómo jugar', 'How to play'),
            accessibilityHint: tr('Abre la guía rápida del juego', 'Open quick game guide'),
            onPress: onOpenTutorial,
          },
        ]
      : []),
  ];

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <OpticAmbientGlow color={activeGlow} intensity={0.22} />

      <ScrollView
        style={styles.scrollWrapper}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.pageShell}>
          {/* Focused Single-Row Top Bar: Brand + ONLY 3 Immediate Transparent Vector Controls (44px hitboxes) */}
          <View style={styles.topBar}>
            <View style={styles.brandMini}>
              <Animated.Image
                source={require('../../assets/logo.png')}
                style={[styles.logo, { transform: [{ scale: logoScale }] }]}
                resizeMode="cover"
              />
              <Text style={styles.metaText} numberOfLines={1}>
                {tr(`18+  ·  Nivel ${userLevel}`, `18+  ·  Level ${userLevel}`)}
              </Text>
            </View>

            <View style={styles.headerActions}>
              <TouchableOpacity
                style={styles.ghostLangBtn}
                onPress={toggleLang}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={tr('Cambiar idioma a inglés', 'Switch language to Spanish')}
              >
                <ModernIcon name="globe" size={18} color="#D4D4D8" strokeWidth={1.7} />
                <Text style={styles.ghostLangText}>{lang === 'es' ? 'ES' : 'EN'}</Text>
              </TouchableOpacity>

              {onToggleSound && (
                <TouchableOpacity
                  style={styles.ghostIconBtn}
                  onPress={onToggleSound}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel={
                    soundEnabled
                      ? tr('Silenciar sonido', 'Mute audio')
                      : tr('Activar sonido', 'Unmute audio')
                  }
                >
                  <ModernIcon
                    name={soundEnabled ? 'volume-on' : 'volume-off'}
                    size={20}
                    color={soundEnabled ? '#E4E4E7' : '#FF4D5A'}
                    strokeWidth={1.75}
                  />
                </TouchableOpacity>
              )}

              {onOpenSettings && (
                <AccessibleTouchable
                  style={styles.ghostIconBtn}
                  onPress={onOpenSettings}
                  accessibilityLabel={tr('Ajustes', 'Settings')}
                  accessibilityHint={tr('Abrir ajustes para personalizar el juego', 'Open settings to customize the game')}
                  accessibilityRole="button"
                >
                  <ModernIcon name="settings" size={20} color="#E4E4E7" strokeWidth={1.75} />
                </AccessibleTouchable>
              )}
            </View>
          </View>

          <View style={styles.headerHairline} />

          {/* Compact Editorial Hero */}
          <View style={styles.heroCenterBlock}>
            <RainbowHeroTitle
              title="Kinky Finger Picker"
              tagline={tr(
                'Elige un modo o empieza al instante.',
                'Pick a mode or jump straight in.'
              )}
              align="center"
            />
          </View>

          {/* Immediate Above-the-Fold Shortcuts: Quick Play & Fall in Love */}
          {(onQuickPlay || onQuickLove) && (
            <View style={[styles.featuredRow, !isWide && styles.stackCol]}>
              {onQuickPlay && (
                <TouchableOpacity
                  onPress={onQuickPlay}
                  activeOpacity={0.86}
                  accessibilityRole="button"
                  accessibilityLabel={tr('Partida Rápida', 'Quick Play')}
                  accessibilityHint={tr(
                    `Inicia una partida inmediata en modo ${quickPlaySubtitle}`,
                    `Start an instant game in ${quickPlaySubtitle}`
                  )}
                  style={styles.flexHalf}
                >
                  <OpticMeshCard tone="extreme" contentStyle={styles.shortcutInner}>
                    <View style={styles.shortcutLeft}>
                      <ModernIcon name="zap" size={20} color={OPTIC_TONES.extreme.accent} strokeWidth={1.85} />
                      <View style={styles.shortcutTextCol}>
                        <Text style={styles.shortcutTitle} numberOfLines={1}>
                          {tr('PARTIDA RÁPIDA', 'QUICK PLAY')}
                        </Text>
                        <Text style={styles.shortcutSub} numberOfLines={1}>
                          {quickPlaySubtitle}
                        </Text>
                      </View>
                    </View>
                    <ModernIcon name="arrow-right" size={18} color={OPTIC_TONES.extreme.accent} strokeWidth={1.9} />
                  </OpticMeshCard>
                </TouchableOpacity>
              )}

              {onQuickLove && (
                <TouchableOpacity
                  onPress={onQuickLove}
                  activeOpacity={0.86}
                  accessibilityRole="button"
                  accessibilityLabel={tr('Cita para Enamorarse', 'Fall in Love Date')}
                  accessibilityHint={tr(
                    'Inicia el modo pareja en nivel Enamorarse con 3 bloques progresivos de conexión',
                    'Start couples mode on Fall in Love level with 3 progressive connection blocks'
                  )}
                  style={styles.flexHalf}
                >
                  <OpticMeshCard tone="love" contentStyle={styles.shortcutInner}>
                    <View style={styles.shortcutLeft}>
                      <ModernIcon name="heart" size={20} color={OPTIC_TONES.love.accent} strokeWidth={1.85} />
                      <View style={styles.shortcutTextCol}>
                        <Text style={styles.shortcutTitle} numberOfLines={1}>
                          {tr('Cita para Enamorarse', 'Fall in Love Date')}
                        </Text>
                        <Text style={styles.shortcutSub} numberOfLines={1}>
                          {tr('Conexión profunda · 25° · 1 vs 1', 'Deep connection · 25° · 1 vs 1')}
                        </Text>
                      </View>
                    </View>
                    <ModernIcon name="arrow-right" size={18} color={OPTIC_TONES.love.accent} strokeWidth={1.9} />
                  </OpticMeshCard>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Symmetrical 5-Mode Luminous Grid (5-col desktop · 3+2 tablet · 2x2 + panoramic banner mobile) */}
          <View style={styles.cardsSection}>
            <View style={styles.cardsGrid}>
              {modeCards.map((card, idx) => {
                const mode = (card.id as GameMode) || MODE_ORDER[idx] || 'hetero';
                const isMobileBanner = !isFiveCol && !isTablet && idx === modeCards.length - 1;
                const isTabletBottomRow = isTablet && idx >= 3;
                const slotStyle = isFiveCol
                  ? styles.cardSlotFive
                  : isTablet
                  ? isTabletBottomRow
                    ? styles.cardSlotHalf
                    : styles.cardSlotThree
                  : isMobileBanner
                  ? styles.cardSlotFull
                  : styles.cardSlotTwo;

                return (
                  <View key={mode} style={slotStyle}>
                    <WarpDesignCard
                      card={card}
                      layout={isMobileBanner || isTabletBottomRow ? 'banner' : 'card'}
                      showCenterMetric={false}
                      selected={lastMode === mode}
                      selectedLabel={tr('Último', 'Last')}
                      onHoverIn={() => setFocusedMode(mode)}
                      onPress={() => onSelectMode(mode)}
                      accessibilityLabel={modeAccessibilityLabels[mode]}
                    />
                  </View>
                );
              })}
            </View>
          </View>

          {/* Clean Labeled Bottom Navigation Bar with Transparent Modern Vector Icons */}
          {footerItems.length > 0 && (
            <View style={styles.utilityDock}>
              {footerItems.map((item) => (
                <AccessibleTouchable
                  key={item.key}
                  style={styles.utilityDockItem}
                  onPress={item.onPress}
                  accessibilityLabel={item.accessibilityLabel}
                  accessibilityHint={item.accessibilityHint}
                  accessibilityRole="button"
                >
                  <ModernIcon name={item.icon} size={19} color="#D4D4D8" strokeWidth={1.7} />
                  <Text style={styles.utilityDockLabel} numberOfLines={1}>
                    {item.label}
                    {item.badge ? ` · ${item.badge}` : ''}
                  </Text>
                </AccessibleTouchable>
              ))}
            </View>
          )}

          <PWAInstallButton />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    width: '100%',
  },
  scrollWrapper: {
    flex: 1,
    width: '100%',
  },
  scrollContent: {
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 18,
    paddingBottom: 38,
    minHeight: '100%',
  },
  pageShell: {
    width: '100%',
    maxWidth: 1120,
    alignItems: 'center',
  },
  topBar: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 10,
    gap: 12,
  },
  brandMini: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 1,
  },
  logo: {
    width: 34,
    height: 34,
    borderRadius: 10,
  },
  metaText: {
    color: '#A1A1AA',
    fontSize: 12.5,
    fontWeight: '600',
    letterSpacing: 0.25,
    fontVariant: ['tabular-nums'],
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
  },
  ghostLangBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 44,
    paddingHorizontal: 10,
    backgroundColor: 'transparent',
  },
  ghostLangText: {
    color: '#E4E4E7',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  ghostIconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  headerHairline: {
    width: '100%',
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 16,
  },
  heroCenterBlock: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 18,
    paddingHorizontal: 6,
  },
  featuredRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  stackCol: {
    flexDirection: 'column',
  },
  flexHalf: {
    flex: 1,
  },
  shortcutInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 18,
    minHeight: 72,
    gap: 12,
  },
  shortcutLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    flex: 1,
  },
  shortcutTextCol: {
    flex: 1,
    gap: 2,
  },
  shortcutTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  shortcutSub: {
    fontSize: 12.5,
    color: '#A1A1AA',
    fontWeight: '500',
  },
  cardsSection: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 22,
  },
  cardsGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  cardSlotFive: {
    width: '18.8%',
    minWidth: 168,
  },
  cardSlotThree: {
    width: '31.8%',
  },
  cardSlotHalf: {
    width: '48.8%',
  },
  cardSlotTwo: {
    width: '48%',
  },
  cardSlotFull: {
    width: '100%',
  },
  utilityDock: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 10,
  },
  utilityDockItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: 'transparent',
  },
  utilityDockLabel: {
    color: '#A1A1AA',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
});
