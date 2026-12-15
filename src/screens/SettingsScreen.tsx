import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch, ScrollView, Modal } from 'react-native';
import { Settings, QuestionCategory } from '../types';
import { useTheme } from '../context/ThemeContext';
import { PWAInstallButton } from '../components/PWAInstallButton';

interface Props {
  settings: Settings;
  onUpdateSettings: (settings: Settings) => void;
  onBack: () => void;
  onResetStats: () => void;
  onOpenCustomQuestions?: () => void;
  onOpenThemes?: () => void;
  onOpenTutorial?: () => void;
}

export default function SettingsScreen({
  settings,
  onUpdateSettings,
  onBack,
  onResetStats,
  onOpenCustomQuestions,
  onOpenThemes,
  onOpenTutorial,
}: Props) {
  const { theme } = useTheme();
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetConfirmed, setResetConfirmed] = useState(false);

  const toggleSetting = (key: keyof Settings) => {
    onUpdateSettings({
      ...settings,
      [key]: !settings[key],
    });
  };

  const handleConfirmResetStats = () => {
    onResetStats();
    setShowResetModal(false);
    setResetConfirmed(true);
    setTimeout(() => setResetConfirmed(false), 3000);
  };

  const toggleCategory = (category: QuestionCategory) => {
    const categories = settings.categories.includes(category)
      ? settings.categories.filter(c => c !== category)
      : [...settings.categories, category];

    // Ensure at least one category is selected
    if (categories.length === 0) return;

    onUpdateSettings({
      ...settings,
      categories,
    });
  };

  const updateSkipLimit = (delta: number) => {
    const newLimit = Math.max(0, Math.min(10, settings.skipLimit + delta));
    onUpdateSettings({
      ...settings,
      skipLimit: newLimit,
    });
  };

  const updateTimerDuration = (delta: number) => {
    const newDuration = Math.max(15, Math.min(300, settings.timerDuration + delta));
    onUpdateSettings({
      ...settings,
      timerDuration: newDuration,
    });
  };

  const updateEscalateRounds = (delta: number) => {
    const current = settings.escalateEveryRounds || 4;
    const next = Math.max(2, Math.min(12, current + delta));
    onUpdateSettings({
      ...settings,
      escalateEveryRounds: next,
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Text style={styles.backButtonText}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Ajustes</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.innerContent}>
        {resetConfirmed && (
          <View style={styles.toastBanner}>
            <Text style={styles.toastBannerText}>✓ Estadísticas de sesión restablecidas</Text>
          </View>
        )}
        {/* Audio Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Audio</Text>

          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Efectos de Sonido</Text>
            <Switch
              value={settings.soundEnabled}
              onValueChange={() => toggleSetting('soundEnabled')}
              trackColor={{ false: '#333', true: '#E50914' }}
              thumbColor="#fff"
            />
          </View>

          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Música de Fondo</Text>
            <Switch
              value={settings.musicEnabled}
              onValueChange={() => toggleSetting('musicEnabled')}
              trackColor={{ false: '#333', true: '#E50914' }}
              thumbColor="#fff"
            />
          </View>

          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Vibración Háptica</Text>
            <Switch
              value={settings.hapticEnabled}
              onValueChange={() => toggleSetting('hapticEnabled')}
              trackColor={{ false: '#333', true: '#E50914' }}
              thumbColor="#fff"
            />
          </View>
        </View>

        {/* Game Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Jugabilidad</Text>

          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Evitar Repetición</Text>
            <Switch
              value={settings.avoidRepetition}
              onValueChange={() => toggleSetting('avoidRepetition')}
              trackColor={{ false: '#333', true: '#E50914' }}
              thumbColor="#fff"
            />
          </View>

          <View style={styles.settingRow}>
            <View>
              <Text style={styles.settingLabel}>Límite de Saltos</Text>
              <Text style={styles.settingSubtext}>Por jugador</Text>
            </View>
            <View style={styles.counter}>
              <TouchableOpacity
                style={styles.counterButton}
                onPress={() => updateSkipLimit(-1)}
              >
                <Text style={styles.counterButtonText}>-</Text>
              </TouchableOpacity>
              <Text style={styles.counterValue}>{settings.skipLimit}</Text>
              <TouchableOpacity
                style={styles.counterButton}
                onPress={() => updateSkipLimit(1)}
              >
                <Text style={styles.counterButtonText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.settingRow}>
            <View>
              <Text style={styles.settingLabel}>Temporizador</Text>
              <Text style={styles.settingSubtext}>Segundos</Text>
            </View>
            <View style={styles.counter}>
              <TouchableOpacity
                style={styles.counterButton}
                onPress={() => updateTimerDuration(-15)}
              >
                <Text style={styles.counterButtonText}>-</Text>
              </TouchableOpacity>
              <Text style={styles.counterValue}>{settings.timerDuration}</Text>
              <TouchableOpacity
                style={styles.counterButton}
                onPress={() => updateTimerDuration(15)}
              >
                <Text style={styles.counterButtonText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.settingRow}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.settingLabel}>Escalada Automática</Text>
              <Text style={styles.settingSubtext}>Sube la intensidad progresivamente</Text>
            </View>
            <Switch
              value={Boolean(settings.autoEscalate)}
              onValueChange={() => toggleSetting('autoEscalate')}
              trackColor={{ false: '#333', true: theme.colors.primary }}
              thumbColor="#fff"
            />
          </View>

          {settings.autoEscalate && (
            <View style={styles.settingRow}>
              <View>
                <Text style={styles.settingLabel}>Subir Nivel Cada</Text>
                <Text style={styles.settingSubtext}>Rondas completadas</Text>
              </View>
              <View style={styles.counter}>
                <TouchableOpacity
                  style={[styles.counterButton, { backgroundColor: theme.colors.primary }]}
                  onPress={() => updateEscalateRounds(-1)}
                >
                  <Text style={styles.counterButtonText}>-</Text>
                </TouchableOpacity>
                <Text style={styles.counterValue}>{settings.escalateEveryRounds || 4}</Text>
                <TouchableOpacity
                  style={[styles.counterButton, { backgroundColor: theme.colors.primary }]}
                  onPress={() => updateEscalateRounds(1)}
                >
                  <Text style={styles.counterButtonText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {/* Question Categories */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Categorías de Preguntas</Text>
          <Text style={styles.sectionSubtext}>Selecciona qué categorías incluir en el juego</Text>

          {([
            { id: 'classic' as QuestionCategory, name: 'Clásico', desc: 'Verdades y retos tradicionales' },
            { id: 'romantic' as QuestionCategory, name: 'Romántico', desc: 'Momentos íntimos y sensuales' },
            { id: 'party' as QuestionCategory, name: 'Fiesta', desc: 'Dinámicas grupales divertidas' },
            { id: 'nsfw' as QuestionCategory, name: 'Picante (+18)', desc: 'Solo adultos y retos atrevidos' },
          ]).map(category => (
            <TouchableOpacity
              key={category.id}
              style={[
                styles.categoryButton,
                settings.categories.includes(category.id) && styles.categoryButtonActive,
              ]}
              onPress={() => toggleCategory(category.id)}
            >
              <View style={styles.categoryContent}>
                <Text
                  style={[
                    styles.categoryButtonText,
                    settings.categories.includes(category.id) && styles.categoryButtonTextActive,
                  ]}
                >
                  {category.name}
                </Text>
                <Text
                  style={[
                    styles.categoryDescription,
                    settings.categories.includes(category.id) && styles.categoryDescriptionActive,
                  ]}
                >
                  {category.desc}
                </Text>
              </View>
              {settings.categories.includes(category.id) && (
                <Text style={styles.checkmark}>✓</Text>
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* Other */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Otros</Text>

          {onOpenTutorial && (
            <TouchableOpacity
              style={styles.actionButton}
              onPress={onOpenTutorial}
              accessibilityRole="button"
              accessibilityLabel="Ver Tutorial de Nuevo"
            >
              <Text style={styles.actionButtonText}>Ver Tutorial de Nuevo</Text>
            </TouchableOpacity>
          )}

          {onOpenThemes && (
            <TouchableOpacity
              style={[styles.actionButton, styles.customQuestionsButton, { borderColor: theme.colors.primary }]}
              onPress={onOpenThemes}
              accessibilityRole="button"
              accessibilityLabel="Temas Visuales"
            >
              <View style={styles.actionButtonContent}>
                <Text style={styles.actionButtonEmoji}>🎨</Text>
                <View>
                  <Text style={styles.actionButtonText}>Temas Visuales</Text>
                  <Text style={styles.actionButtonSubtext}>Tema activo: {theme.name}</Text>
                </View>
              </View>
            </TouchableOpacity>
          )}

          {onOpenCustomQuestions && (
            <TouchableOpacity
              style={[styles.actionButton, styles.customQuestionsButton, { borderColor: theme.colors.primary }]}
              onPress={onOpenCustomQuestions}
              accessibilityRole="button"
              accessibilityLabel="Mazos, Favoritos y Ocultos"
            >
              <View style={styles.actionButtonContent}>
                <Text style={styles.actionButtonEmoji}>✏️</Text>
                <View>
                  <Text style={styles.actionButtonText}>Mazos, Favoritos y Ocultos</Text>
                  <Text style={styles.actionButtonSubtext}>Crea, importa/exporta y gestiona retos</Text>
                </View>
              </View>
            </TouchableOpacity>
          )}

          <PWAInstallButton />

          <TouchableOpacity
            style={[styles.actionButton, styles.dangerButton]}
            onPress={() => setShowResetModal(true)}
            accessibilityRole="button"
            accessibilityLabel="Restablecer Estadísticas"
          >
            <Text style={[styles.actionButtonText, styles.dangerButtonText]}>
              Restablecer Estadísticas
            </Text>
          </TouchableOpacity>
        </View>
        </View>
      </ScrollView>

      {/* Cross-platform Reset Confirmation Modal */}
      <Modal
        visible={showResetModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowResetModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Restablecer Estadísticas</Text>
            <Text style={styles.modalMessage}>
              ¿Estás seguro de que deseas borrar las estadísticas de sesión? Tus logros, XP y preguntas personalizadas se mantendrán.
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowResetModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleConfirmResetStats}
              >
                <Text style={styles.modalConfirmText}>Restablecer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  backButton: {
    padding: 10,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 18,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    alignItems: 'center',
  },
  innerContent: {
    width: '100%',
    maxWidth: 680,
  },
  toastBanner: {
    backgroundColor: 'rgba(6, 255, 165, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(6, 255, 165, 0.45)',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 18,
  },
  toastBannerText: {
    color: '#06FFA5',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
  },
  sectionSubtext: {
    fontSize: 14,
    color: '#BBB',
    marginBottom: 15,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#111',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
  },
  settingLabel: {
    fontSize: 16,
    color: '#fff',
  },
  settingSubtext: {
    fontSize: 12,
    color: '#BBB',
    marginTop: 2,
  },
  counter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  counterButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E50914',
    justifyContent: 'center',
    alignItems: 'center',
  },
  counterButtonText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  counterValue: {
    fontSize: 18,
    color: '#fff',
    fontWeight: 'bold',
    minWidth: 40,
    textAlign: 'center',
  },
  categoryButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#111',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  categoryButtonActive: {
    borderColor: '#E50914',
    backgroundColor: 'rgba(229, 9, 20, 0.15)',
  },
  categoryContent: {
    flex: 1,
  },
  categoryButtonText: {
    fontSize: 16,
    color: '#BBB',
  },
  categoryButtonTextActive: {
    color: '#fff',
    fontWeight: 'bold',
  },
  categoryDescription: {
    fontSize: 12,
    color: '#888',
    marginTop: 4,
  },
  categoryDescriptionActive: {
    color: '#BBB',
  },
  checkmark: {
    color: '#E50914',
    fontSize: 20,
    fontWeight: 'bold',
  },
  actionButton: {
    backgroundColor: '#111',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  customQuestionsButton: {
    backgroundColor: 'rgba(229, 9, 20, 0.08)',
    borderWidth: 1.5,
    borderColor: '#E50914',
  },
  actionButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },
  actionButtonEmoji: {
    fontSize: 32,
  },
  actionButtonSubtext: {
    fontSize: 12,
    color: '#BBB',
    marginTop: 3,
  },
  dangerButton: {
    backgroundColor: 'rgba(229, 9, 20, 0.1)',
    borderWidth: 1,
    borderColor: '#E50914',
  },
  dangerButtonText: {
    color: '#E50914',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.82)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#12121A',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  modalTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 10,
  },
  modalMessage: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 22,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  modalCancelBtn: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    minHeight: 44,
    justifyContent: 'center',
  },
  modalCancelText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  modalConfirmBtn: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: '#E50914',
    minHeight: 44,
    justifyContent: 'center',
  },
  modalConfirmText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
});
