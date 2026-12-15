import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  ScrollView,
  Modal,
  useWindowDimensions,
} from 'react-native';
import { Settings, QuestionCategory } from '../types';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { OpticAmbientGlow, OpticHeader, OpticMeshCard } from '../components/ui/OpticSurface';
import { ModernIcon } from '../components/ui/ModernIcon';

interface Props {
  settings: Settings;
  onUpdateSettings: (settings: Settings) => void;
  onBack: () => void;
  onResetStats: () => void;
  onResetSeenQuestions?: () => void;
  seenQuestionsCount?: number;
  onOpenCustomQuestions?: () => void;
  onOpenThemes?: () => void;
  onOpenTutorial?: () => void;
}

export default function SettingsScreen({
  settings,
  onUpdateSettings,
  onBack,
  onResetStats,
  onResetSeenQuestions,
  seenQuestionsCount = 0,
  onOpenCustomQuestions,
  onOpenThemes,
  onOpenTutorial,
}: Props) {
  const { width } = useWindowDimensions();
  const { theme } = useTheme();
  const { lang, setLang, tr } = useLanguage();
  const [showResetModal, setShowResetModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const isDesktop = width >= 820;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const toggleSetting = (key: keyof Settings) => {
    onUpdateSettings({
      ...settings,
      [key]: !settings[key],
    });
  };

  const handleConfirmResetStats = () => {
    onResetStats();
    setShowResetModal(false);
    showToast(tr('Estadísticas de sesión restablecidas', 'Session stats reset'));
  };

  const handleResetSeenHistory = () => {
    if (!onResetSeenQuestions) return;
    onResetSeenQuestions();
    showToast(tr('Historial de retos vistos reiniciado', 'Seen cards history cleared'));
  };

  const toggleCategory = (category: QuestionCategory) => {
    const categories = settings.categories.includes(category)
      ? settings.categories.filter((c) => c !== category)
      : [...settings.categories, category];

    if (categories.length === 0) return;

    onUpdateSettings({
      ...settings,
      categories,
    });
  };

  const updateSkipLimit = (delta: number) => {
    const newLimit = Math.max(0, Math.min(10, settings.skipLimit + delta));
    onUpdateSettings({ ...settings, skipLimit: newLimit });
  };

  const updateTimerDuration = (delta: number) => {
    const newDuration = Math.max(15, Math.min(300, settings.timerDuration + delta));
    onUpdateSettings({ ...settings, timerDuration: newDuration });
  };

  const updateEscalateRounds = (delta: number) => {
    const current = settings.escalateEveryRounds || 4;
    const next = Math.max(2, Math.min(12, current + delta));
    onUpdateSettings({ ...settings, escalateEveryRounds: next });
  };

  const activeThemeName = lang === 'en' && theme.nameEn ? theme.nameEn : theme.name;

  const leftColumn = (
    <View style={isDesktop ? styles.column : undefined}>
      {/* Language Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{tr('IDIOMA · LANGUAGE', 'LANGUAGE · IDIOMA')}</Text>
        <View style={styles.languageRow}>
          <TouchableOpacity
            style={styles.languageBtnWrap}
            onPress={() => setLang('es')}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityState={{ selected: lang === 'es' }}
          >
            <OpticMeshCard
              tone="obsidian"
              accentGlow={lang === 'es' ? theme.colors.primary : undefined}
              luminous={lang === 'es'}
              borderColor={lang === 'es' ? theme.colors.primary : 'rgba(255,255,255,0.1)'}
              contentStyle={styles.languageBtnInner}
            >
              <ModernIcon
                name="globe"
                size={16}
                color={lang === 'es' ? theme.colors.primary : '#71717A'}
                strokeWidth={1.9}
              />
              <Text style={[styles.languageBtnText, lang === 'es' && styles.languageBtnTextActive]}>
                ES · Español
              </Text>
            </OpticMeshCard>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.languageBtnWrap}
            onPress={() => setLang('en')}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityState={{ selected: lang === 'en' }}
          >
            <OpticMeshCard
              tone="obsidian"
              accentGlow={lang === 'en' ? theme.colors.primary : undefined}
              luminous={lang === 'en'}
              borderColor={lang === 'en' ? theme.colors.primary : 'rgba(255,255,255,0.1)'}
              contentStyle={styles.languageBtnInner}
            >
              <ModernIcon
                name="globe"
                size={16}
                color={lang === 'en' ? theme.colors.primary : '#71717A'}
                strokeWidth={1.9}
              />
              <Text style={[styles.languageBtnText, lang === 'en' && styles.languageBtnTextActive]}>
                EN · English
              </Text>
            </OpticMeshCard>
          </TouchableOpacity>
        </View>
      </View>

      {/* Audio Settings */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{tr('AUDIO Y HÁPTICA', 'AUDIO & HAPTICS')}</Text>

        <OpticMeshCard tone="obsidian">
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>{tr('Efectos de Sonido', 'Sound Effects')}</Text>
            <Switch
              value={settings.soundEnabled}
              onValueChange={() => toggleSetting('soundEnabled')}
              trackColor={{ false: '#27272A', true: theme.colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.rowDivider} />

          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>{tr('Música de Fondo', 'Background Music')}</Text>
            <Switch
              value={settings.musicEnabled}
              onValueChange={() => toggleSetting('musicEnabled')}
              trackColor={{ false: '#27272A', true: theme.colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.rowDivider} />

          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>{tr('Vibración Háptica', 'Haptic Vibration')}</Text>
            <Switch
              value={settings.hapticEnabled}
              onValueChange={() => toggleSetting('hapticEnabled')}
              trackColor={{ false: '#27272A', true: theme.colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
        </OpticMeshCard>
      </View>

      {/* Gameplay Settings */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{tr('JUGABILIDAD', 'GAMEPLAY')}</Text>

        <OpticMeshCard tone="obsidian">
          <View style={styles.settingRow}>
            <View style={styles.settingTextCol}>
              <Text style={styles.settingLabel}>{tr('Evitar Repetición', 'Avoid Repeats')}</Text>
              <Text style={styles.settingSubtext}>
                {tr(
                  'Recuerda retos vistos incluso al cerrar la app',
                  'Remembers seen cards across sessions'
                )}
              </Text>
            </View>
            <Switch
              value={settings.avoidRepetition}
              onValueChange={() => toggleSetting('avoidRepetition')}
              trackColor={{ false: '#27272A', true: theme.colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          {onResetSeenQuestions && (
            <>
              <View style={styles.rowDivider} />
              <View style={styles.settingRow}>
                <View style={styles.settingTextCol}>
                  <Text style={styles.settingLabel}>
                    {tr('Historial de Retos Vistos', 'Seen Cards History')}
                  </Text>
                  <Text style={styles.settingSubtext}>
                    {tr(
                      `${seenQuestionsCount} cartas registradas para no repetir`,
                      `${seenQuestionsCount} cards tracked to avoid repeats`
                    )}
                  </Text>
                </View>
                <TouchableOpacity
                  style={[
                    styles.inlineActionBtn,
                    seenQuestionsCount === 0 && styles.inlineActionBtnDisabled,
                  ]}
                  onPress={handleResetSeenHistory}
                  disabled={seenQuestionsCount === 0}
                  accessibilityRole="button"
                  accessibilityLabel={tr('Reiniciar historial de retos vistos', 'Reset seen cards history')}
                >
                  <ModernIcon name="rotate-ccw" size={14} color="#E4E4E7" strokeWidth={2} />
                  <Text style={styles.inlineActionBtnText}>{tr('Reiniciar', 'Reset')}</Text>
                </TouchableOpacity>
              </View>
            </>
          )}

          <View style={styles.rowDivider} />

          <View style={styles.settingRow}>
            <View>
              <Text style={styles.settingLabel}>{tr('Límite de Saltos', 'Skip Limit')}</Text>
              <Text style={styles.settingSubtext}>{tr('Por jugador', 'Per player')}</Text>
            </View>
            <View style={styles.counter}>
              <TouchableOpacity
                style={styles.counterButton}
                onPress={() => updateSkipLimit(-1)}
                accessibilityRole="button"
                accessibilityLabel={tr('Disminuir saltos', 'Decrease skips')}
              >
                <ModernIcon name="minus" size={16} color="#FFFFFF" strokeWidth={2.2} />
              </TouchableOpacity>
              <Text style={styles.counterValue}>{settings.skipLimit}</Text>
              <TouchableOpacity
                style={[
                  styles.counterButton,
                  { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
                ]}
                onPress={() => updateSkipLimit(1)}
                accessibilityRole="button"
                accessibilityLabel={tr('Aumentar saltos', 'Increase skips')}
              >
                <ModernIcon name="plus" size={16} color="#FFFFFF" strokeWidth={2.2} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.rowDivider} />

          <View style={styles.settingRow}>
            <View>
              <Text style={styles.settingLabel}>{tr('Temporizador', 'Timer')}</Text>
              <Text style={styles.settingSubtext}>{tr('Segundos', 'Seconds')}</Text>
            </View>
            <View style={styles.counter}>
              <TouchableOpacity
                style={styles.counterButton}
                onPress={() => updateTimerDuration(-15)}
                accessibilityRole="button"
                accessibilityLabel={tr('Disminuir tiempo', 'Decrease timer')}
              >
                <ModernIcon name="minus" size={16} color="#FFFFFF" strokeWidth={2.2} />
              </TouchableOpacity>
              <Text style={styles.counterValue}>{settings.timerDuration}</Text>
              <TouchableOpacity
                style={[
                  styles.counterButton,
                  { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
                ]}
                onPress={() => updateTimerDuration(15)}
                accessibilityRole="button"
                accessibilityLabel={tr('Aumentar tiempo', 'Increase timer')}
              >
                <ModernIcon name="plus" size={16} color="#FFFFFF" strokeWidth={2.2} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.rowDivider} />

          <View style={styles.settingRow}>
            <View style={styles.settingTextCol}>
              <Text style={styles.settingLabel}>{tr('Escalada Automática', 'Auto-Escalate')}</Text>
              <Text style={styles.settingSubtext}>
                {tr('Sube la intensidad progresivamente', 'Gradually increases intensity')}
              </Text>
            </View>
            <Switch
              value={Boolean(settings.autoEscalate)}
              onValueChange={() => toggleSetting('autoEscalate')}
              trackColor={{ false: '#27272A', true: theme.colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          {settings.autoEscalate && (
            <>
              <View style={styles.rowDivider} />
              <View style={styles.settingRow}>
                <View>
                  <Text style={styles.settingLabel}>{tr('Subir Nivel Cada', 'Escalate Every')}</Text>
                  <Text style={styles.settingSubtext}>
                    {tr('Rondas completadas', 'Completed rounds')}
                  </Text>
                </View>
                <View style={styles.counter}>
                  <TouchableOpacity
                    style={styles.counterButton}
                    onPress={() => updateEscalateRounds(-1)}
                    accessibilityRole="button"
                  >
                    <ModernIcon name="minus" size={16} color="#FFFFFF" strokeWidth={2.2} />
                  </TouchableOpacity>
                  <Text style={styles.counterValue}>{settings.escalateEveryRounds || 4}</Text>
                  <TouchableOpacity
                    style={[
                      styles.counterButton,
                      { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
                    ]}
                    onPress={() => updateEscalateRounds(1)}
                    accessibilityRole="button"
                  >
                    <ModernIcon name="plus" size={16} color="#FFFFFF" strokeWidth={2.2} />
                  </TouchableOpacity>
                </View>
              </View>
            </>
          )}
        </OpticMeshCard>
      </View>
    </View>
  );

  const rightColumn = (
    <View style={isDesktop ? styles.column : undefined}>
      {/* Question Categories */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{tr('CATEGORÍAS DEL MAZO', 'DECK CATEGORIES')}</Text>
        <Text style={styles.sectionSubtext}>
          {tr('Selecciona qué categorías incluir en el juego', 'Choose which categories to include')}
        </Text>

        <OpticMeshCard tone="obsidian">
          {([
            {
              id: 'classic' as QuestionCategory,
              name: tr('Clásico', 'Classic'),
              desc: tr('Verdades y retos tradicionales', 'Classic truths and dares'),
            },
            {
              id: 'romantic' as QuestionCategory,
              name: tr('Romántico', 'Romantic'),
              desc: tr('Momentos íntimos y sensuales', 'Intimate and romantic moments'),
            },
            {
              id: 'party' as QuestionCategory,
              name: tr('Fiesta', 'Party'),
              desc: tr('Dinámicas grupales divertidas', 'Fun party group dynamics'),
            },
            {
              id: 'nsfw' as QuestionCategory,
              name: tr('Picante (+18)', 'Spicy (18+)'),
              desc: tr('Solo adultos y retos atrevidos', 'Adults-only bold dares'),
            },
          ]).map((category, idx) => {
            const active = settings.categories.includes(category.id);
            return (
              <React.Fragment key={category.id}>
                {idx > 0 && <View style={styles.rowDivider} />}
                <TouchableOpacity
                  style={styles.categoryRow}
                  onPress={() => toggleCategory(category.id)}
                  activeOpacity={0.78}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: active }}
                >
                  <View style={styles.categoryContent}>
                    <Text
                      style={[
                        styles.categoryButtonText,
                        active && styles.categoryButtonTextActive,
                      ]}
                    >
                      {category.name}
                    </Text>
                    <Text style={styles.categoryDescription}>{category.desc}</Text>
                  </View>
                  <View
                    style={[
                      styles.checkCircle,
                      active && {
                        backgroundColor: theme.colors.primary,
                        borderColor: theme.colors.primary,
                      },
                    ]}
                  >
                    {active && <ModernIcon name="check" size={14} color="#FFFFFF" strokeWidth={2.6} />}
                  </View>
                </TouchableOpacity>
              </React.Fragment>
            );
          })}
        </OpticMeshCard>
      </View>

      {/* Personalization & Data */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          {tr('PERSONALIZACIÓN Y DATOS', 'CUSTOMIZATION & DATA')}
        </Text>

        <OpticMeshCard tone="obsidian">
          {onOpenThemes && (
            <>
              <TouchableOpacity
                style={styles.actionRow}
                onPress={onOpenThemes}
                activeOpacity={0.78}
                accessibilityRole="button"
                accessibilityLabel={tr('Temas Visuales', 'Visual Themes')}
              >
                <View style={styles.actionIconSlot}>
                  <ModernIcon name="palette" size={20} color={theme.colors.primary} strokeWidth={1.8} />
                </View>
                <View style={styles.actionTextCol}>
                  <Text style={styles.actionButtonText}>
                    {tr('Temas Visuales OLED', 'OLED Visual Themes')}
                  </Text>
                  <Text style={styles.actionButtonSubtext}>
                    {tr(`Activo: ${activeThemeName}`, `Active: ${activeThemeName}`)}
                  </Text>
                </View>
                <ModernIcon name="chevron-right" size={18} color="#71717A" strokeWidth={1.9} />
              </TouchableOpacity>
              <View style={styles.rowDivider} />
            </>
          )}

          {onOpenCustomQuestions && (
            <>
              <TouchableOpacity
                style={styles.actionRow}
                onPress={onOpenCustomQuestions}
                activeOpacity={0.78}
                accessibilityRole="button"
                accessibilityLabel={tr('Mazos, Favoritos y Ocultos', 'Decks, Favorites & Hidden')}
              >
                <View style={styles.actionIconSlot}>
                  <ModernIcon name="edit" size={20} color="#E4E4E7" strokeWidth={1.8} />
                </View>
                <View style={styles.actionTextCol}>
                  <Text style={styles.actionButtonText}>
                    {tr('Mazos, Favoritos y Ocultos', 'Decks, Favorites & Hidden')}
                  </Text>
                  <Text style={styles.actionButtonSubtext}>
                    {tr(
                      'Crea, importa/exporta y gestiona retos',
                      'Create, import/export, and manage prompts'
                    )}
                  </Text>
                </View>
                <ModernIcon name="chevron-right" size={18} color="#71717A" strokeWidth={1.9} />
              </TouchableOpacity>
              <View style={styles.rowDivider} />
            </>
          )}

          {onOpenTutorial && (
            <TouchableOpacity
              style={styles.actionRow}
              onPress={onOpenTutorial}
              activeOpacity={0.78}
              accessibilityRole="button"
              accessibilityLabel={tr('Ver Tutorial de Nuevo', 'Replay Tutorial')}
            >
              <View style={styles.actionIconSlot}>
                <ModernIcon name="book" size={20} color="#E4E4E7" strokeWidth={1.8} />
              </View>
              <View style={styles.actionTextCol}>
                <Text style={styles.actionButtonText}>
                  {tr('Ver Tutorial de Nuevo', 'Replay Tutorial')}
                </Text>
                <Text style={styles.actionButtonSubtext}>
                  {tr('Guía rápida de gestos y modos', 'Quick guide to gestures and modes')}
                </Text>
              </View>
              <ModernIcon name="chevron-right" size={18} color="#71717A" strokeWidth={1.9} />
            </TouchableOpacity>
          )}
        </OpticMeshCard>

        <View style={styles.extraActions}>
          <PWAInstallButton />

          <TouchableOpacity
            style={styles.dangerButton}
            onPress={() => setShowResetModal(true)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={tr('Restablecer Estadísticas', 'Reset Stats')}
          >
            <ModernIcon name="trash" size={16} color="#FF4D5A" strokeWidth={1.9} />
            <Text style={styles.dangerButtonText}>
              {tr('Restablecer Estadísticas', 'Reset Stats')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <OpticAmbientGlow color={theme.colors.primary} intensity={0.2} />
      <OpticHeader
        title={tr('Ajustes', 'Settings')}
        backLabel={tr('Volver', 'Back')}
        onBack={onBack}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.innerContent}>
          {toastMessage && (
            <View style={styles.toastBanner}>
              <ModernIcon name="check" size={15} color="#34D399" strokeWidth={2.4} />
              <Text style={styles.toastBannerText}>{toastMessage}</Text>
            </View>
          )}

          {isDesktop ? (
            <View style={styles.twoColGrid}>
              {leftColumn}
              {rightColumn}
            </View>
          ) : (
            <>
              {leftColumn}
              {rightColumn}
            </>
          )}
        </View>
      </ScrollView>

      {/* OLED Reset Confirmation Modal */}
      <Modal
        visible={showResetModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowResetModal(false)}
      >
        <View style={styles.modalOverlay}>
          <OpticMeshCard
            tone="extreme"
            luminous
            style={styles.modalCardWrap}
            contentStyle={styles.modalCardInner}
          >
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>
                {tr('Restablecer Estadísticas', 'Reset Stats')}
              </Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setShowResetModal(false)}
                accessibilityRole="button"
                accessibilityLabel={tr('Cerrar', 'Close')}
              >
                <ModernIcon name="x" size={19} color="#A1A1AA" strokeWidth={2} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalMessage}>
              {tr(
                '¿Estás seguro de que deseas borrar las estadísticas de sesión? Tus logros, XP y cartas personalizadas se mantendrán.',
                'Are you sure you want to clear session stats? Your achievements, XP, and custom cards will be kept.'
              )}
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowResetModal(false)}
              >
                <Text style={styles.modalCancelText}>{tr('Cancelar', 'Cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalConfirmBtn, { backgroundColor: theme.colors.primary }]}
                onPress={handleConfirmResetStats}
              >
                <Text style={styles.modalConfirmText}>{tr('Restablecer', 'Reset')}</Text>
              </TouchableOpacity>
            </View>
          </OpticMeshCard>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 52,
    alignItems: 'center',
  },
  innerContent: {
    width: '100%',
    maxWidth: 1000,
  },
  twoColGrid: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 24,
  },
  column: {
    flex: 1,
  },
  toastBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 14,
    marginBottom: 20,
  },
  toastBannerText: {
    color: '#34D399',
    fontSize: 13,
    fontWeight: '700',
  },
  section: {
    marginBottom: 26,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#71717A',
    letterSpacing: 1.4,
    marginBottom: 10,
  },
  sectionSubtext: {
    fontSize: 12.5,
    color: '#A1A1AA',
    marginBottom: 12,
  },
  languageRow: {
    flexDirection: 'row',
    gap: 10,
  },
  languageBtnWrap: {
    flex: 1,
  },
  languageBtnInner: {
    paddingVertical: 14,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  languageBtnText: {
    color: '#A1A1AA',
    fontSize: 14.5,
    fontWeight: '600',
  },
  languageBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 16,
  },
  settingTextCol: {
    flex: 1,
    paddingRight: 12,
  },
  rowDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    marginHorizontal: 16,
  },
  settingLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  settingSubtext: {
    fontSize: 12,
    color: '#A1A1AA',
    marginTop: 2,
  },
  inlineActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    minHeight: 38,
  },
  inlineActionBtnDisabled: {
    opacity: 0.35,
  },
  inlineActionBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  counter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  counterButton: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  counterValue: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '800',
    minWidth: 34,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  categoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 16,
  },
  categoryContent: {
    flex: 1,
    paddingRight: 12,
  },
  categoryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#D4D4D8',
  },
  categoryButtonTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  categoryDescription: {
    fontSize: 12,
    color: '#A1A1AA',
    marginTop: 3,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 16,
    minHeight: 62,
  },
  actionIconSlot: {
    width: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    backgroundColor: 'transparent',
  },
  actionTextCol: {
    flex: 1,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  actionButtonSubtext: {
    fontSize: 12,
    color: '#A1A1AA',
    marginTop: 2,
  },
  extraActions: {
    marginTop: 12,
    gap: 10,
  },
  dangerButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(229, 9, 20, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(229, 9, 20, 0.35)',
    paddingVertical: 15,
    borderRadius: 16,
  },
  dangerButtonText: {
    color: '#FF4D5A',
    fontSize: 14.5,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCardWrap: {
    width: '100%',
    maxWidth: 420,
  },
  modalCardInner: {
    padding: 22,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
  },
  modalCloseBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  modalMessage: {
    color: '#A1A1AA',
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 22,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalCancelBtn: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  modalCancelText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  modalConfirmBtn: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 12,
  },
  modalConfirmText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
