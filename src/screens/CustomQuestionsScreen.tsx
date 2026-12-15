import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Modal, Platform } from 'react-native';
import { Question, IntensityLevel } from '../types';
import { getAllQuestions } from '../data/questions';
import { useTheme } from '../context/ThemeContext';
import { soundManager } from '../utils/sounds';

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

const LEVEL_LABELS: Record<IntensityLevel, string> = {
  love: 'Enamorarse',
  mild: 'Suave',
  spicy: 'Picante',
  extreme: 'Extremo',
};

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
  const { theme } = useTheme();
  const [activeTab, setActiveTab] = useState<DeckTab>('custom');
  const [showForm, setShowForm] = useState(false);
  const [questionText, setQuestionText] = useState('');
  const [formError, setFormError] = useState('');
  const [selectedLevel, setSelectedLevel] = useState<IntensityLevel>('mild');
  const [selectedType, setSelectedType] = useState<'question' | 'dare'>('question');
  const [pendingDelete, setPendingDelete] = useState<Question | null>(null);

  // Import / Export Deck state
  const [showExportModal, setShowExportModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState('');
  const [importLevel, setImportLevel] = useState<IntensityLevel>('spicy');
  const [importError, setImportError] = useState('');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const allQuestionsMap = useMemo(() => {
    const map = new Map<string, Question>();
    getAllQuestions(customQuestions).forEach(q => map.set(q.id, q));
    return map;
  }, [customQuestions]);

  const favoriteQuestions = useMemo(
    () => favoriteQuestionIds.map(id => allQuestionsMap.get(id)).filter(Boolean) as Question[],
    [favoriteQuestionIds, allQuestionsMap]
  );

  const hiddenQuestions = useMemo(
    () => hiddenQuestionIds.map(id => allQuestionsMap.get(id)).filter(Boolean) as Question[],
    [hiddenQuestionIds, allQuestionsMap]
  );

  const showToast = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => {
      setStatusBanner(prev => (prev === msg ? null : prev));
    }, 3000);
  };

  const handleAdd = () => {
    if (questionText.trim().length === 0) {
      setFormError('Por favor ingresa una pregunta o reto antes de guardar.');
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
    showToast('✓ Reto guardado en tu mazo');
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    onDeleteQuestion(pendingDelete.id);
    setPendingDelete(null);
    soundManager.playSound('skip');
  };

  const exportedDeckPayload = useMemo(() => {
    const compact = customQuestions.map(q => ({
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
        showToast('✓ Mazo copiado al portapapeles');
        setShowExportModal(false);
      }
    } catch {
      showToast('Selecciona y copia el texto del recuadro');
    }
  };

  const handleImportSubmit = () => {
    const raw = importText.trim();
    if (!raw) {
      setImportError('Pega un mazo JSON o escribe retos (uno por línea).');
      return;
    }

    const parsedQuestions: Question[] = [];
    const existingTexts = new Set(customQuestions.map(q => q.text.trim().toLowerCase()));
    const validLevels: IntensityLevel[] = ['love', 'mild', 'spicy', 'extreme'];

    // Try JSON format first
    if (raw.startsWith('[')) {
      try {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) {
          arr.forEach((item, idx) => {
            const text = typeof item === 'string' ? item.trim() : typeof item?.text === 'string' ? item.text.trim() : '';
            if (!text || existingTexts.has(text.toLowerCase())) return;
            existingTexts.add(text.toLowerCase());
            const level: IntensityLevel = validLevels.includes(item?.level) ? item.level : importLevel;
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
        setImportError('El formato JSON no es válido. Revisa las comillas o pega un reto por línea.');
        return;
      }
    } else {
      // Plain text mode: 1 question/dare per line
      const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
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
      setImportError('No se encontraron retos nuevos para importar (pueden estar repetidos).');
      return;
    }

    onImportQuestions(parsedQuestions);
    setImportText('');
    setImportError('');
    setShowImportModal(false);
    soundManager.playSound('winner');
    showToast(`✓ ${parsedQuestions.length} ${parsedQuestions.length === 1 ? 'reto importado' : 'retos importados'} al mazo`);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton} accessibilityRole="button" accessibilityLabel="Volver">
          <Text style={styles.backButtonText}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Mazos y Favoritos</Text>
        <TouchableOpacity
          onPress={() => {
            setActiveTab('custom');
            setShowForm(!showForm);
            setFormError('');
          }}
          style={[styles.addButton, { backgroundColor: theme.colors.primary }]}
          accessibilityRole="button"
          accessibilityLabel={showForm ? 'Cerrar formulario' : 'Agregar nueva pregunta'}
        >
          <Text style={styles.addButtonText}>{showForm ? '×' : '+'}</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabsWrapper}>
        <View style={styles.tabsRow}>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'custom' && { backgroundColor: theme.colors.primary }]}
            onPress={() => setActiveTab('custom')}
          >
            <Text style={[styles.tabText, activeTab === 'custom' && styles.tabTextActive]}>
              ✏️ Mis Retos ({customQuestions.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'favorites' && { backgroundColor: theme.colors.primary }]}
            onPress={() => setActiveTab('favorites')}
          >
            <Text style={[styles.tabText, activeTab === 'favorites' && styles.tabTextActive]}>
              ⭐ Favoritos ({favoriteQuestions.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'hidden' && { backgroundColor: theme.colors.primary }]}
            onPress={() => setActiveTab('hidden')}
          >
            <Text style={[styles.tabText, activeTab === 'hidden' && styles.tabTextActive]}>
              🚫 Ocultos ({hiddenQuestions.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.listContainer}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.innerContent}>
          {statusBanner && (
            <View style={styles.toastBanner}>
              <Text style={styles.toastBannerText}>{statusBanner}</Text>
            </View>
          )}

          {activeTab === 'custom' && (
            <>
              {/* Import / Export Actions */}
              <View style={styles.deckActionsRow}>
                <TouchableOpacity
                  style={styles.deckActionBtn}
                  onPress={() => {
                    setImportError('');
                    setShowImportModal(true);
                  }}
                >
                  <Text style={styles.deckActionText}>📥 Importar Mazo</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.deckActionBtn, customQuestions.length === 0 && styles.deckActionDisabled]}
                  disabled={customQuestions.length === 0}
                  onPress={() => setShowExportModal(true)}
                >
                  <Text style={styles.deckActionText}>📤 Exportar ({customQuestions.length})</Text>
                </TouchableOpacity>
              </View>

              {showForm && (
                <View style={[styles.formContainer, { backgroundColor: theme.colors.cardBackground }]}>
                  <TextInput
                    style={styles.input}
                    placeholder="Escribe tu pregunta o reto..."
                    placeholderTextColor="#777"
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
                      style={[styles.typeButton, selectedType === 'question' && { backgroundColor: theme.colors.primary }]}
                      onPress={() => setSelectedType('question')}
                    >
                      <Text style={[styles.typeButtonText, selectedType === 'question' && styles.typeButtonTextActive]}>
                        Pregunta
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.typeButton, selectedType === 'dare' && { backgroundColor: theme.colors.primary }]}
                      onPress={() => setSelectedType('dare')}
                    >
                      <Text style={[styles.typeButtonText, selectedType === 'dare' && styles.typeButtonTextActive]}>
                        Reto
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.levelSelector}>
                    {(['love', 'mild', 'spicy', 'extreme'] as IntensityLevel[]).map(level => (
                      <TouchableOpacity
                        key={level}
                        style={[styles.levelButton, selectedLevel === level && { backgroundColor: theme.colors.primary }]}
                        onPress={() => setSelectedLevel(level)}
                      >
                        <Text style={[styles.levelButtonText, selectedLevel === level && styles.levelButtonTextActive]}>
                          {LEVEL_LABELS[level]}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <TouchableOpacity style={[styles.submitButton, { backgroundColor: theme.colors.primary }]} onPress={handleAdd}>
                    <Text style={styles.submitButtonText}>Guardar en el mazo</Text>
                  </TouchableOpacity>
                </View>
              )}

              {customQuestions.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyStateText}>No hay preguntas personalizadas aún</Text>
                  <Text style={styles.emptyStateSubtext}>
                    Crea tus propios retos o importa un mazo compartido por tus amigos. Aparecerán automáticamente al jugar.
                  </Text>
                  {!showForm && (
                    <TouchableOpacity style={[styles.emptyAddBtn, { backgroundColor: theme.colors.primary }]} onPress={() => setShowForm(true)}>
                      <Text style={styles.emptyAddBtnText}>+ Crear el primero</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ) : (
                customQuestions.map(question => (
                  <View key={question.id} style={[styles.questionCard, { backgroundColor: theme.colors.cardBackground }]}>
                    <View style={styles.questionCardHeader}>
                      <Text style={styles.questionCardType}>{question.type === 'dare' ? '💋' : '❓'}</Text>
                      <Text style={[styles.questionCardLevel, { color: theme.colors.accent }]}>
                        {LEVEL_LABELS[question.level] || question.level}
                      </Text>
                      <TouchableOpacity
                        onPress={() => setPendingDelete(question)}
                        style={styles.deleteTouch}
                        accessibilityRole="button"
                        accessibilityLabel="Eliminar pregunta"
                      >
                        <Text style={styles.deleteButton}>🗑️</Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.questionCardText}>{question.text}</Text>
                  </View>
                ))
              )}
            </>
          )}

          {activeTab === 'favorites' && (
            favoriteQuestions.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>Sin favoritos guardados todavía</Text>
                <Text style={styles.emptyStateSubtext}>
                  Cuando aparezca un reto que le encante al grupo, toca "☆ Favorito" en la pantalla de juego para guardarlo aquí.
                </Text>
              </View>
            ) : (
              favoriteQuestions.map(q => (
                <View key={q.id} style={[styles.questionCard, { backgroundColor: theme.colors.cardBackground }]}>
                  <View style={styles.questionCardHeader}>
                    <Text style={styles.questionCardType}>⭐</Text>
                    <Text style={[styles.questionCardLevel, { color: theme.colors.accent }]}>
                      {LEVEL_LABELS[q.level]} · {q.type === 'dare' ? 'Reto' : 'Verdad'}
                    </Text>
                    <TouchableOpacity
                      onPress={() => {
                        onToggleFavorite(q.id);
                        soundManager.playSound('tap');
                      }}
                      style={styles.restoreBtn}
                    >
                      <Text style={styles.restoreBtnText}>Quitar</Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.questionCardText}>{q.text}</Text>
                </View>
              ))
            )
          )}

          {activeTab === 'hidden' && (
            hiddenQuestions.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>No tienes retos ocultos</Text>
                <Text style={styles.emptyStateSubtext}>
                  Si ocultas algún reto durante la partida con "🚫 Ocultar", podrás restaurarlo aquí en cualquier momento.
                </Text>
              </View>
            ) : (
              hiddenQuestions.map(q => (
                <View key={q.id} style={[styles.questionCard, { backgroundColor: theme.colors.cardBackground }]}>
                  <View style={styles.questionCardHeader}>
                    <Text style={styles.questionCardType}>🚫</Text>
                    <Text style={[styles.questionCardLevel, { color: '#999' }]}>
                      {LEVEL_LABELS[q.level]}
                    </Text>
                    <TouchableOpacity
                      onPress={() => {
                        onRestoreHidden(q.id);
                        soundManager.playSound('tap');
                        showToast('✓ Reto restaurado al mazo');
                      }}
                      style={[styles.restoreBtn, { borderColor: theme.colors.primary }]}
                    >
                      <Text style={styles.restoreBtnText}>Restaurar</Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.questionCardText}>{q.text}</Text>
                </View>
              ))
            )
          )}
        </View>
      </ScrollView>

      {/* Delete Confirmation Modal */}
      <Modal
        visible={pendingDelete !== null}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setPendingDelete(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Eliminar {pendingDelete?.type === 'dare' ? 'reto' : 'pregunta'}</Text>
            <Text style={styles.modalMessage}>
              ¿Deseas eliminar "{pendingDelete?.text.slice(0, 80)}{(pendingDelete?.text.length || 0) > 80 ? '...' : ''}"?
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setPendingDelete(null)}>
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalConfirmBtn, { backgroundColor: theme.colors.primary }]} onPress={confirmDelete}>
                <Text style={styles.modalConfirmText}>Eliminar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Export Deck Modal */}
      <Modal
        visible={showExportModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowExportModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>📤 Exportar Mazo</Text>
            <Text style={styles.modalMessage}>
              Copia este código y envíaselo a tus amigos para que importen tus {customQuestions.length} retos personalizados:
            </Text>
            <TextInput
              style={styles.codeBox}
              value={exportedDeckPayload}
              editable={false}
              multiline
              selectTextOnFocus
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setShowExportModal(false)}>
                <Text style={styles.modalCancelText}>Cerrar</Text>
              </TouchableOpacity>
              {Platform.OS === 'web' && (
                <TouchableOpacity style={[styles.modalConfirmBtn, { backgroundColor: theme.colors.primary }]} onPress={handleCopyExport}>
                  <Text style={styles.modalConfirmText}>📋 Copiar Mazo</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* Import Deck Modal */}
      <Modal
        visible={showImportModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowImportModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>📥 Importar Mazo</Text>
            <Text style={styles.modalMessage}>
              Pega un mazo JSON compartido o escribe varios retos (uno por línea):
            </Text>
            <TextInput
              style={styles.codeBox}
              placeholder={'Ejemplo:\nBesa en el cuello a tu pareja\n¿Cuál fue tu mejor cita?'}
              placeholderTextColor="#666"
              value={importText}
              onChangeText={(val) => {
                setImportText(val);
                if (importError) setImportError('');
              }}
              multiline
            />
            {importError ? <Text style={styles.errorText}>{importError}</Text> : null}

            <Text style={styles.importLevelLabel}>Nivel por defecto (si es texto plano):</Text>
            <View style={styles.levelSelector}>
              {(['love', 'mild', 'spicy', 'extreme'] as IntensityLevel[]).map(lvl => (
                <TouchableOpacity
                  key={lvl}
                  style={[styles.levelButton, importLevel === lvl && { backgroundColor: theme.colors.primary }]}
                  onPress={() => setImportLevel(lvl)}
                >
                  <Text style={[styles.levelButtonText, importLevel === lvl && styles.levelButtonTextActive]}>
                    {LEVEL_LABELS[lvl]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setShowImportModal(false)}>
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalConfirmBtn, { backgroundColor: theme.colors.primary }]} onPress={handleImportSubmit}>
                <Text style={styles.modalConfirmText}>Importar</Text>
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
    backgroundColor: '#050205',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  backButton: {
    padding: 10,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    color: '#fff',
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E50914',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonText: {
    color: '#fff',
    fontSize: 28,
    fontWeight: 'bold',
    lineHeight: 30,
  },
  tabsWrapper: {
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  tabsRow: {
    width: '100%',
    maxWidth: 680,
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabText: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 12,
    fontWeight: '700',
  },
  tabTextActive: {
    color: '#fff',
    fontWeight: '800',
  },
  toastBanner: {
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.5)',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  toastBannerText: {
    color: '#34D399',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  deckActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  deckActionBtn: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  deckActionDisabled: {
    opacity: 0.4,
  },
  deckActionText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  formContainer: {
    backgroundColor: '#141118',
    marginBottom: 18,
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.07)',
    color: '#fff',
    padding: 14,
    borderRadius: 10,
    fontSize: 15,
    minHeight: 76,
    marginBottom: 12,
  },
  errorText: {
    color: '#FF4D5A',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 12,
  },
  typeSelector: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  typeButton: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  typeButtonText: {
    color: '#BBB',
    fontSize: 14,
    fontWeight: 'bold',
  },
  typeButtonTextActive: {
    color: '#fff',
  },
  levelSelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  levelButton: {
    flex: 1,
    padding: 11,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    minHeight: 42,
    justifyContent: 'center',
  },
  levelButtonText: {
    color: '#BBB',
    fontSize: 13,
    fontWeight: 'bold',
  },
  levelButtonTextActive: {
    color: '#fff',
  },
  submitButton: {
    backgroundColor: '#E50914',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
  },
  listContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
    alignItems: 'center',
  },
  innerContent: {
    width: '100%',
    maxWidth: 680,
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 40,
    paddingHorizontal: 20,
  },
  emptyStateText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyStateSubtext: {
    color: '#999',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  emptyAddBtn: {
    backgroundColor: '#E50914',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 14,
    minHeight: 44,
    justifyContent: 'center',
  },
  emptyAddBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
  },
  questionCard: {
    backgroundColor: '#141118',
    padding: 16,
    borderRadius: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
  },
  questionCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 10,
  },
  questionCardType: {
    fontSize: 18,
  },
  questionCardLevel: {
    flex: 1,
    color: '#FF4D5A',
    fontSize: 12,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  deleteTouch: {
    padding: 6,
    minWidth: 36,
    minHeight: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteButton: {
    fontSize: 18,
  },
  restoreBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  restoreBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  questionCardText: {
    color: '#fff',
    fontSize: 15,
    lineHeight: 22,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.84)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: '#141118',
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  modalTitle: {
    color: '#fff',
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 8,
  },
  modalMessage: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 14,
  },
  codeBox: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    color: '#E2E8F0',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    padding: 12,
    minHeight: 120,
    maxHeight: 190,
    fontSize: 13,
    marginBottom: 12,
    textAlignVertical: 'top',
  },
  importLevelLabel: {
    color: 'rgba(255,255,255,0.72)',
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
    paddingVertical: 11,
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
