import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Theme, ThemeName, THEMES, isThemeUnlocked } from '../utils/themes';
import { UserProgress } from '../types';
import { soundManager } from '../utils/sounds';
import { useTheme } from '../context/ThemeContext';

interface Props {
  currentTheme: ThemeName;
  userProgress: UserProgress;
  onSelectTheme: (theme: ThemeName) => void;
  onBack: () => void;
}

export default function ThemesScreen({
  currentTheme,
  userProgress,
  onSelectTheme,
  onBack,
}: Props) {
  const { width } = useWindowDimensions();
  const { theme: activeTheme } = useTheme();
  const isSingleColumn = width < 400;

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
  const unlockedCount = themesList.filter(t => isThemeUnlocked(t, userProgress)).length;

  return (
    <View style={[styles.container, { backgroundColor: activeTheme.colors.background }]}>
      <LinearGradient
        colors={activeTheme.colors.gradients.primary}
        style={styles.header}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <TouchableOpacity
          onPress={onBack}
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel="Volver"
        >
          <Text style={styles.backText}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>🎨 Temas Visuales</Text>
        <View style={styles.headerBadge}>
          <Text style={styles.headerBadgeText}>
            {unlockedCount}/{themesList.length}
          </Text>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.innerContent}>
          <Text style={styles.introText}>
            Personaliza los colores de toda la app. Desbloquea nuevos temas subiendo de nivel, jugando rondas y consiguiendo logros.
          </Text>

          <View style={[styles.themesGrid, isSingleColumn && styles.themesGridSingle]}>
            {themesList.map((theme: Theme) => {
              const unlocked = isThemeUnlocked(theme, userProgress);
              const isSelected = currentTheme === theme.id;

              return (
                <TouchableOpacity
                  key={theme.id}
                  style={[
                    styles.themeCard,
                    isSingleColumn && styles.themeCardFull,
                    {
                      backgroundColor: theme.colors.cardBackground,
                      borderColor: isSelected ? theme.colors.primary : 'rgba(255,255,255,0.12)',
                    },
                    !unlocked && styles.lockedCard,
                  ]}
                  onPress={() => handleSelectTheme(theme.id)}
                  activeOpacity={unlocked ? 0.85 : 1}
                  accessibilityRole="button"
                  accessibilityLabel={`Tema ${theme.name}${isSelected ? ', activo' : ''}${!unlocked ? ', bloqueado' : ''}`}
                >
                  <LinearGradient
                    colors={theme.colors.gradients.primary}
                    style={styles.themePreview}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Text style={styles.themeEmoji}>{theme.emoji}</Text>
                    {isSelected && (
                      <View style={styles.selectedBadge}>
                        <Text style={styles.selectedText}>✓ Activo</Text>
                      </View>
                    )}
                    {!unlocked && (
                      <View style={styles.lockOverlayBadge}>
                        <Text style={styles.lockOverlayText}>🔒</Text>
                      </View>
                    )}
                  </LinearGradient>

                  <View style={styles.themeInfo}>
                    <Text style={styles.themeName}>{theme.name}</Text>
                    <Text style={styles.themeDescription} numberOfLines={2}>
                      {theme.description}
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
                      <View style={styles.lockInfo}>
                        <Text style={styles.lockText}>{theme.unlockRequirement.label}</Text>
                      </View>
                    )}
                  </View>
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
    backgroundColor: '#050205',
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
    minHeight: 44,
    justifyContent: 'center',
  },
  backText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFF',
  },
  headerBadge: {
    backgroundColor: 'rgba(0,0,0,0.28)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  headerBadgeText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '800',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
    alignItems: 'center',
  },
  innerContent: {
    width: '100%',
    maxWidth: 680,
  },
  introText: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 20,
    textAlign: 'center',
  },
  themesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 14,
  },
  themesGridSingle: {
    flexDirection: 'column',
  },
  themeCard: {
    width: '47.5%',
    borderRadius: 20,
    padding: 12,
    borderWidth: 2,
  },
  themeCardFull: {
    width: '100%',
  },
  lockedCard: {
    opacity: 0.62,
  },
  themePreview: {
    width: '100%',
    height: 92,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    position: 'relative',
  },
  themeEmoji: {
    fontSize: 40,
  },
  selectedBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#10B981',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  selectedText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#03120D',
  },
  lockOverlayBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.65)',
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lockOverlayText: {
    fontSize: 14,
  },
  themeInfo: {
    alignItems: 'center',
  },
  themeName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFF',
    marginBottom: 4,
    textAlign: 'center',
  },
  themeDescription: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.68)',
    textAlign: 'center',
    lineHeight: 16,
    marginBottom: 10,
    minHeight: 32,
  },
  colorPalette: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  colorDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.7)',
  },
  lockInfo: {
    backgroundColor: 'rgba(0,0,0,0.4)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  lockText: {
    fontSize: 11,
    color: '#FBBF24',
    fontWeight: '700',
    textAlign: 'center',
  },
});
