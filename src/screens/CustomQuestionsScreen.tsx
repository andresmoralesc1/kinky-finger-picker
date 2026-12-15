import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Question, IntensityLevel } from '../types';
import { getAllQuestions, getLocalizedQuestionText } from '../data/questions';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { soundManager } from '../utils/sounds';
import {
  OpticAmbientGlow,
  OpticHeader,
  OpticMeshCard,
  getToneForLevel,
  OPTIC_TONES,
} from '../components/ui/OpticSurface';
import { ModernIcon } from '../components/ui/ModernIcon';

interface Props {
  customQuestions: Question[];
  favoriteQuestionIds: string[];
  hiddenQuestionIds: string[];
  onAddQuestion: (question: Question) => void;
  onImportQuestions: (questions: Question[]) => void;
  onDeleteQuestion: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onRestoreHidden: (id: string) => void;
  onBack: () => void;
}

type DeckTab = 'custom' | 'favorites' | 'hidden';

export default function CustomQuestionsScreen({
  customQuestions,
  favoriteQuestionIds,
  hiddenQuestionIds,
  onAddQuestion,
  onImportQuestions,
  onDeleteQuestion,
  onToggleFavorite,
  onRestoreHidden,
  onBack,
}: Props) {
  const { width } = useWindowDimensions();
  const { theme } = useTheme();
  const { lang, tr } = useLanguage();
  const [activeTab, setActiveTab] = useState<DeckTab>('custom');
  const [showForm, setShowForm] = useState(false);
  const [questionText, setQuestionText] = useState('');
  const [formError, setFormError] = useState('');
  const [selectedLevel, setSelectedLevel] = useState<IntensityLevel>('mild');
  const [selectedType, setSelectedType] = useState<'question' | 'dare'>('question');
  const [pendingDelete, setPendingDelete] = useState<Question | null>(null);

  const [showExportModal, setShowExportModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState('');
  const [importLevel, setImportLevel] = useState<IntensityLevel>('spicy');
  const [importError, setImportError] = useState('');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const isTwoCol = width >= 760;

  const levelLabels: Record<IntensityLevel, string> = {
    love: tr('Enamorarse', 'Fall in Love'),
    mild: tr('Suave', 'Mild'),
    spicy: tr('Picante', 'Spicy'),
    extreme: tr('Extremo', 'Extreme'),
  };

  const allQuestionsMap = useMemo(() => {
    const map = new Map<string, Question>();
    getAllQuestions(customQuestions).forEach((q) => map.set(q.id, q));
    return map;
  }, [customQuestions]);

  const favoriteQuestions = useMemo(
    () => favoriteQuestionIds.map((id) => allQuestionsMap.get(id)).filter(Boolean) as Question[],
    [favoriteQuestionIds, allQuestionsMap]
  );

  const hiddenQuestions = useMemo(
    () => hiddenQuestionIds.map((id) => allQuestionsMap.get(id)).filter(Boolean) as Question[],
    [hiddenQuestionIds, allQuestionsMap]
  );

  const showToast = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => {
      setStatusBanner((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const handleAdd = () => {
    if (questionText.trim().length === 0) {
      setFormError(
        tr('Ingresa una pregunta o reto antes de guardar.', 'Enter a question or dare before saving.')
      );
      return;
    }

    const newQuestion: Question = {
      id: `custom_${Date.now()}`,
      text: questionText.trim(),
      level: selectedLevel,
      type: selectedType,
      category: 'custom',
      isCustom: true,
    };

    onAddQuestion(newQuestion);
    setQuestionText('');
    setFormError('');
    setShowForm(false);
    soundManager.playSound('complete');
    showToast(tr('Reto guardado en tu mazo', 'Card saved to your deck'));
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    onDeleteQuestion(pendingDelete.id);
    setPendingDelete(null);
    soundManager.playSound('skip');
  };

  const exportedDeckPayload = useMemo(() => {
    const compact = customQuestions.map((q) => ({
      text: q.text,
      level: q.level,
      type: q.type,
    }));
    return JSON.stringify(compact, null, 2);
  }, [customQuestions]);

  const handleCopyExport = async () => {
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(exportedDeckPayload);
        soundManager.playSound('tap');
        showToast(tr('Mazo copiado al portapapeles', 'Deck copied to clipboard'));
        setShowExportModal(false);
      }
    } catch {
      showToast(tr('Selecciona y copia el texto del recuadro', 'Select and copy the text manually'));
    }
  };

  const handleImportSubmit = () => {
    const raw = importText.trim();
    if (!raw) {
      setImportError(
        tr(
          'Pega un mazo JSON o escribe retos (uno por línea).',
          'Paste a JSON deck or enter prompts (one per line).'
        )
      );
      return;
    }

    const parsedQuestions: Question[] = [];
    const existingTexts = new Set(customQuestions.map((q) => q.text.trim().toLowerCase()));
    const validLevels: IntensityLevel[] = ['love', 'mild', 'spicy', 'extreme'];

    if (raw.startsWith('[')) {
      try {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) {
          arr.forEach((item, idx) => {
            const text =
              typeof item === 'string'
                ? item.trim()
                : typeof item?.text === 'string'
                ? item.text.trim()
                : '';
            if (!text || existingTexts.has(text.toLowerCase())) return;
            existingTexts.add(text.toLowerCase());
            const level: IntensityLevel = validLevels.includes(item?.level)
              ? item.level
              : importLevel;
            const type: 'question' | 'dare' = item?.type === 'question' ? 'question' : 'dare';
            parsedQuestions.push({
              id: `custom_imp_${Date.now()}_${idx}`,
              text,
              level,
              type,
              category: 'custom',
              isCustom: true,
            });
          });
        }
      } catch {
        setImportError(tr('El formato JSON no es válido.', 'Invalid JSON format.'));
        return;
      }
    } else {
      const lines = raw
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      lines.forEach((line, idx) => {
        if (existingTexts.has(line.toLowerCase())) return;
        existingTexts.add(line.toLowerCase());
        const isQuestion = line.startsWith('¿') || line.endsWith('?');
        parsedQuestions.push({
          id: `custom_imp_${Date.now()}_${idx}`,
          text: line,
          level: importLevel,
          type: isQuestion ? 'question' : 'dare',
          category: 'custom',
          isCustom: true,
        });
      });
    }

    if (parsedQuestions.length === 0) {
      setImportError(
        tr('No se encontraron retos nuevos para importar.', 'No new prompts found to import.')
      );
      return;
    }

    onImportQuestions(parsedQuestions);
    setImportText('');
    setImportError('');
    setShowImportModal(false);
    soundManager.playSound('winner');
    showToast(
      tr(
        `${parsedQuestions.length} ${parsedQuestions.length === 1 ? 'reto importado' : 'retos importados'}`,
        `${parsedQuestions.length} ${parsedQuestions.length === 1 ? 'card imported' : 'cards imported'}`
      )
    );
  };

  return (
    <View style={styles.container}>
      <OpticAmbientGlow color={theme.colors.primary} intensity={0.2} />
      <OpticHeader
        title={tr('Mazos y Favoritos', 'Decks & Favorites')}
        backLabel={tr('Volver', 'Back')}
        onBack={onBack}
        rightSlot={
          <TouchableOpacity
            onPress={() => {
              setActiveTab('custom');
              setShowForm(!showForm);
              setFormError('');
            }}
            style={styles.headerActionBtn}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel={
              showForm
                ? tr('Cerrar formulario', 'Close form')
                : tr('Agregar nueva pregunta', 'Add card')
            }
          >
            <ModernIcon
              name={showForm ? 'x' : 'plus'}
              size={22}
              color={showForm ? '#E4E4E7' : theme.colors.primary}
              strokeWidth={2.1}
            />
          </TouchableOpacity>
        }
      />

      {/* Tabs */}
      <View style={styles.tabsWrapper}>
        <OpticMeshCard tone="obsidian" style={styles.tabsCard} contentStyle={styles.tabsRow}>
          {([
            {
              id: 'custom' as DeckTab,
              label: `${tr('Mazo', 'Custom')} (${customQuestions.length})`,
              icon: 'layers' as const,
            },
            {
              id: 'favorites' as DeckTab,
              label: `${tr('Favoritos', 'Favorites')} (${favoriteQuestions.length})`,
              icon: 'star' as const,
            },
            {
              id: 'hidden' as DeckTab,
              label: `${tr('Ocultos', 'Hidden')} (${hiddenQuestions.length})`,
              icon: 'eye-off' as const,
            },
          ]).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.tabBtn, active && { backgroundColor: theme.colors.primary }]}
                onPress={() => setActiveTab(tab.id)}
                activeOpacity={0.82}
              >
                <ModernIcon
                  name={tab.icon}
                  size={14}
                  color={active ? '#FFFFFF' : '#71717A'}
                  strokeWidth={2}
                />
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{tab.label}</Text>
              </TouchableOpacity>
            );
          })}
        </OpticMeshCard>
      </View>

      <ScrollView
        style={styles.listContainer}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.innerContent}>
          {statusBanner && (
            <View style={styles.toastBanner}>
              <ModernIcon name="check" size={15} color="#34D399" strokeWidth={2.4} />
              <Text style={styles.toastBannerText}>{statusBanner}</Text>
            </View>
          )}

          {activeTab === 'custom' && (
            <>
              <View style={styles.deckActionsRow}>
                <TouchableOpacity
                  style={styles.deckActionTouch}
                  onPress={() => {
                    setImportError('');
                    setShowImportModal(true);
                  }}
                  activeOpacity={0.8}
                >
                  <OpticMeshCard tone="obsidian" contentStyle={styles.deckActionInner}>
                    <ModernIcon name="download" size={16} color="#E4E4E7" strokeWidth={1.9} />
                    <Text style={styles.deckActionText}>{tr('Importar Mazo', 'Import Deck')}</Text>
                  </OpticMeshCard>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.deckActionTouch,
                    customQuestions.length === 0 && styles.deckActionDisabled,
                  ]}
                  disabled={customQuestions.length === 0}
                  onPress={() => setShowExportModal(true)}
                  activeOpacity={0.8}
                >
                  <OpticMeshCard tone="obsidian" contentStyle={styles.deckActionInner}>
                    <ModernIcon name="upload" size={16} color="#E4E4E7" strokeWidth={1.9} />
                    <Text style={styles.deckActionText}>
                      {tr('Exportar', 'Export')} ({customQuestions.length})
                    </Text>
                  </OpticMeshCard>
                </TouchableOpacity>
              </View>

              {showForm && (
                <OpticMeshCard
                  tone={getToneForLevel(selectedLevel)}
                  luminous
                  style={styles.formWrap}
                  contentStyle={styles.formInner}
                >
                  <TextInput
                    style={styles.input}
                    placeholder={tr('Escribe tu pregunta o reto...', 'Write your question or dare...')}
                    placeholderTextColor="#71717A"
                    value={questionText}
                    onChangeText={(val) => {
                      setQuestionText(val);
                      if (formError) setFormError('');
                    }}
                    multiline
                  />
                  {formError ? <Text style={styles.errorText}>{formError}</Text> : null}

                  <View style={styles.typeSelector}>
                    <TouchableOpacity
                      style={[
                        styles.typeButton,
                        selectedType === 'question' && { backgroundColor: theme.colors.primary },
                      ]}
                      onPress={() => setSelectedType('question')}
                    >
                      <ModernIcon
                        name="help"
                        size={15}
                        color={selectedType === 'question' ? '#FFFFFF' : '#A1A1AA'}
                        strokeWidth={2}
                      />
                      <Text
                        style={[
                          styles.typeButtonText,
                          selectedType === 'question' && styles.typeButtonTextActive,
                        ]}
                      >
                        {tr('Pregunta', 'Question')}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.typeButton,
                        selectedType === 'dare' && { backgroundColor: theme.colors.primary },
                      ]}
                      onPress={() => setSelectedType('dare')}
                    >
                      <ModernIcon
                        name="flame"
                        size={15}
                        color={selectedType === 'dare' ? '#FFFFFF' : '#A1A1AA'}
                        strokeWidth={2}
                      />
                      <Text
                        style={[
                          styles.typeButtonText,
                          selectedType === 'dare' && styles.typeButtonTextActive,
                        ]}
                      >
                        {tr('Reto', 'Dare')}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.levelSelector}>
                    {(['love', 'mild', 'spicy', 'extreme'] as IntensityLevel[]).map((lvl) => (
                      <TouchableOpacity
                        key={lvl}
                        style={[
                          styles.levelButton,
                          selectedLevel === lvl && { backgroundColor: theme.colors.primary },
                        ]}
                        onPress={() => setSelectedLevel(lvl)}
                      >
                        <Text
                          style={[
                            styles.levelButtonText,
                            selectedLevel === lvl && styles.levelButtonTextActive,
                          ]}
                        >
                          {levelLabels[lvl]}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <TouchableOpacity
                    style={[styles.submitButton, { backgroundColor: theme.colors.primary }]}
                    onPress={handleAdd}
                  >
                    <Text style={styles.submitButtonText}>
                      {tr('Guardar en el mazo', 'Save to deck')}
                    </Text>
                  </TouchableOpacity>
                </OpticMeshCard>
              )}

              {customQuestions.length === 0 ? (
                <OpticMeshCard tone="obsidian" contentStyle={styles.emptyState}>
                  <ModernIcon name="layers" size={30} color="#71717A" strokeWidth={1.6} />
                  <Text style={styles.emptyStateText}>
                    {tr('No hay retos personalizados aún', 'No custom cards yet')}
                  </Text>
                  <Text style={styles.emptyStateSubtext}>
                    {tr(
                      'Crea tus propios retos o importa un mazo compartido por tus amigos.',
                      'Create your own prompts or import a deck shared by friends.'
                    )}
                  </Text>
                  {!showForm && (
                    <TouchableOpacity
                      style={[styles.emptyAddBtn, { backgroundColor: theme.colors.primary }]}
                      onPress={() => setShowForm(true)}
                    >
                      <ModernIcon name="plus" size={16} color="#FFFFFF" strokeWidth={2.4} />
                      <Text style={styles.emptyAddBtnText}>
                        {tr('Crear el primero', 'Create first card')}
                      </Text>
                    </TouchableOpacity>
                  )}
                </OpticMeshCard>
              ) : (
                <View style={[styles.cardsGrid, !isTwoCol && styles.cardsGridSingle]}>
                  {customQuestions.map((q) => {
                    const tone = getToneForLevel(q.level);
                    const accent = OPTIC_TONES[tone].accent;
                    return (
                      <OpticMeshCard
                        key={q.id}
                        tone="obsidian"
                        accentGlow={accent}
                        style={[styles.questionCardWrap, !isTwoCol && styles.questionCardFull]}
                        contentStyle={styles.questionCardInner}
                      >
                        <View style={styles.questionCardHeader}>
                          <ModernIcon
                            name={q.type === 'dare' ? 'flame' : 'help'}
                            size={16}
                            color={accent}
                            strokeWidth={1.9}
                          />
                          <Text style={[styles.questionCardLevel, { color: accent }]}>
                            {levelLabels[q.level] || q.level}
                          </Text>
                          <TouchableOpacity
                            onPress={() => setPendingDelete(q)}
                            style={styles.deleteTouch}
                            accessibilityRole="button"
                            accessibilityLabel={tr('Eliminar carta', 'Delete card')}
                          >
                            <ModernIcon name="trash" size={16} color="#A1A1AA" strokeWidth={1.9} />
                          </TouchableOpacity>
                        </View>
                        <Text style={styles.questionCardText}>{q.text}</Text>
                      </OpticMeshCard>
                    );
                  })}
                </View>
              )}
            </>
          )}

          {activeTab === 'favorites' &&
            (favoriteQuestions.length === 0 ? (
              <OpticMeshCard tone="obsidian" contentStyle={styles.emptyState}>
                <ModernIcon name="star" size={30} color="#71717A" strokeWidth={1.6} />
                <Text style={styles.emptyStateText}>
                  {tr('Sin favoritos guardados todavía', 'No favorites saved yet')}
                </Text>
                <Text style={styles.emptyStateSubtext}>
                  {tr(
                    'Toca la estrella en cualquier carta durante la partida para guardarla aquí.',
                    'Tap the star on any card during a round to bookmark it here.'
                  )}
                </Text>
              </OpticMeshCard>
            ) : (
              <View style={[styles.cardsGrid, !isTwoCol && styles.cardsGridSingle]}>
                {favoriteQuestions.map((q) => {
                  const tone = getToneForLevel(q.level);
                  const accent = OPTIC_TONES[tone].accent;
                  return (
                    <OpticMeshCard
                      key={q.id}
                      tone="obsidian"
                      accentGlow="#FACC15"
                      style={[styles.questionCardWrap, !isTwoCol && styles.questionCardFull]}
                      contentStyle={styles.questionCardInner}
                    >
                      <View style={styles.questionCardHeader}>
                        <ModernIcon name="star-filled" size={16} color="#FACC15" strokeWidth={1.9} />
                        <Text style={[styles.questionCardLevel, { color: accent }]}>
                          {levelLabels[q.level]} · {q.type === 'dare' ? tr('Reto', 'Dare') : tr('Verdad', 'Truth')}
                        </Text>
                        <TouchableOpacity
                          onPress={() => {
                            onToggleFavorite(q.id);
                            soundManager.playSound('tap');
                          }}
                          style={styles.restoreBtn}
                        >
                          <Text style={styles.restoreBtnText}>{tr('Quitar', 'Remove')}</Text>
                        </TouchableOpacity>
                      </View>
                      <Text style={styles.questionCardText}>
                        {getLocalizedQuestionText(q, lang)}
                      </Text>
                    </OpticMeshCard>
                  );
                })}
              </View>
            ))}

          {activeTab === 'hidden' &&
            (hiddenQuestions.length === 0 ? (
              <OpticMeshCard tone="obsidian" contentStyle={styles.emptyState}>
                <ModernIcon name="eye-off" size={30} color="#71717A" strokeWidth={1.6} />
                <Text style={styles.emptyStateText}>
                  {tr('No tienes retos ocultos', 'No hidden cards')}
                </Text>
                <Text style={styles.emptyStateSubtext}>
                  {tr(
                    'Si ocultas algún reto durante la partida, podrás restaurarlo aquí en cualquier momento.',
                    'Cards you hide during gameplay will appear here so you can restore them anytime.'
                  )}
                </Text>
              </OpticMeshCard>
            ) : (
              <View style={[styles.cardsGrid, !isTwoCol && styles.cardsGridSingle]}>
                {hiddenQuestions.map((q) => (
                  <OpticMeshCard
                    key={q.id}
                    tone="obsidian"
                    style={[styles.questionCardWrap, !isTwoCol && styles.questionCardFull]}
                    contentStyle={styles.questionCardInner}
                  >
                    <View style={styles.questionCardHeader}>
                      <ModernIcon name="eye-off" size={16} color="#71717A" strokeWidth={1.9} />
                      <Text style={[styles.questionCardLevel, { color: '#A1A1AA' }]}>
                        {levelLabels[q.level]}
                      </Text>
                      <TouchableOpacity
                        onPress={() => {
                          onRestoreHidden(q.id);
                          soundManager.playSound('tap');
                          showToast(tr('Reto restaurado al mazo', 'Card restored to deck'));
                        }}
                        style={[styles.restoreBtn, { borderColor: theme.colors.primary }]}
                      >
                        <Text style={styles.restoreBtnText}>{tr('Restaurar', 'Restore')}</Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.questionCardText}>
                      {getLocalizedQuestionText(q, lang)}
                    </Text>
                  </OpticMeshCard>
                ))}
              </View>
            ))}
        </View>
      </ScrollView>

      {/* Delete Confirmation Modal */}
      <Modal
        visible={pendingDelete !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPendingDelete(null)}
      >
        <View style={styles.modalOverlay}>
          <OpticMeshCard
            tone="extreme"
            luminous
            style={styles.modalCardWrap}
            contentStyle={styles.modalCardInner}
          >
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>{tr('Eliminar carta', 'Delete card')}</Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setPendingDelete(null)}
              >
                <ModernIcon name="x" size={19} color="#A1A1AA" strokeWidth={2} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalMessage}>
              {tr('¿Deseas eliminar', 'Delete')} &ldquo;{pendingDelete?.text.slice(0, 80)}
              {(pendingDelete?.text.length || 0) > 80 ? '...' : ''}&rdquo;?
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setPendingDelete(null)}
              >
                <Text style={styles.modalCancelText}>{tr('Cancelar', 'Cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalConfirmBtn, { backgroundColor: theme.colors.primary }]}
                onPress={confirmDelete}
              >
                <Text style={styles.modalConfirmText}>{tr('Eliminar', 'Delete')}</Text>
              </TouchableOpacity>
            </View>
          </OpticMeshCard>
        </View>
      </Modal>

      {/* Export Deck Modal */}
      <Modal
        visible={showExportModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowExportModal(false)}
      >
        <View style={styles.modalOverlay}>
          <OpticMeshCard
            tone="sapphire"
            luminous
            style={styles.modalCardWrap}
            contentStyle={styles.modalCardInner}
          >
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>{tr('Exportar Mazo', 'Export Deck')}</Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setShowExportModal(false)}
              >
                <ModernIcon name="x" size={19} color="#A1A1AA" strokeWidth={2} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalMessage}>
              {tr(
                `Copia este código y compártelo para importar tus ${customQuestions.length} retos:`,
                `Copy this snippet to share your ${customQuestions.length} custom cards:`
              )}
            </Text>
            <TextInput
              style={styles.codeBox}
              value={exportedDeckPayload}
              editable={false}
              multiline
              selectTextOnFocus
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowExportModal(false)}
              >
                <Text style={styles.modalCancelText}>{tr('Cerrar', 'Close')}</Text>
              </TouchableOpacity>
              {Platform.OS === 'web' && (
                <TouchableOpacity
                  style={[styles.modalConfirmBtn, { backgroundColor: theme.colors.primary }]}
                  onPress={handleCopyExport}
                >
                  <ModernIcon name="copy" size={14} color="#FFFFFF" strokeWidth={2.2} />
                  <Text style={styles.modalConfirmText}>{tr('Copiar', 'Copy')}</Text>
                </TouchableOpacity>
              )}
            </View>
          </OpticMeshCard>
        </View>
      </Modal>

      {/* Import Deck Modal */}
      <Modal
        visible={showImportModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowImportModal(false)}
      >
        <View style={styles.modalOverlay}>
          <OpticMeshCard
            tone="violet"
            luminous
            style={styles.modalCardWrap}
            contentStyle={styles.modalCardInner}
          >
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>{tr('Importar Mazo', 'Import Deck')}</Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setShowImportModal(false)}
              >
                <ModernIcon name="x" size={19} color="#A1A1AA" strokeWidth={2} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalMessage}>
              {tr(
                'Pega un JSON o escribe un reto por línea:',
                'Paste JSON or enter one prompt per line:'
              )}
            </Text>
            <TextInput
              style={styles.codeBox}
              placeholder={tr(
                'Ejemplo:\nBesa en el cuello a tu pareja\n¿Cuál fue tu mejor cita?',
                'Example:\nKiss your partner on the neck\nWhat was your best date?'
              )}
              placeholderTextColor="#71717A"
              value={importText}
              onChangeText={(val) => {
                setImportText(val);
                if (importError) setImportError('');
              }}
              multiline
            />
            {importError ? <Text style={styles.errorText}>{importError}</Text> : null}

            <Text style={styles.importLevelLabel}>{tr('Nivel por defecto:', 'Default level:')}</Text>
            <View style={styles.levelSelector}>
              {(['love', 'mild', 'spicy', 'extreme'] as IntensityLevel[]).map((lvl) => (
                <TouchableOpacity
                  key={lvl}
                  style={[
                    styles.levelButton,
                    importLevel === lvl && { backgroundColor: theme.colors.primary },
                  ]}
                  onPress={() => setImportLevel(lvl)}
                >
                  <Text
                    style={[
                      styles.levelButtonText,
                      importLevel === lvl && styles.levelButtonTextActive,
                    ]}
                  >
                    {levelLabels[lvl]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowImportModal(false)}
              >
                <Text style={styles.modalCancelText}>{tr('Cancelar', 'Cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalConfirmBtn, { backgroundColor: theme.colors.primary }]}
                onPress={handleImportSubmit}
              >
                <Text style={styles.modalConfirmText}>{tr('Importar', 'Import')}</Text>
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
  headerActionBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  tabsWrapper: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  tabsCard: {
    width: '100%',
    maxWidth: 960,
    borderRadius: 16,
  },
  tabsRow: {
    flexDirection: 'row',
    padding: 4,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  tabText: {
    color: '#A1A1AA',
    fontSize: 12.5,
    fontWeight: '700',
  },
  tabTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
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
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  toastBannerText: {
    color: '#34D399',
    fontSize: 13,
    fontWeight: '700',
  },
  deckActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  deckActionTouch: {
    flex: 1,
  },
  deckActionInner: {
    paddingVertical: 13,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  deckActionDisabled: {
    opacity: 0.35,
  },
  deckActionText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
  formWrap: {
    marginBottom: 20,
  },
  formInner: {
    padding: 18,
  },
  input: {
    backgroundColor: 'rgba(0,0,0,0.45)',
    color: '#FFFFFF',
    padding: 14,
    borderRadius: 12,
    fontSize: 15,
    minHeight: 78,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  errorText: {
    color: '#FF4D5A',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 12,
  },
  typeSelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  typeButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  typeButtonText: {
    color: '#A1A1AA',
    fontSize: 13,
    fontWeight: '700',
  },
  typeButtonTextActive: {
    color: '#FFFFFF',
  },
  levelSelector: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 14,
  },
  levelButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
  },
  levelButtonText: {
    color: '#A1A1AA',
    fontSize: 12,
    fontWeight: '700',
  },
  levelButtonTextActive: {
    color: '#FFFFFF',
  },
  submitButton: {
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  listContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 52,
    alignItems: 'center',
  },
  innerContent: {
    width: '100%',
    maxWidth: 960,
  },
  emptyState: {
    padding: 34,
    alignItems: 'center',
    gap: 10,
  },
  emptyStateText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 4,
  },
  emptyStateSubtext: {
    color: '#A1A1AA',
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 440,
  },
  emptyAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  emptyAddBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  cardsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  cardsGridSingle: {
    flexDirection: 'column',
  },
  questionCardWrap: {
    width: '48.9%',
  },
  questionCardFull: {
    width: '100%',
  },
  questionCardInner: {
    padding: 16,
  },
  questionCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },
  questionCardLevel: {
    flex: 1,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.9,
  },
  deleteTouch: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  restoreBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  restoreBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  questionCardText: {
    color: '#FFFFFF',
    fontSize: 15,
    lineHeight: 22,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCardWrap: {
    width: '100%',
    maxWidth: 460,
  },
  modalCardInner: {
    padding: 22,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 18,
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
    fontSize: 13.5,
    lineHeight: 20,
    marginBottom: 14,
  },
  codeBox: {
    backgroundColor: 'rgba(0,0,0,0.52)',
    color: '#E4E4E7',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    padding: 12,
    minHeight: 115,
    maxHeight: 180,
    fontSize: 13,
    marginBottom: 12,
    textAlignVertical: 'top',
  },
  importLevelLabel: {
    color: '#A1A1AA',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 6,
  },
  modalCancelBtn: {
    paddingVertical: 11,
    paddingHorizontal: 16,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 18,
    borderRadius: 12,
  },
  modalConfirmText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
