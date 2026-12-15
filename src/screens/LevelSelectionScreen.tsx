import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Switch,
  useWindowDimensions,
} from 'react-native';
import { IntensityLevel, QuestionCategory, Settings } from '../types';
import { SwipeableScreen } from '../components/SwipeGesture';
import { WarpDesignCard, buildIntensityWarpCards } from '../components/ui/WarpCarousel';
import {
  OpticAmbientGlow,
  OpticHeader,
  OpticMeshCard,
  OPTIC_TONES,
} from '../components/ui/OpticSurface';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { soundManager } from '../utils/sounds';
import { ModernIcon } from '../components/ui/ModernIcon';

interface Props {
  settings: Settings;
  onUpdateSettings: (settings: Settings) => void;
  onSelectLevel: (level: IntensityLevel) => void;
  onBack: () => void;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
}

const LEVEL_ORDER: IntensityLevel[] = ['love', 'mild', 'spicy', 'extreme'];

export default function LevelSelectionScreen({
  settings,
  onUpdateSettings,
  onSelectLevel,
  onBack,
  soundEnabled = true,
  onToggleSound,
}: Props) {
  const { width } = useWindowDimensions();
  const { theme } = useTheme();
  const { lang, toggleLang, tr } = useLanguage();
  const isFourCol = width >= 780;

  const [focusedLevel, setFocusedLevel] = useState<IntensityLevel>(settings.lastLevel || 'love');
  const intensityCards = useMemo(() => buildIntensityWarpCards(lang), [lang]);
  const activeTone = OPTIC_TONES[focusedLevel] || OPTIC_TONES.love;

  const levelLabels: Record<IntensityLevel, string> = {
    love: tr('Enamorarse', 'Fall in Love'),
    mild: tr('Suave', 'Mild'),
    spicy: tr('Picante', 'Spicy'),
    extreme: tr('Extremo', 'Extreme'),
  };

  const quickCategories: Array<{ id: QuestionCategory; label: string }> = [
    { id: 'classic', label: tr('Clásico', 'Classic') },
    { id: 'romantic', label: tr('Romántico', 'Romantic') },
    { id: 'party', label: tr('Fiesta', 'Party') },
    { id: 'nsfw', label: tr('Picante +18', 'Spicy +18') },
  ];

  const toggleCategory = (category: QuestionCategory) => {
    const isActive = settings.categories.includes(category);
    const next = isActive
      ? settings.categories.filter((c) => c !== category)
      : [...settings.categories, category];
    if (next.length === 0) return;
    soundManager.playSound('tap');
    onUpdateSettings({ ...settings, categories: next });
  };

  const toggleAutoEscalate = (value: boolean) => {
    soundManager.playSound('tap');
    onUpdateSettings({ ...settings, autoEscalate: value });
  };

  const handleLaunchLevel = (lvl: IntensityLevel) => {
    soundManager.playSound('tap');
    onSelectLevel(lvl);
  };

  return (
    <SwipeableScreen onBack={onBack} canGoBack={true}>
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <OpticAmbientGlow color={activeTone.glow} intensity={0.22} />

        <OpticHeader
          title={tr('Intensidad', 'Intensity')}
          backLabel={tr('Volver', 'Back')}
          onBack={onBack}
          rightSlot={
            <>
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
            </>
          }
        />

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.innerContent}>
            <Text style={styles.stepEyebrow}>{tr('PASO 2 DE 2', 'STEP 2 OF 2')}</Text>
            <Text style={styles.title}>{tr('Elige la Intensidad', 'Choose Intensity')}</Text>
            <Text style={styles.subtitle}>
              {tr(
                'Toca cualquier nivel para iniciar la partida al instante',
                'Tap any intensity deck to start playing right away'
              )}
            </Text>

            {/* All 4 Luminous Intensity Cards Visible Simultaneously (Zero Carousel / Zero Transition) */}
            <View style={styles.cardsGrid}>
              {intensityCards.map((card, idx) => {
                const lvl = (card.id as IntensityLevel) || LEVEL_ORDER[idx] || 'love';
                return (
                  <View key={lvl} style={isFourCol ? styles.cardSlotFour : styles.cardSlotTwo}>
                    <WarpDesignCard
                      card={card}
                      showCenterMetric={true}
                      selected={settings.lastLevel === lvl}
                      selectedLabel={tr('Último', 'Last')}
                      onHoverIn={() => setFocusedLevel(lvl)}
                      onPress={() => handleLaunchLevel(lvl)}
                      accessibilityLabel={tr(`Nivel ${levelLabels[lvl]}`, `${levelLabels[lvl]} Level`)}
                    />
                  </View>
                );
              })}
            </View>

            {/* Matching Luminous Obsidian Filters */}
            <OpticMeshCard tone="obsidian" style={styles.optionsCardWrap} contentStyle={styles.optionsCardInner}>
              <Text style={styles.optionsTitle}>{tr('FILTROS DE LA PARTIDA', 'GAME FILTERS')}</Text>
              <View style={styles.categoryGrid}>
                {quickCategories.map((cat) => {
                  const active = settings.categories.includes(cat.id);
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      style={[
                        styles.categoryTile,
                        active && {
                          borderColor: activeTone.border,
                          backgroundColor: 'rgba(255, 255, 255, 0.07)',
                        },
                      ]}
                      onPress={() => toggleCategory(cat.id)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                    >
                      <Text style={[styles.categoryTileText, active && styles.categoryTileTextActive]}>
                        {cat.label}
                      </Text>
                      <Text style={[styles.categoryCheck, active && { color: activeTone.accent }]}>
                        {active ? '✓' : '○'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.escalateRow}>
                <View style={styles.escalateTextWrap}>
                  <Text style={styles.escalateLabel}>
                    {tr('Escalada automática', 'Auto-escalate')}
                  </Text>
                  <Text style={styles.escalateSub}>
                    {tr(
                      `Sube la intensidad cada ${settings.escalateEveryRounds || 4} rondas completadas`,
                      `Increases intensity every ${settings.escalateEveryRounds || 4} completed rounds`
                    )}
                  </Text>
                </View>
                <Switch
                  value={Boolean(settings.autoEscalate)}
                  onValueChange={toggleAutoEscalate}
                  trackColor={{ false: '#27272A', true: activeTone.glow }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </OpticMeshCard>

            <Text style={styles.note}>
              {tr(
                'Puedes subir o bajar de nivel en cualquier momento del juego.',
                'You can dial intensity up or down anytime during the game.'
              )}
            </Text>
          </View>
        </ScrollView>
      </View>
    </SwipeableScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  ghostLangBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 44,
    paddingHorizontal: 8,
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
  scrollView: {
    flex: 1,
    width: '100%',
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 44,
  },
  innerContent: {
    width: '100%',
    maxWidth: 1040,
    alignItems: 'center',
  },
  stepEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    color: '#71717A',
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
    textAlign: 'center',
    letterSpacing: -0.9,
  },
  subtitle: {
    fontSize: 13.5,
    color: '#A1A1AA',
    marginBottom: 22,
    textAlign: 'center',
  },
  cardsGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 14,
  },
  cardSlotFour: {
    width: '23.4%',
    minWidth: 180,
    maxWidth: 242,
  },
  cardSlotTwo: {
    width: '47.5%',
    maxWidth: 220,
  },
  optionsCardWrap: {
    width: '100%',
    maxWidth: 820,
    marginTop: 26,
  },
  optionsCardInner: {
    padding: 18,
  },
  optionsTitle: {
    color: '#71717A',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    marginBottom: 12,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  categoryTile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    minHeight: 42,
  },
  categoryTileText: {
    color: '#A1A1AA',
    fontSize: 13,
    fontWeight: '600',
  },
  categoryTileTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  categoryCheck: {
    color: '#52525B',
    fontSize: 13,
    fontWeight: '800',
  },
  escalateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    gap: 12,
  },
  escalateTextWrap: {
    flex: 1,
  },
  escalateLabel: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '700',
  },
  escalateSub: {
    color: '#A1A1AA',
    fontSize: 12,
    marginTop: 2,
    lineHeight: 17,
  },
  note: {
    marginTop: 18,
    color: '#71717A',
    fontSize: 12.5,
    textAlign: 'center',
  },
});
