import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ScrollView,
  Switch,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { IntensityLevel, QuestionCategory, Settings } from '../types';
import AccessibleTouchable from '../components/AccessibleTouchable';
import { SwipeableScreen } from '../components/SwipeGesture';
import { useTheme } from '../context/ThemeContext';
import { soundManager } from '../utils/sounds';

interface Props {
  settings: Settings;
  onUpdateSettings: (settings: Settings) => void;
  onSelectLevel: (level: IntensityLevel) => void;
  onBack: () => void;
}

const QUICK_CATEGORIES: Array<{ id: QuestionCategory; label: string; emoji: string }> = [
  { id: 'classic', label: 'Clásico', emoji: '🎲' },
  { id: 'romantic', label: 'Romántico', emoji: '💘' },
  { id: 'party', label: 'Fiesta', emoji: '🎉' },
  { id: 'nsfw', label: 'Picante +18', emoji: '🔥' },
];

const LEVEL_CARDS: Array<{
  id: IntensityLevel;
  emoji: string;
  title: string;
  subtitle: string;
  detail: string;
  gradient: readonly [string, string];
  hint: string;
}> = [
  {
    id: 'love',
    emoji: '💞',
    title: 'Enamorarse',
    subtitle: 'Conexión profunda',
    detail: '3 bloques progresivos para conocerse de verdad',
    gradient: ['#BE185D', '#6D1446'] as const,
    hint: 'Preguntas profundas y dinámicas de conexión inspiradas en psicología para conocerse mejor',
  },
  {
    id: 'mild',
    emoji: '🌶️',
    title: 'Suave',
    subtitle: 'Coqueto y divertido',
    detail: 'Ideal para romper el hielo y reír en grupo',
    gradient: ['#059669', '#065F46'] as const,
    hint: 'Preguntas coquetas y divertidas para romper el hielo',
  },
  {
    id: 'spicy',
    emoji: '🌶️🌶️',
    title: 'Picante',
    subtitle: 'Subiendo el calor',
    detail: 'Besos, confesiones y retos directos',
    gradient: ['#EA580C', '#9A3412'] as const,
    hint: 'Subiendo la temperatura con besos y retos directos',
  },
  {
    id: 'extreme',
    emoji: '🌶️🌶️🌶️',
    title: 'Extremo',
    subtitle: 'Sin límites · +18',
    detail: 'Solo para grupos con total confianza',
    gradient: ['#E50914', '#8E0E00'] as const,
    hint: 'Sin filtros ni límites, solo adultos mayores de 18',
  },
];

