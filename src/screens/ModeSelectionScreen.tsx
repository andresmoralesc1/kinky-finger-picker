import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, Animated, ScrollView, useWindowDimensions, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { GameMode, IntensityLevel } from '../types';
import AccessibleTouchable from '../components/AccessibleTouchable';
import RainbowHeroTitle from '../components/RainbowHeroTitle';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { useTheme } from '../context/ThemeContext';

const MODE_LABELS: Record<GameMode, string> = {
  hetero: 'Hetero',
  gay: 'Gay',
  lesbian: 'Lesbiana',
  couple: 'Solo Pareja',
  roulette: 'Ruleta',
};

const LEVEL_LABELS: Record<IntensityLevel, string> = {
  love: 'Enamorarse',
  mild: 'Suave',
  spicy: 'Picante',
  extreme: 'Extremo',
};

interface Props {
  onSelectMode: (mode: GameMode) => void;
  onQuickPlay?: () => void;
  onQuickLove?: () => void;
  onOpenSettings?: () => void;
  onOpenStats?: () => void;
  onOpenAchievements?: () => void;
  onOpenDailyChallenges?: () => void;
  onOpenThemes?: () => void;
  onOpenTutorial?: () => void;
  userLevel?: number;
  lastMode?: GameMode;
  lastLevel?: IntensityLevel;
  dailyCompletedCount?: number;
  dailyTotalCount?: number;
}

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
  userLevel = 1,
  lastMode,
  lastLevel,
  dailyCompletedCount = 0,
  dailyTotalCount = 0,
}: Props) {
  const { width } = useWindowDimensions();
  const { theme } = useTheme();
  const isCompact = width < 420;
  const isWide = width >= 920;
  const logoScale = React.useRef(new Animated.Value(1)).current;

  const quickPlaySubtitle = `${MODE_LABELS[lastMode || 'hetero']} • ${LEVEL_LABELS[lastLevel || 'mild']}`;

  React.useEffect(() => {
    if (process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID) return;
    const useNative = Platform.OS !== 'web';
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(logoScale, {
          toValue: 1.05,
          duration: 900,
          useNativeDriver: useNative,
        }),
        Animated.timing(logoScale, {
          toValue: 1,
          duration: 900,
          useNativeDriver: useNative,
        }),
      ])
    );
    pulseAnimation.start();
    return () => pulseAnimation.stop();
  }, []);

  const heroAndActions = (
    <View style={[styles.leftColumn, isWide && styles.leftColumnWide]}>
      {/* Brand Header */}
      <View style={[styles.heroSection, isWide && styles.heroSectionWide]}>
        <Animated.Image
          source={require('../../assets/logo.png')}
          style={[styles.logo, isWide && styles.logoWide, { transform: [{ scale: logoScale }] }]}
          resizeMode="contain"
        />
        <View style={styles.titleContainer}>
          <RainbowHeroTitle
            title="Kinky Finger Picker"
            tagline="Pon tus dedos en la pantalla, rompe el hielo o conéctate más profundo"
          />
        </View>
      </View>

      {/* Primary CTA: Quick Play */}
      {onQuickPlay && (
        <TouchableOpacity
          onPress={onQuickPlay}
          activeOpacity={0.88}
          accessibilityRole="button"
          accessibilityLabel="Partida Rápida"
          accessibilityHint={`Inicia una partida inmediata en modo ${quickPlaySubtitle}`}
          style={[styles.quickPlayTouchable, { shadowColor: theme.colors.primary }]}
        >
          <LinearGradient
            colors={theme.colors.gradients.primary}
            style={styles.quickPlayGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.quickPlayEmoji}>⚡</Text>
            <View style={styles.quickPlayTextGroup}>
              <Text style={styles.quickPlayTitle}>PARTIDA RÁPIDA</Text>
              <Text style={styles.quickPlaySub}>{quickPlaySubtitle}</Text>
            </View>
            <Text style={styles.quickPlayArrow}>→</Text>
          </LinearGradient>
        </TouchableOpacity>
      )}

      {/* Featured Experience: Enamorarse */}
      {onQuickLove && (
        <TouchableOpacity
          onPress={onQuickLove}
          activeOpacity={0.88}
          accessibilityRole="button"
          accessibilityLabel="Cita para Enamorarse"
          accessibilityHint="Inicia el modo pareja en nivel Enamorarse con 3 bloques progresivos de conexión"
          style={styles.loveBannerTouchable}
        >
          <LinearGradient
            colors={['rgba(255, 117, 160, 0.24)', 'rgba(136, 14, 79, 0.34)'] as const}
            style={styles.loveBannerGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={styles.loveBannerEmoji}>💞</Text>
            <View style={styles.loveBannerTextWrap}>
              <Text style={styles.loveBannerEyebrow}>NUEVO NIVEL · 36+ PREGUNTAS</Text>
              <Text style={styles.loveBannerTitle}>Cita para Enamorarse</Text>
              <Text style={styles.loveBannerSub}>
                3 bloques progresivos para conocerse de verdad (1 vs 1)
              </Text>
            </View>
            <Text style={styles.loveBannerArrow}>→</Text>
          </LinearGradient>
        </TouchableOpacity>
      )}

      {isWide && <PWAInstallButton />}
    </View>
  );

  const modesPanel = (
    <View style={[styles.rightColumn, isWide && styles.rightColumnWide]}>
      {/* Section Divider: Tactile Finger Modes */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Selector táctil (2 a 10 dedos)</Text>
        <Text style={styles.sectionStep}>Paso 1 de 2</Text>
      </View>

      {/* Classic 3 Modes */}
      <View style={[styles.modesGrid, isCompact && styles.modesGridCompact]}>
        <TouchableOpacity
          style={[styles.gridCard, { shadowColor: theme.colors.primary }]}
          onPress={() => onSelectMode('hetero')}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Modo Hetero"
          accessibilityHint="Modo mixto con pantalla dividida para mujeres y hombres"
        >
          <LinearGradient
            colors={theme.colors.gradients.primary}
            style={styles.cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={styles.cardEmoji}>♀️♂️</Text>
            <Text style={styles.cardTitle}>Hetero</Text>
            <Text style={styles.cardSub}>Pantalla dividida</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.gridCard, { shadowColor: theme.colors.secondary }]}
          onPress={() => onSelectMode('gay')}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Modo Gay"
          accessibilityHint="Modo completo para chicos"
        >
          <LinearGradient
            colors={theme.colors.gradients.secondary}
            style={styles.cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={styles.cardEmoji}>♂️♂️</Text>
            <Text style={styles.cardTitle}>Gay</Text>
            <Text style={styles.cardSub}>Solo chicos</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.gridCard, { shadowColor: theme.colors.accent }]}
          onPress={() => onSelectMode('lesbian')}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Modo Lesbiana"
          accessibilityHint="Modo completo para chicas"
        >
          <LinearGradient
            colors={theme.colors.gradients.accent}
            style={styles.cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={styles.cardEmoji}>♀️♀️</Text>
            <Text style={styles.cardTitle}>Lesbiana</Text>
            <Text style={styles.cardSub}>Solo chicas</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* Alternative Modes: Couple 1v1 & Name Roulette */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Otras formas de jugar</Text>
      </View>

      <View style={[styles.specialModesRow, isCompact && styles.modesGridCompact]}>
        <TouchableOpacity
          style={[styles.specialCard, { borderColor: theme.colors.borderColor }]}
          onPress={() => onSelectMode('couple')}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Modo Solo Pareja"
          accessibilityHint="Turnos alternados 1 contra 1 para dos personas"
        >
          <LinearGradient
            colors={['#251120', '#140A14'] as const}
            style={styles.specialCardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={styles.specialEmoji}>💘</Text>
            <View style={styles.specialTextWrap}>
              <Text style={styles.specialTitle}>Solo Pareja</Text>
              <Text style={styles.specialSub}>Turnos 1 vs 1 para dos</Text>
            </View>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.specialCard, { borderColor: theme.colors.borderColor }]}
          onPress={() => onSelectMode('roulette')}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Modo Ruleta de Nombres"
          accessibilityHint="Gira la ruleta con los nombres del grupo sin poner dedos"
        >
          <LinearGradient
            colors={['#121A2A', '#0B101B'] as const}
            style={styles.specialCardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={styles.specialEmoji}>🎡</Text>
            <View style={styles.specialTextWrap}>
              <Text style={styles.specialTitle}>Ruleta de Nombres</Text>
              <Text style={styles.specialSub}>Sin dedos · ideal mesa/PC</Text>
            </View>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {!isWide && <PWAInstallButton />}
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Full-screen Background: Tacón Rojo */}
      <Image
        source={require('../../assets/red-heel.jpg')}
        style={styles.backgroundImage}
        resizeMode="cover"
      />
      {/* Dark Vignette & Gradient Overlay for high contrast */}
      <LinearGradient
        colors={[
          'rgba(5, 0, 4, 0.74)',
          'rgba(14, 0, 8, 0.86)',
          'rgba(5, 0, 4, 0.95)',
        ] as const}
        style={styles.backgroundOverlay}
      />

      <ScrollView
        style={styles.scrollWrapper}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.cardWrapper, isWide && styles.cardWrapperWide]}>
          {/* Top Bar: Clean metadata left, 44px Action Icons right */}
          <View style={styles.topBar}>
            <Text style={styles.metaText}>
              18+ Fiesta  ·  Nivel {userLevel}
              {dailyTotalCount > 0 ? `  ·  ${dailyCompletedCount}/${dailyTotalCount} retos hoy` : ''}
            </Text>

            <View style={styles.headerButtons}>
              {onOpenThemes && (
                <AccessibleTouchable
                  style={[styles.iconButton, { borderColor: theme.colors.borderColor }]}
                  onPress={onOpenThemes}
                  accessibilityLabel="Temas visuales"
                  accessibilityHint="Personaliza los colores de la aplicación"
                  accessibilityRole="button"
                >
                  <Text style={styles.iconButtonText}>🎨</Text>
                </AccessibleTouchable>
              )}
              {onOpenTutorial && (
                <AccessibleTouchable
                  style={styles.iconButton}
                  onPress={onOpenTutorial}
                  accessibilityLabel="Cómo jugar"
                  accessibilityHint="Abre la guía rápida del juego"
                  accessibilityRole="button"
                >
                  <Text style={styles.iconButtonText}>❓</Text>
                </AccessibleTouchable>
              )}
              {onOpenDailyChallenges && (
                <AccessibleTouchable
                  style={styles.iconButton}
                  onPress={onOpenDailyChallenges}
                  accessibilityLabel="Desafíos diarios"
                  accessibilityHint="Ver tus desafíos diarios y recompensas"
                  accessibilityRole="button"
                >
                  <Text style={styles.iconButtonText}>🎯</Text>
                </AccessibleTouchable>
              )}
              {onOpenAchievements && (
                <AccessibleTouchable
                  style={styles.iconButton}
                  onPress={onOpenAchievements}
                  accessibilityLabel="Logros"
                  accessibilityHint="Ver tus logros desbloqueados"
                  accessibilityRole="button"
                >
                  <Text style={styles.iconButtonText}>🏆</Text>
                </AccessibleTouchable>
              )}
              {onOpenStats && (
                <AccessibleTouchable
                  style={styles.iconButton}
                  onPress={onOpenStats}
                  accessibilityLabel="Estadísticas"
                  accessibilityHint="Ver tus estadísticas de juego"
                  accessibilityRole="button"
                >
                  <Text style={styles.iconButtonText}>📊</Text>
                </AccessibleTouchable>
              )}
              {onOpenSettings && (
                <AccessibleTouchable
                  style={styles.iconButton}
                  onPress={onOpenSettings}
                  accessibilityLabel="Ajustes"
                  accessibilityHint="Abrir ajustes para personalizar el juego"
                  accessibilityRole="button"
                >
                  <Text style={styles.iconButtonText}>⚙️</Text>
                </AccessibleTouchable>
              )}
            </View>
          </View>

          {/* Responsive Body: 2 columns on desktop, single thumb-friendly column on mobile */}
          <View style={[styles.mainBody, isWide && styles.mainBodyWide]}>
            {heroAndActions}
            {modesPanel}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050205',
    width: '100%',
  },
  scrollWrapper: {
    flex: 1,
    width: '100%',
  },
  scrollContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 16,
    minHeight: '100%',
  },
  cardWrapper: {
    width: '100%',
    maxWidth: 660,
    alignItems: 'center',
  },
  cardWrapperWide: {
    maxWidth: 1120,
  },
  topBar: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
    flexWrap: 'wrap',
    gap: 8,
  },
  metaText: {
    color: 'rgba(255, 255, 255, 0.84)',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.3,
    fontVariant: ['tabular-nums'],
  },
  headerButtons: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  iconButtonText: {
    fontSize: 18,
  },
  mainBody: {
    width: '100%',
  },
  mainBodyWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 28,
  },
  leftColumn: {
    width: '100%',
  },
  leftColumnWide: {
    flex: 1,
    maxWidth: 460,
  },
  rightColumn: {
    width: '100%',
  },
  rightColumnWide: {
    flex: 1.25,
  },
  heroSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 16,
    width: '100%',
    paddingHorizontal: 4,
  },
  heroSectionWide: {
    marginBottom: 22,
  },
  logo: {
    width: 68,
    height: 68,
  },
  logoWide: {
    width: 82,
    height: 82,
  },
  titleContainer: {
    flex: 1,
  },
  backgroundImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  backgroundOverlay: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  quickPlayTouchable: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 12,
    elevation: 8,
    shadowColor: '#E50914',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
  },
  quickPlayGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 18,
    gap: 12,
  },
  quickPlayEmoji: {
    fontSize: 26,
  },
  quickPlayTextGroup: {
    flex: 1,
  },
  quickPlayTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 0.5,
  },
  quickPlaySub: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.88)',
    marginTop: 1,
  },
  quickPlayArrow: {
    fontSize: 20,
    color: '#fff',
    fontWeight: 'bold',
  },
  loveBannerTouchable: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 18,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 117, 160, 0.5)',
  },
  loveBannerGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 16,
    gap: 12,
  },
  loveBannerEmoji: {
    fontSize: 28,
  },
  loveBannerTextWrap: {
    flex: 1,
  },
  loveBannerEyebrow: {
    color: '#FFB3C6',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 2,
  },
  loveBannerTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
  },
  loveBannerSub: {
    color: 'rgba(255, 232, 240, 0.82)',
    fontSize: 12,
    marginTop: 2,
  },
  loveBannerArrow: {
    color: '#FFB3C6',
    fontSize: 20,
    fontWeight: 'bold',
  },
  sectionHeader: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.78)',
    letterSpacing: 0.3,
  },
  sectionStep: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.5)',
  },
  modesGrid: {
    width: '100%',
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  modesGridCompact: {
    flexDirection: 'column',
  },
  gridCard: {
    flex: 1,
    minHeight: 124,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    shadowColor: '#E50914',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  cardGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
  },
  cardEmoji: {
    fontSize: 28,
    marginBottom: 6,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 0.3,
    marginBottom: 2,
  },
  cardSub: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.88)',
    textAlign: 'center',
    fontWeight: '500',
  },
  specialModesRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  specialCard: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1.5,
    minHeight: 78,
  },
  specialCardGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
    gap: 12,
  },
  specialEmoji: {
    fontSize: 28,
  },
  specialTextWrap: {
    flex: 1,
  },
  specialTitle: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 2,
  },
  specialSub: {
    color: 'rgba(255, 255, 255, 0.72)',
    fontSize: 12,
    fontWeight: '500',
  },
});
