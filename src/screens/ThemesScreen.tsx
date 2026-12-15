import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { Theme, ThemeName, THEMES, isThemeUnlocked } from '../utils/themes';
import { UserProgress } from '../types';
import { soundManager } from '../utils/sounds';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import {
  OpticAmbientGlow,
  OpticHeader,
  OpticMeshCard,
  SilkMeshBanner,
} from '../components/ui/OpticSurface';
import { ModernIcon, ModernIconName } from '../components/ui/ModernIcon';

interface Props {
  currentTheme: ThemeName;
  userProgress: UserProgress;
  onSelectTheme: (theme: ThemeName) => void;
  onBack: () => void;
}

function getThemeIcon(themeId: ThemeName): ModernIconName {
  switch (themeId) {
    case 'neon':
      return 'zap';
    case 'sunset':
      return 'flame';
    case 'pastel':
      return 'sparkles';
    case 'ocean':
      return 'globe';
    case 'dark':
      return 'crown';
    case 'default':
    default:
      return 'palette';
  }
}

export default function ThemesScreen({
  currentTheme,
  userProgress,
  onSelectTheme,
  onBack,
}: Props) {
  const { width } = useWindowDimensions();
  const { theme: activeTheme } = useTheme();
  const { lang, tr } = useLanguage();

  const isThreeColumn = width >= 840;
  const isSingleColumn = width < 460;

  const handleSelectTheme = (themeName: ThemeName) => {
    const theme = THEMES[themeName];
    const unlocked = isThemeUnlocked(theme, userProgress);

    if (!unlocked) {
      soundManager.playSound('skip');
      return;
    }

    soundManager.playSound('tap');
    onSelectTheme(themeName);
  };

  const themesList = Object.values(THEMES);
  const unlockedCount = themesList.filter((t) => isThemeUnlocked(t, userProgress)).length;

  return (
    <View style={styles.container}>
      <OpticAmbientGlow color={activeTheme.colors.primary} intensity={0.22} />
      <OpticHeader
        title={tr('Temas OLED', 'OLED Themes')}
        backLabel={tr('Volver', 'Back')}
        onBack={onBack}
        rightSlot={
          <Text style={[styles.headerCount, { color: activeTheme.colors.primary }]}>
            {unlockedCount}/{themesList.length}
          </Text>
        }
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.innerContent}>
          <Text style={styles.introText}>
            {tr(
              'Todos los temas mantienen negro puro #000000 para pantallas OLED. Desbloquea acentos jugando rondas y logros.',
              'All themes preserve true-black #000000 for OLED displays. Unlock luminous accents by playing rounds and earning achievements.'
            )}
          </Text>

          <View style={[styles.themesGrid, isSingleColumn && styles.themesGridSingle]}>
            {themesList.map((theme: Theme) => {
              const unlocked = isThemeUnlocked(theme, userProgress);
              const isSelected = currentTheme === theme.id;
              const name = lang === 'en' && theme.nameEn ? theme.nameEn : theme.name;
              const description =
                lang === 'en' && theme.descriptionEn ? theme.descriptionEn : theme.description;
              const unlockLabel =
                lang === 'en' && theme.unlockRequirement.labelEn
                  ? theme.unlockRequirement.labelEn
                  : theme.unlockRequirement.label;

              return (
                <TouchableOpacity
                  key={theme.id}
                  style={[
                    styles.themeCardTouch,
                    isThreeColumn && styles.themeCardThird,
                    isSingleColumn && styles.themeCardFull,
                    !unlocked && styles.lockedCard,
                  ]}
                  onPress={() => handleSelectTheme(theme.id)}
                  activeOpacity={unlocked ? 0.86 : 1}
                  accessibilityRole="button"
                  accessibilityLabel={`${name}${isSelected ? tr(', activo', ', active') : ''}${!unlocked ? tr(', bloqueado', ', locked') : ''}`}
                >
                  <OpticMeshCard
                    tone="obsidian"
                    accentGlow={isSelected ? theme.colors.primary : undefined}
                    secondaryGlow={theme.colors.playerColors[1]}
                    luminous={isSelected}
                    borderColor={isSelected ? theme.colors.primary : 'rgba(255,255,255,0.1)'}
                    contentStyle={styles.themeCardInner}
                  >
                    <SilkMeshBanner
                      colors={theme.colors.gradients.primary}
                      bloomColors={theme.colors.playerColors}
                      style={styles.themePreview}
                    >
                      <View style={styles.previewTopRow}>
                        <ModernIcon
                          name={getThemeIcon(theme.id)}
                          size={22}
                          color="rgba(255,255,255,0.94)"
                          strokeWidth={1.7}
                        />
                        {isSelected ? (
                          <View style={styles.selectedIndicator}>
                            <ModernIcon name="check" size={14} color="#34D399" strokeWidth={2.5} />
                            <Text style={styles.selectedText}>{tr('Activo', 'Active')}</Text>
                          </View>
                        ) : !unlocked ? (
                          <ModernIcon
                            name="lock"
                            size={16}
                            color="rgba(255,255,255,0.8)"
                            strokeWidth={1.9}
                          />
                        ) : null}
                      </View>

                      <View style={styles.previewBottomRow}>
                        <Text style={styles.previewTitle} numberOfLines={1}>
                          {name}
                        </Text>
                      </View>
                    </SilkMeshBanner>

                    <View style={styles.themeInfo}>
                      <Text style={styles.themeDescription} numberOfLines={2}>
                        {description}
                      </Text>

                      {unlocked ? (
                        <View style={styles.colorPalette}>
                          {theme.colors.playerColors.slice(0, 5).map((color, index) => (
                            <View
                              key={index}
                              style={[styles.colorDot, { backgroundColor: color }]}
                            />
                          ))}
                        </View>
                      ) : (
                        <View style={styles.lockRow}>
                          <ModernIcon name="lock" size={13} color="#FBBF24" strokeWidth={2} />
                          <Text style={styles.lockText}>{unlockLabel}</Text>
                        </View>
                      )}
                    </View>
                  </OpticMeshCard>
                </TouchableOpacity>
              );
            })}
          </View>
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 48,
    alignItems: 'center',
  },
  innerContent: {
    width: '100%',
    maxWidth: 1020,
  },
  introText: {
    color: '#A1A1AA',
    fontSize: 13.5,
    lineHeight: 20,
    marginBottom: 22,
    textAlign: 'center',
    maxWidth: 620,
    alignSelf: 'center',
  },
  themesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  themesGridSingle: {
    flexDirection: 'column',
  },
  themeCardTouch: {
    width: '48.4%',
  },
  themeCardThird: {
    width: '31.9%',
  },
  themeCardFull: {
    width: '100%',
  },
  themeCardInner: {
    padding: 12,
  },
  lockedCard: {
    opacity: 0.64,
  },
  themePreview: {
    width: '100%',
    height: 112,
    borderRadius: 14,
    padding: 14,
    justifyContent: 'space-between',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  previewTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectedIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.45)',
  },
  selectedText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#34D399',
    letterSpacing: 0.3,
  },
  previewBottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  previewTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  themeInfo: {
    paddingHorizontal: 4,
    paddingBottom: 4,
  },
  themeDescription: {
    fontSize: 12.5,
    color: '#A1A1AA',
    lineHeight: 17,
    marginBottom: 12,
    minHeight: 34,
  },
  colorPalette: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  colorDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  lockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  lockText: {
    fontSize: 11.5,
    color: '#FBBF24',
    fontWeight: '700',
    flex: 1,
  },
});