export default function LevelSelectionScreen({
  settings,
  onUpdateSettings,
  onSelectLevel,
  onBack,
}: Props) {
  const { width } = useWindowDimensions();
  const { theme } = useTheme();
  const isTwoCol = width >= 560;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const cardAnims = useRef(LEVEL_CARDS.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 320,
      useNativeDriver: true,
    }).start();

    cardAnims.forEach((anim, idx) => {
      Animated.timing(anim, {
        toValue: 1,
        delay: 60 + idx * 70,
        duration: 360,
        useNativeDriver: true,
      }).start();
    });
  }, []);

  const toggleCategory = (category: QuestionCategory) => {
    const isActive = settings.categories.includes(category);
    const next = isActive
      ? settings.categories.filter(c => c !== category)
      : [...settings.categories, category];
    if (next.length === 0) return;
    soundManager.playSound('tap');
    onUpdateSettings({ ...settings, categories: next });
  };

  const toggleAutoEscalate = (value: boolean) => {
    soundManager.playSound('tap');
    onUpdateSettings({ ...settings, autoEscalate: value });
  };

  return (
    <SwipeableScreen onBack={onBack} canGoBack={true}>
      <Animated.View style={[styles.container, { opacity: fadeAnim, backgroundColor: theme.colors.background }]}>
        <View style={styles.topHeader}>
          <AccessibleTouchable
            style={styles.backButton}
            onPress={onBack}
            accessibilityLabel="Volver"
            accessibilityHint="Regresar a la selección de modo"
            accessibilityRole="button"
          >
            <Text style={styles.backButtonText}>← Volver</Text>
          </AccessibleTouchable>
          <Text style={styles.topHint}>Paso 2 de 2</Text>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.innerContent}>
            <Text style={[styles.title, { color: theme.colors.primary }]}>Elige la Intensidad</Text>
            <Text style={styles.subtitle}>Desde conocerse profundamente hasta retos sin filtros</Text>

            <View style={[styles.levelsGrid, isTwoCol && styles.levelsGridTwoCol]}>
              {LEVEL_CARDS.map((card, idx) => (
                <Animated.View
                  key={card.id}
                  style={[
                    styles.levelCardWrap,
                    isTwoCol && styles.levelCardWrapTwoCol,
                    { opacity: cardAnims[idx] },
                  ]}
                >
                  <TouchableOpacity
                    style={[styles.button, !isTwoCol && styles.buttonStacked]}
                    onPress={() => {
                      soundManager.playSound('tap');
                      onSelectLevel(card.id);
                    }}
                    activeOpacity={0.88}
                    accessibilityRole="button"
                    accessibilityLabel={`Nivel ${card.title}`}
                    accessibilityHint={card.hint}
                  >
                    <LinearGradient
                      colors={card.gradient}
                      style={[styles.gradient, !isTwoCol && styles.gradientStacked]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                    >
                      <Text style={[styles.buttonEmoji, !isTwoCol && styles.buttonEmojiStacked]}>
                        {card.emoji}
                      </Text>
                      <View style={!isTwoCol ? styles.stackedTextWrap : styles.centeredTextWrap}>
                        <Text style={styles.buttonText}>{card.title}</Text>
                        <Text style={styles.buttonSubtext}>{card.subtitle}</Text>
                        <Text style={styles.buttonDetail}>{card.detail}</Text>
                      </View>
                    </LinearGradient>
                  </TouchableOpacity>
                </Animated.View>
              ))}
            </View>

            {/* Pre-game Quick Options: Category Filters + Progressive Escalation */}
            <View style={[styles.optionsCard, { backgroundColor: theme.colors.cardBackground, borderColor: theme.colors.borderColor }]}>
              <Text style={styles.optionsTitle}>Filtros de la partida</Text>
              <View style={styles.categoryGrid}>
                {QUICK_CATEGORIES.map((cat) => {
                  const active = settings.categories.includes(cat.id);
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      style={[
                        styles.categoryTile,
                        active && {
                          borderColor: theme.colors.primary,
                          backgroundColor: 'rgba(255,255,255,0.1)',
                        },
                      ]}
                      onPress={() => toggleCategory(cat.id)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                    >
                      <Text style={styles.categoryTileEmoji}>{cat.emoji}</Text>
                      <Text style={[styles.categoryTileText, active && styles.categoryTileTextActive]}>
                        {cat.label}
                      </Text>
                      <Text style={[styles.categoryCheck, active && { color: theme.colors.primary }]}>
                        {active ? '✓' : '○'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.escalateRow}>
                <View style={styles.escalateTextWrap}>
                  <Text style={styles.escalateLabel}>📈 Escalada automática</Text>
                  <Text style={styles.escalateSub}>
                    Sube la intensidad cada {settings.escalateEveryRounds || 4} rondas completadas (Enamorarse → Suave → Picante → Extremo)
                  </Text>
                </View>
                <Switch
                  value={Boolean(settings.autoEscalate)}
                  onValueChange={toggleAutoEscalate}
                  trackColor={{ false: '#333', true: theme.colors.primary }}
                  thumbColor="#fff"
                />
              </View>
            </View>

            <Text style={styles.note}>Puedes subir o bajar de nivel en cualquier momento del juego</Text>
          </View>
        </ScrollView>
      </Animated.View>
    </SwipeableScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050205',
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 42,
    paddingHorizontal: 20,
    paddingBottom: 6,
    zIndex: 10,
  },
  backButton: {
    paddingVertical: 10,
    paddingHorizontal: 8,
    minHeight: 44,
    justifyContent: 'center',
  },
  backButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
  },
  topHint: {
    color: 'rgba(255,255,255,0.58)',
    fontSize: 13,
    fontWeight: '700',
  },
  scrollView: {
    flex: 1,
    width: '100%',
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 32,
  },
  innerContent: {
    width: '100%',
    maxWidth: 780,
    alignItems: 'center',
  },
  title: {
    fontSize: 30,
    fontWeight: '900',
    color: '#E50914',
    marginBottom: 6,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 22,
    textAlign: 'center',
  },
  levelsGrid: {
    width: '100%',
    gap: 12,
  },
  levelsGridTwoCol: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  levelCardWrap: {
    width: '100%',
  },
  levelCardWrapTwoCol: {
    width: '48.8%',
  },
  button: {
    width: '100%',
    minHeight: 152,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.38,
    shadowRadius: 10,
    elevation: 8,
  },
  buttonStacked: {
    minHeight: 96,
  },
  gradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  gradientStacked: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    paddingHorizontal: 18,
    paddingVertical: 14,
    gap: 14,
  },
  centeredTextWrap: {
    alignItems: 'center',
  },
  stackedTextWrap: {
    alignItems: 'flex-start',
    flex: 1,
  },
  buttonEmoji: {
    fontSize: 32,
    marginBottom: 6,
  },
  buttonEmojiStacked: {
    fontSize: 28,
    marginBottom: 0,
    minWidth: 56,
    textAlign: 'center',
  },
  buttonText: {
    fontSize: 20,
    fontWeight: '900',
    color: '#fff',
    marginBottom: 2,
  },
  buttonSubtext: {
    fontSize: 13,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.94)',
    marginBottom: 3,
  },
  buttonDetail: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.78)',
    textAlign: 'center',
  },
  optionsCard: {
    width: '100%',
    marginTop: 20,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
  },
  optionsTitle: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 12,
    letterSpacing: 0.4,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  categoryTile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 13,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.12)',
    minHeight: 44,
  },
  categoryTileEmoji: {
    fontSize: 15,
  },
  categoryTileText: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 13,
    fontWeight: '700',
  },
  categoryTileTextActive: {
    color: '#fff',
  },
  categoryCheck: {
    color: 'rgba(255,255,255,0.35)',
    fontSize: 13,
    fontWeight: '900',
  },
  escalateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
    gap: 12,
  },
  escalateTextWrap: {
    flex: 1,
  },
  escalateLabel: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  escalateSub: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 12,
    marginTop: 2,
    lineHeight: 17,
  },
  note: {
    marginTop: 18,
    color: 'rgba(255, 255, 255, 0.58)',
    fontSize: 13,
    textAlign: 'center',
  },
});
