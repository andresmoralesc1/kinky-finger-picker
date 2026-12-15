import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Modal,
  ScrollView,
  useWindowDimensions,
  Platform,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Player, IntensityLevel, Question, QuestionCategory, Settings, GameMode, GroupInteractionContext, SessionScoreEntry } from '../types';
import { getRandomQuestion, formatQuestionForPair, formatQuestionForGroup, getLocalizedQuestionText } from '../data/questions';
import ConfettiEffect from '../components/ConfettiEffect';
import { soundManager } from '../utils/sounds';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import AccessibleTouchable from '../components/AccessibleTouchable';
import { SwipeGesture } from '../components/SwipeGesture';
import ShareCard from '../components/ShareCard';
import PartyScoreboardModal from '../components/PartyScoreboardModal';
import { OpticAmbientGlow, OpticMeshCard, OPTIC_TONES } from '../components/ui/OpticSurface';
import { ModernIcon } from '../components/ui/ModernIcon';

interface Props {
  player: Player;
  targetPlayer?: Player | null;
  groupContext?: GroupInteractionContext | null;
  mode?: GameMode;
  level: IntensityLevel;
  settings: Settings;
  customQuestions?: Question[];
  usedQuestionIds: string[];
  favoriteQuestionIds?: string[];
  hiddenQuestionIds?: string[];
  onQuestionSeen?: (questionId: string) => void;
  onToggleFavorite?: (questionId: string) => void;
  onHideQuestion?: (questionId: string) => void;
  onShareSuccess?: () => void;
  sessionScores?: SessionScoreEntry[];
  sessionRoundCount?: number;
  onResetSessionScores?: () => void;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  skipCount: number;
  onComplete: (questionId: string, category?: string, wasPunishment?: boolean, elapsedSeconds?: number) => void;
  onSkip: (questionId: string) => void;
  onChangeLevelUp: () => void;
  onChangeLevelDown: () => void;
  canLevelUp: boolean;
  canLevelDown: boolean;
}

export default function ImprovedQuestionScreen({
  player,
  targetPlayer,
  groupContext,
  mode = 'hetero',
  level,
  settings,
  customQuestions = [],
  usedQuestionIds,
  favoriteQuestionIds = [],
  hiddenQuestionIds = [],
  onQuestionSeen,
  onToggleFavorite,
  onHideQuestion,
  onShareSuccess,
  sessionScores = [],
  sessionRoundCount = 0,
  onResetSessionScores,
  soundEnabled = true,
  onToggleSound,
  skipCount,
  onComplete,
  onSkip,
  onChangeLevelUp,
  onChangeLevelDown,
  canLevelUp,
  canLevelDown,
}: Props) {
  const { theme } = useTheme();
  const { lang, tr } = useLanguage();
  const { width: viewportWidth } = useWindowDimensions();
  const isCompact = viewportWidth < 400;
  const isGroupRound = Boolean(groupContext && groupContext.pairs && groupContext.pairs.length > 0);
  const [showScoreboard, setShowScoreboard] = useState(false);
  const [quickToast, setQuickToast] = useState<string | null>(null);
  const [preferredType, setPreferredType] = useState<'all' | 'question' | 'dare'>('all');
  const questionShownAtRef = useRef<number>(Date.now());
  const cardSwapAnim = useRef(new Animated.Value(1)).current;

  // Keep a synchronous, chronologically ordered ref of all seen question IDs
  // so rapid rerolls, filter toggles, and level switches NEVER repeat recently shown cards.
  const seenIdsRef = useRef<string[]>([...usedQuestionIds]);
  const usedPunishmentsRef = useRef<number[]>([]);

  useEffect(() => {
    const merged = [...seenIdsRef.current];
    for (const id of usedQuestionIds) {
      if (!merged.includes(id)) {
        merged.push(id);
      }
    }
    seenIdsRef.current = merged;
  }, [usedQuestionIds]);

  const recordSeen = (id: string) => {
    if (!id) return;
    const filtered = seenIdsRef.current.filter((existing) => existing !== id);
    seenIdsRef.current = [...filtered, id];
    onQuestionSeen?.(id);
  };

  const levelLabels: Record<IntensityLevel, string> = {
    love: tr('Enamorarse', 'Fall in Love'),
    mild: tr('Suave', 'Mild'),
    spicy: tr('Picante', 'Spicy'),
    extreme: tr('Extremo', 'Extreme'),
  };

  const depthBlockLabels: Record<1 | 2 | 3, string> = {
    1: tr('Bloque I · Hielo emocional', 'Block I · Emotional icebreaker'),
    2: tr('Bloque II · Confianza', 'Block II · Trust & history'),
    3: tr('Bloque III · Vulnerabilidad', 'Block III · Vulnerability'),
  };

  const categoryLabels: Record<QuestionCategory, string> = {
    classic: tr('Clásico', 'Classic'),
    romantic: tr('Romántico', 'Romantic'),
    party: tr('Fiesta', 'Party'),
    nsfw: tr('Picante +18', 'Spicy +18'),
    custom: tr('Personalizado', 'Custom'),
  };

  const [question, setQuestion] = useState(() =>
    getRandomQuestion(
      level,
      settings.categories,
      usedQuestionIds,
      isGroupRound,
      groupContext?.interactionType,
      customQuestions,
      hiddenQuestionIds
    )
  );

  // Immediately record the initial card shown on mount
  useEffect(() => {
    recordSeen(question.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const animateCardSwap = () => {
    cardSwapAnim.setValue(0.94);
    Animated.spring(cardSwapAnim, {
      toValue: 1,
      tension: 95,
      friction: 9,
      useNativeDriver: true,
    }).start();
  };

  // Stable level change listener: picks a fresh unseen question when level changes in-place
  const currentLevelRef = useRef(level);
  useEffect(() => {
    if (currentLevelRef.current !== level) {
      currentLevelRef.current = level;
      recordSeen(question.id);
      const nextQ = getRandomQuestion(
        level,
        settings.categories,
        seenIdsRef.current,
        isGroupRound,
        groupContext?.interactionType,
        customQuestions,
        hiddenQuestionIds,
        preferredType === 'all' ? undefined : preferredType
      );
      recordSeen(nextQ.id);
      setQuestion(nextQ);
      questionShownAtRef.current = Date.now();
      setIsTimerActive(false);
      setTimeLeft(settings.timerDuration);
      animateCardSwap();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level]);

  const formattedQuestionText = useMemo(() => {
    const localizedText = getLocalizedQuestionText(question, lang);
    if (groupContext && groupContext.pairs && groupContext.pairs.length > 0) {
      return formatQuestionForGroup(localizedText, groupContext, lang);
    }
    return formatQuestionForPair(localizedText, player, targetPlayer, lang);
  }, [question, lang, player, targetPlayer, groupContext]);

  const [showConfetti, setShowConfetti] = useState(true);
  const [timeLeft, setTimeLeft] = useState(settings.timerDuration);
  const [isTimerActive, setIsTimerActive] = useState(false);
  const [showPunishmentModal, setShowPunishmentModal] = useState(false);
  const [currentPunishmentIdx, setCurrentPunishmentIdx] = useState<number>(0);
  const [showShareModal, setShowShareModal] = useState(false);

  // Party punishments when someone refuses a dare / challenge
  const PUNISHMENTS = lang === 'en'
    ? [
        '🥃 Take 1 shot without making a face.',
        '🍸 Take 2 big sips from the drink of the person across from you.',
        '💃 Do a playful 10-second sensual dance in the center.',
        '🤫 Let the person on your right see the last 3 photos in your camera roll.',
        '🍗 Receive a playful spank with full group consent.',
        '🎭 Confess your most embarrassing guilty pleasure out loud.',
        '🔥 Send a fire emoji 🔥 to the last person you texted.',
        '🍹 Pour and serve the next round of drinks for everyone.',
        '💋 Let the group decide who gives you a kiss on the cheek or neck.',
        '🏋️‍♂️ Do 10 squats or push-ups as seductively as you can.',
      ]
    : [
        '🥃 Tomarse 1 shot de licor sin hacer caras.',
        '🍸 Beber 2 sorbos grandes del trago de la persona enfrente.',
        '💃 Hacer un baile sensual de 10 segundos al centro de la ronda.',
        '🤫 Dejar que la persona a tu derecha revise las últimas 3 fotos de tu galería.',
        '🍗 Recibir una nalgadita juguetona con consentimiento del grupo.',
        '🎭 Confesar en voz alta tu gusto culposo más vergonzoso.',
        '🔥 Enviar un emoji de fueguito 🔥 a la última persona con la que hablaste en WhatsApp.',
        '🍹 Servir y preparar la siguiente ronda de tragos para todos.',
        '💋 Dejar que el grupo decida quién te da un beso en la mejilla o cuello.',
        '🏋️‍♂️ Hacer 10 sentadillas o flexiones de forma seductora.',
      ];

  const pickNextPunishmentIndex = () => {
    const total = PUNISHMENTS.length;
    let remaining = Array.from({ length: total }, (_, idx) => idx).filter(
      (idx) => !usedPunishmentsRef.current.includes(idx)
    );
    if (remaining.length === 0) {
      const lastUsed = usedPunishmentsRef.current[usedPunishmentsRef.current.length - 1];
      usedPunishmentsRef.current = lastUsed !== undefined ? [lastUsed] : [];
      remaining = Array.from({ length: total }, (_, idx) => idx).filter((idx) => idx !== lastUsed);
    }
    const chosen = remaining[Math.floor(Math.random() * remaining.length)] ?? 0;
    usedPunishmentsRef.current = [...usedPunishmentsRef.current, chosen];
    return chosen;
  };

  const handleOpenPunishment = () => {
    setCurrentPunishmentIdx(pickNextPunishmentIndex());
    setShowPunishmentModal(true);
    soundManager.playSound('shot');
    if (settings.hapticEnabled) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
  };

  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const timerAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (settings.hapticEnabled) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    soundManager.playSound('winner');

    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 60,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 360,
        useNativeDriver: true,
      }),
    ]).start();

    const confettiTimer = setTimeout(() => setShowConfetti(false), 1800);
    return () => clearTimeout(confettiTimer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isTimerActive) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setIsTimerActive(false);
          if (settings.hapticEnabled) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          }
          soundManager.playSound('complete');
          return 0;
        }

        if (prev <= 10) {
          Animated.sequence([
            Animated.timing(timerAnim, {
              toValue: 1.15,
              duration: 100,
              useNativeDriver: true,
            }),
            Animated.timing(timerAnim, {
              toValue: 1,
              duration: 100,
              useNativeDriver: true,
            }),
          ]).start();

          if (settings.hapticEnabled) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
          soundManager.playSound('countdown');
        }

        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTimerActive]);

  const handleToggleTimer = () => {
    if (timeLeft === 0) {
      setTimeLeft(settings.timerDuration);
      setIsTimerActive(true);
    } else {
      setIsTimerActive((prev) => !prev);
    }
    soundManager.playSound('tap');
  };

  const handleResetTimer = () => {
    setIsTimerActive(false);
    setTimeLeft(settings.timerDuration);
    soundManager.playSound('tap');
  };

  const showTempToast = (msg: string) => {
    setQuickToast(msg);
    setTimeout(() => {
      setQuickToast((prev) => (prev === msg ? null : prev));
    }, 2200);
  };

  const handleRerollQuestion = (overrideType?: 'all' | 'question' | 'dare') => {
    const activeType = overrideType ?? preferredType;
    recordSeen(question.id);
    const nextQ = getRandomQuestion(
      level,
      settings.categories,
      seenIdsRef.current,
      isGroupRound,
      groupContext?.interactionType,
      customQuestions,
      hiddenQuestionIds,
      activeType === 'all' ? undefined : activeType
    );
    recordSeen(nextQ.id);
    setQuestion(nextQ);
    questionShownAtRef.current = Date.now();
    setIsTimerActive(false);
    setTimeLeft(settings.timerDuration);
    animateCardSwap();
    soundManager.playSound('tap');
  };

  const handleSelectPreferredType = (nextType: 'all' | 'question' | 'dare') => {
    if (nextType === preferredType) return;
    setPreferredType(nextType);
    handleRerollQuestion(nextType);
  };

  const handleFavoritePress = () => {
    if (!onToggleFavorite) return;
    const alreadyFav = favoriteQuestionIds.includes(question.id);
    onToggleFavorite(question.id);
    soundManager.playSound('tap');
    showTempToast(
      alreadyFav
        ? tr('Quitado de favoritos', 'Removed from favorites')
        : tr('⭐ Guardado en favoritos', '⭐ Saved to favorites')
    );
  };

  const handleHidePress = () => {
    if (!onHideQuestion) return;
    const nextHidden = [...hiddenQuestionIds, question.id];
    recordSeen(question.id);
    onHideQuestion(question.id);
    const nextQ = getRandomQuestion(
      level,
      settings.categories,
      seenIdsRef.current,
      isGroupRound,
      groupContext?.interactionType,
      customQuestions,
      nextHidden,
      preferredType === 'all' ? undefined : preferredType
    );
    recordSeen(nextQ.id);
    setQuestion(nextQ);
    questionShownAtRef.current = Date.now();
    setIsTimerActive(false);
    setTimeLeft(settings.timerDuration);
    animateCardSwap();
    soundManager.playSound('skip');
    showTempToast(tr('🚫 Reto ocultado del mazo', '🚫 Card hidden from deck'));
  };

  const isFavorite = favoriteQuestionIds.includes(question.id);

  const getElapsedSeconds = () => {
    return Math.max(1, Math.round((Date.now() - questionShownAtRef.current) / 1000));
  };

  const handleComplete = () => {
    recordSeen(question.id);
    soundManager.playSound('complete');
    onComplete(question.id, question.category, false, getElapsedSeconds());
  };

  const handleSkip = () => {
    if (skipCount >= settings.skipLimit) {
      if (settings.hapticEnabled) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
      return;
    }
    recordSeen(question.id);
    soundManager.playSound('skip');
    onSkip(question.id);
  };

  // True-black OLED canvas with only an ultra-subtle top vignette that fades immediately to pure #000000
  const getOledTopVignette = (): readonly [string, string, string] => {
    switch (level) {
      case 'love': return ['#14050E', '#000000', '#000000'];
      case 'mild': return ['#04110B', '#000000', '#000000'];
      case 'spicy': return ['#150406', '#000000', '#000000'];
      case 'extreme': return ['#1C0204', '#000000', '#000000'];
    }
  };

  const getLevelAccent = () => {
    switch (level) {
      case 'love': return '#F472B6';
      case 'mild': return '#34D399';
      case 'spicy': return '#FB7185';
      case 'extreme': return theme.colors.primary;
    }
  };

  const getLevelBorderTint = () => {
    switch (level) {
      case 'love': return 'rgba(244, 114, 182, 0.34)';
      case 'mild': return 'rgba(52, 211, 153, 0.28)';
      case 'spicy': return 'rgba(251, 113, 133, 0.32)';
      case 'extreme': return 'rgba(229, 9, 20, 0.42)';
    }
  };

  const getLevelEmoji = () => {
    switch (level) {
      case 'love': return '💞';
      case 'mild': return '🌶️';
      case 'spicy': return '🌶️🌶️';
      case 'extreme': return '🌶️🌶️🌶️';
    }
  };

  const getTimerColor = () => {
    if (timeLeft > 30) return '#FFFFFF';
    if (timeLeft > 10) return '#FF4D5A';
    return '#E50914';
  };

  const canSkip = skipCount < settings.skipLimit;
  const levelAccent = getLevelAccent();
  const timerProgress = settings.timerDuration > 0 ? Math.max(0, Math.min(1, timeLeft / settings.timerDuration)) : 0;

  // Web desktop keyboard shortcuts for snappy party control
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    if (showPunishmentModal || showScoreboard || showShareModal) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleComplete();
      } else if (e.key === 'ArrowLeft' && canSkip) {
        e.preventDefault();
        handleSkip();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleRerollQuestion();
      } else if (e.code === 'Space') {
        e.preventDefault();
        handleToggleTimer();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showPunishmentModal, showScoreboard, showShareModal, canSkip, question.id, timeLeft, isTimerActive]);

  const handleSwipeComplete = () => handleComplete();
  const handleSwipeSkip = () => {
    if (canSkip) handleSkip();
  };

  const renderDotGlyph = (p: Player, fallback: string) => {
    if (p.id >= 1001 && p.id <= 1010) {
      return p.id === 1010 ? '0' : `${p.id - 1000}`;
    }
    return p.gender === 'female' ? '♀' : p.gender === 'male' ? '♂' : fallback;
  };

  return (
    <SwipeGesture
      onSwipeRight={handleSwipeComplete}
      onSwipeLeft={handleSwipeSkip}
      enableRightSwipe={true}
      enableLeftSwipe={canSkip}
    >
      <View style={styles.container}>
        <OpticAmbientGlow color={OPTIC_TONES[level].glow} intensity={0.24} showBottom={true} />
        {showConfetti && <ConfettiEffect colors={[player.color, '#FFFFFF', levelAccent]} />}

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={[
              styles.content,
              {
                opacity: fadeAnim,
                transform: [{ scale: scaleAnim }],
              },
            ]}
          >
            {/* Clean Transparent Top Utility Row */}
            <View style={styles.topUtilityBar}>
              <View style={styles.topUtilityLeft}>
                {onToggleSound && (
                  <TouchableOpacity
                    style={styles.transparentUtilityBtn}
                    onPress={onToggleSound}
                    accessibilityRole="button"
                    accessibilityLabel={soundEnabled ? tr('Silenciar audio', 'Mute audio') : tr('Activar audio', 'Unmute audio')}
                  >
                    <ModernIcon
                      name={soundEnabled ? 'volume-on' : 'volume-off'}
                      size={19}
                      color={soundEnabled ? '#E4E4E7' : '#FF4D5A'}
                    />
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={styles.transparentUtilityBtn}
                  onPress={() => setShowScoreboard(true)}
                  accessibilityRole="button"
                  accessibilityLabel={tr('Ver marcador en vivo', 'View live scoreboard')}
                >
                  <ModernIcon
                    name="trophy"
                    size={18}
                    color={sessionRoundCount > 0 ? '#FFFFFF' : '#A1A1AA'}
                  />
                  {sessionRoundCount > 0 && (
                    <Text style={styles.utilityChipText}>{sessionRoundCount}</Text>
                  )}
                </TouchableOpacity>
              </View>

              <View style={styles.topUtilityRight}>
                {onToggleFavorite && (
                  <TouchableOpacity
                    style={styles.transparentUtilityBtn}
                    onPress={handleFavoritePress}
                    accessibilityRole="button"
                    accessibilityLabel={isFavorite ? tr('Quitar de favoritos', 'Remove favorite') : tr('Marcar como favorito', 'Save favorite')}
                  >
                    <ModernIcon
                      name={isFavorite ? 'star-filled' : 'star'}
                      size={18}
                      color={isFavorite ? '#FACC15' : '#A1A1AA'}
                    />
                    {!isCompact && (
                      <Text style={[styles.utilityChipText, isFavorite && { color: '#FACC15' }]}>
                        {isFavorite ? tr('Guardado', 'Saved') : tr('Guardar', 'Save')}
                      </Text>
                    )}
                  </TouchableOpacity>
                )}
                {onHideQuestion && (
                  <TouchableOpacity
                    style={styles.transparentUtilityBtn}
                    onPress={handleHidePress}
                    accessibilityRole="button"
                    accessibilityLabel={tr('Ocultar este reto', 'Hide this card')}
                  >
                    <ModernIcon name="eye-off" size={18} color="#A1A1AA" />
                    {!isCompact && (
                      <Text style={styles.utilityChipText}>{tr('Ocultar', 'Hide')}</Text>
                    )}
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {quickToast && (
              <View style={styles.quickToastBanner}>
                <Text style={styles.quickToastText}>{quickToast}</Text>
              </View>
            )}

            {/* Winner / Pair / Group Spotlight */}
            <View style={styles.winnerSection}>
              {isGroupRound && groupContext ? (
                <View style={styles.groupContainer}>
                  <Text style={[styles.groupBannerText, { color: levelAccent }]}>
                    {groupContext.title || (groupContext.totalPlayers === 4
                      ? tr('DUELO DE PAREJAS · 2VS2', 'COUPLES DUEL · 2VS2')
                      : tr(`DINÁMICA GRUPAL · ${groupContext.totalPlayers} JUGADORES`, `GROUP ROUND · ${groupContext.totalPlayers} PLAYERS`))}
                  </Text>

                  {groupContext.targetDescription ? (
                    <Text style={styles.groupSubDescription}>{groupContext.targetDescription}</Text>
                  ) : null}

                  {groupContext.interactionType === 'all_vs_one' ? (
                    <View style={styles.allVsOneRow}>
                      <View style={styles.soloHighlightCard}>
                        <Text style={styles.soloHighlightLabel}>{tr('EN EL BLANCO', 'SPOTLIGHT')}</Text>
                        <View style={[styles.groupDotLarge, { backgroundColor: (groupContext.soloPlayer || player).color }]}>
                          <Text style={styles.groupDotNumberLarge}>
                            {renderDotGlyph(groupContext.soloPlayer || player, '1')}
                          </Text>
                        </View>
                        <Text style={styles.soloName}>
                          {(groupContext.soloPlayer || player).name ||
                            ((groupContext.soloPlayer || player).gender === 'female'
                              ? tr('Ella', 'Her')
                              : (groupContext.soloPlayer || player).gender === 'male'
                              ? tr('Él', 'Him')
                              : tr('Elegido', 'Chosen'))}
                        </Text>
                      </View>

                      <View style={styles.groupVsContainer}>
                        <Text style={styles.groupVsSub}>VS</Text>
                      </View>

                      <View style={styles.groupTeamCard}>
                        <Text style={styles.groupTeamLabel}>
                          {tr(
                            `EL GRUPO (${groupContext.groupMembers?.length || groupContext.totalPlayers - 1})`,
                            `THE GROUP (${groupContext.groupMembers?.length || groupContext.totalPlayers - 1})`
                          )}
                        </Text>
                        <View style={styles.groupTeamDots}>
                          {(groupContext.groupMembers || [targetPlayer]).filter(Boolean).map((member, mIdx) => (
                            <View key={member!.id || mIdx} style={[styles.groupDotSmall, { backgroundColor: member!.color }]}>
                              <Text style={styles.groupDotNumberSmall}>
                                {renderDotGlyph(member!, `${mIdx + 1}`)}
                              </Text>
                            </View>
                          ))}
                        </View>
                        <Text style={styles.groupTeamRole}>{tr('Jueces del reto', 'Challenge judges')}</Text>
                      </View>
                    </View>
                  ) : groupContext.interactionType === 'single_pair' && groupContext.pairs.length > 0 ? (
                    <View style={styles.singlePairCenterRow}>
                      <View style={styles.singlePairCard}>
                        <View style={styles.pairDots}>
                          <View style={[styles.groupDotLarge, { backgroundColor: groupContext.pairs[0].player1.color }]}>
                            <Text style={styles.groupDotNumberLarge}>
                              {renderDotGlyph(groupContext.pairs[0].player1, '1A')}
                            </Text>
                          </View>
                          <Text style={styles.singlePairHeart}>♥</Text>
                          <View style={[styles.groupDotLarge, { backgroundColor: groupContext.pairs[0].player2.color }]}>
                            <Text style={styles.groupDotNumberLarge}>
                              {renderDotGlyph(groupContext.pairs[0].player2, '1B')}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.singlePairCardTitle}>
                          {groupContext.pairs[0].player1.name && groupContext.pairs[0].player2.name
                            ? `${groupContext.pairs[0].player1.name} ${tr('y', '&')} ${groupContext.pairs[0].player2.name}`
                            : tr('Pareja Protagonista', 'Featured Pair')}
                        </Text>
                      </View>
                    </View>
                  ) : groupContext.interactionType === 'cross_couples' && groupContext.pairs.length >= 2 ? (
                    <View style={styles.crossCouplesRow}>
                      <View style={styles.pairBox}>
                        <Text style={styles.pairBoxTitle}>{tr('De Pareja 1', 'From Pair 1')}</Text>
                        <View style={[styles.groupDot, { backgroundColor: groupContext.pairs[0].player1.color }]}>
                          <Text style={styles.groupDotNumber}>{renderDotGlyph(groupContext.pairs[0].player1, '1')}</Text>
                        </View>
                      </View>

                      <View style={styles.groupVsContainer}>
                        <Text style={styles.groupVsSub}>{tr('CRUCE', 'CROSS')}</Text>
                      </View>

                      <View style={styles.pairBox}>
                        <Text style={styles.pairBoxTitle}>{tr('De Pareja 2', 'From Pair 2')}</Text>
                        <View style={[styles.groupDot, { backgroundColor: groupContext.pairs[1].player2.color }]}>
                          <Text style={styles.groupDotNumber}>{renderDotGlyph(groupContext.pairs[1].player2, '2')}</Text>
                        </View>
                      </View>
                    </View>
                  ) : (
                    <View style={styles.pairsRow}>
                      {groupContext.pairs.map((pair, pIdx) => (
                        <React.Fragment key={pair.pairIndex}>
                          <View style={styles.pairBox}>
                            <Text style={styles.pairBoxTitle}>
                              {tr(`Pareja ${pair.pairIndex}`, `Pair ${pair.pairIndex}`)}
                            </Text>
                            <View style={styles.pairDots}>
                              <View style={[styles.groupDot, { backgroundColor: pair.player1.color }]}>
                                <Text style={styles.groupDotNumber}>
                                  {renderDotGlyph(pair.player1, `${pair.pairIndex}A`)}
                                </Text>
                              </View>
                              <Text style={styles.pairPlus}>+</Text>
                              <View style={[styles.groupDot, { backgroundColor: pair.player2.color }]}>
                                <Text style={styles.groupDotNumber}>
                                  {renderDotGlyph(pair.player2, `${pair.pairIndex}B`)}
                                </Text>
                              </View>
                            </View>
                          </View>
                          {pIdx < groupContext.pairs.length - 1 && (
                            <View style={styles.groupVsContainer}>
                              <Text style={styles.groupVsSub}>VS</Text>
                            </View>
                          )}
                        </React.Fragment>
                      ))}
                    </View>
                  )}
                </View>
              ) : targetPlayer ? (
                <View style={styles.pairHeaderContainer}>
                  <View style={styles.pairPlayerCard}>
                    <View style={[styles.winnerDot, { backgroundColor: player.color }]}>
                      <Text style={styles.pairDotNumber}>{renderDotGlyph(player, '1')}</Text>
                    </View>
                    <Text style={styles.pairRoleTitle}>
                      {player.name || (player.gender === 'female' ? tr('Ella', 'Her') : player.gender === 'male' ? tr('Él', 'Him') : tr('Jugador 1', 'Player 1'))}
                    </Text>
                    <Text style={styles.pairRoleSubtext}>
                      {question.type === 'dare' ? tr('Realiza', 'Performs') : tr('Pregunta', 'Asks')}
                    </Text>
                  </View>

                  <View style={styles.pairArrowContainer}>
                    <Text style={styles.pairArrow}>→</Text>
                    <Text style={styles.pairArrowLabel}>{tr('hacia', 'to')}</Text>
                  </View>

                  <View style={styles.pairPlayerCard}>
                    <View style={[styles.winnerDot, { backgroundColor: targetPlayer.color }]}>
                      <Text style={styles.pairDotNumber}>{renderDotGlyph(targetPlayer, '2')}</Text>
                    </View>
                    <Text style={styles.pairRoleTitle}>
                      {targetPlayer.name || (targetPlayer.gender === 'female' ? tr('Ella', 'Her') : targetPlayer.gender === 'male' ? tr('Él', 'Him') : tr('Jugador 2', 'Player 2'))}
                    </Text>
                    <Text style={styles.pairRoleSubtext}>
                      {question.type === 'dare' ? tr('Recibe', 'Receives') : tr('Responde', 'Answers')}
                    </Text>
                  </View>
                </View>
              ) : (
                <View style={styles.soloWinnerRow}>
                  <View style={[styles.winnerDot, { backgroundColor: player.color }]}>
                    <View style={styles.winnerDotInner} />
                  </View>
                  <Text style={styles.winnerLabel}>
                    {player.name || tr('Jugador Seleccionado', 'Selected Player')}
                  </Text>
                </View>
              )}
            </View>

            {/* Unboxed Metadata Line */}
            <Text style={styles.metadataText}>
              {getLevelEmoji()} {levelLabels[level].toUpperCase()}
              {level === 'love' && question.depthBlock
                ? `  ·  ${depthBlockLabels[question.depthBlock]}`
                : `  ·  ${categoryLabels[question.category] || question.category}`}
            </Text>

            {/* Segmented Truth / Dare Filter */}
            <View style={styles.typeSwitcherRow}>
              {([
                { id: 'all', label: tr('Aleatorio', 'Random') },
                { id: 'question', label: level === 'love' ? tr('Preguntas', 'Questions') : tr('Verdad', 'Truth') },
                { id: 'dare', label: level === 'love' ? tr('Conexión', 'Connection') : tr('Reto', 'Dare') },
              ] as const).map((opt) => {
                const active = preferredType === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id}
                    style={[
                      styles.typeSwitchBtn,
                      active && {
                        backgroundColor: level === 'love' ? '#BE185D' : theme.colors.primary,
                      },
                    ]}
                    onPress={() => handleSelectPreferredType(opt.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text style={[styles.typeSwitchText, active && styles.typeSwitchTextActive]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Active Countdown Timer with Progress Bar */}
            {(isTimerActive || timeLeft < settings.timerDuration) && (
              <Animated.View style={[styles.timerContainer, { transform: [{ scale: timerAnim }] }]}>
                <View style={styles.timerTopRow}>
                  <View style={styles.timerValueGroup}>
                    <ModernIcon name="clock" size={18} color={getTimerColor()} />
                    <Text style={[styles.timerText, { color: getTimerColor() }]}>{timeLeft}s</Text>
                  </View>
                  <View style={styles.timerInlineActions}>
                    <TouchableOpacity
                      onPress={handleToggleTimer}
                      style={styles.timerMiniBtn}
                      accessibilityRole="button"
                      accessibilityLabel={isTimerActive ? tr('Pausar temporizador', 'Pause timer') : tr('Reanudar temporizador', 'Resume timer')}
                    >
                      <ModernIcon name={isTimerActive ? 'pause' : 'play'} size={13} color="#FFFFFF" />
                      <Text style={styles.timerMiniBtnText}>
                        {isTimerActive ? tr('Pausar', 'Pause') : tr('Seguir', 'Resume')}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={handleResetTimer}
                      style={styles.timerMiniBtn}
                      accessibilityRole="button"
                      accessibilityLabel={tr('Reiniciar temporizador', 'Reset timer')}
                    >
                      <ModernIcon name="refresh" size={13} color="#A1A1AA" />
                    </TouchableOpacity>
                  </View>
                </View>
                <View style={styles.timerTrack}>
                  <View
                    style={[
                      styles.timerFill,
                      {
                        width: `${Math.round(timerProgress * 100)}%`,
                        backgroundColor: getTimerColor(),
                      },
                    ]}
                  />
                </View>
              </Animated.View>
            )}

            {/* Dominant Luminous Optic Mesh Question Card */}
            <Animated.View
              style={[
                styles.questionCardWrap,
                {
                  transform: [{ scale: cardSwapAnim }],
                },
              ]}
            >
              <OpticMeshCard tone={level} contentStyle={[styles.questionCardInner, isCompact && styles.questionCardInnerCompact]}>
                <View style={styles.questionCardHeaderRow}>
                  <Text style={[styles.questionType, { color: OPTIC_TONES[level].accent }]}>
                    {level === 'love'
                      ? question.type === 'dare'
                        ? tr('DINÁMICA DE CONEXIÓN', 'CONNECTION ACTIVITY')
                        : tr('PREGUNTA PARA ENAMORARSE', 'FALL IN LOVE QUESTION')
                      : question.type === 'dare'
                      ? tr('RETO', 'DARE')
                      : tr('VERDAD · PREGUNTA', 'TRUTH · QUESTION')}
                  </Text>
                  <Text style={styles.questionDegree}>{OPTIC_TONES[level].degree}</Text>
                </View>

                <Text style={[styles.questionText, isCompact && styles.questionTextCompact]}>
                  {formattedQuestionText}
                </Text>

                {/* Inline quick controls inside card footer */}
                <View style={styles.cardFooterControls}>
                  {!isTimerActive && timeLeft === settings.timerDuration && (
                    <AccessibleTouchable
                      style={styles.inlineCardBtn}
                      onPress={handleToggleTimer}
                      accessibilityLabel={tr('Iniciar cronómetro', 'Start timer')}
                      accessibilityHint={tr(`Iniciar cuenta regresiva de ${settings.timerDuration} segundos`, `Start a ${settings.timerDuration}-second countdown`)}
                      accessibilityRole="button"
                    >
                      <ModernIcon name="clock" size={14} color="#E4E4E7" />
                      <Text style={styles.inlineCardBtnText}>{settings.timerDuration}s</Text>
                    </AccessibleTouchable>
                  )}
                  <AccessibleTouchable
                    style={styles.inlineCardBtn}
                    onPress={() => handleRerollQuestion()}
                    accessibilityLabel={tr('Otro reto del mismo nivel', 'Another prompt at the same level')}
                    accessibilityHint={tr('Cambia el reto actual por uno nuevo del mismo nivel', 'Swap the current card for another one')}
                    accessibilityRole="button"
                  >
                    <ModernIcon name="refresh" size={14} color="#E4E4E7" />
                    <Text style={styles.inlineCardBtnText}>{tr('Otro', 'Swap')}</Text>
                  </AccessibleTouchable>
                  <AccessibleTouchable
                    style={styles.inlineCardBtn}
                    onPress={() => setShowShareModal(true)}
                    accessibilityLabel={tr('Compartir reto', 'Share card')}
                    accessibilityRole="button"
                  >
                    <ModernIcon name="share" size={14} color="#E4E4E7" />
                    <Text style={styles.inlineCardBtnText}>{tr('Compartir', 'Share')}</Text>
                  </AccessibleTouchable>
                </View>
              </OpticMeshCard>
            </Animated.View>

            {/* Intensity Stepper + Penalty Row */}
            <View style={styles.controlsGrid}>
              <AccessibleTouchable
                style={[styles.obsidianBtn, !canLevelDown && styles.obsidianBtnDisabled]}
                onPress={canLevelDown ? onChangeLevelDown : undefined}
                accessibilityLabel={tr('Hacer más suave', 'Dial it down')}
                accessibilityRole="button"
                accessibilityState={{ disabled: !canLevelDown }}
              >
                <ModernIcon name="arrow-down" size={14} color={canLevelDown ? '#E4E4E7' : '#71717A'} />
                <Text style={[styles.obsidianBtnText, !canLevelDown && styles.obsidianBtnTextDisabled]}>
                  {tr('Más suave', 'Softer')}
                </Text>
              </AccessibleTouchable>

              <AccessibleTouchable
                style={[styles.obsidianBtn, !canLevelUp && styles.obsidianBtnDisabled]}
                onPress={canLevelUp ? onChangeLevelUp : undefined}
                accessibilityLabel={tr('Hacer más picante', 'Turn up heat')}
                accessibilityRole="button"
                accessibilityState={{ disabled: !canLevelUp }}
              >
                <ModernIcon name="arrow-up" size={14} color={canLevelUp ? '#E4E4E7' : '#71717A'} />
                <Text style={[styles.obsidianBtnText, !canLevelUp && styles.obsidianBtnTextDisabled]}>
                  {tr('Más picante', 'Hotter')}
                </Text>
              </AccessibleTouchable>
            </View>

            <AccessibleTouchable
              style={styles.punishmentButton}
              onPress={handleOpenPunishment}
              accessibilityLabel={tr('Castigo o Shot si alguien se acobarda', 'Penalty or Shot if someone chickens out')}
              accessibilityRole="button"
            >
              <ModernIcon name="glass" size={15} color="#FF6B74" />
              <Text style={styles.punishmentButtonText}>
                {tr('¿Se acobardó? Ver castigo / shot', 'Chickened out? View penalty / shot')}
              </Text>
            </AccessibleTouchable>

            {/* Primary Bottom Action Bar */}
            <View style={styles.actionButtons}>
              <AccessibleTouchable
                style={[styles.skipButton, !canSkip && styles.skipButtonDisabled]}
                onPress={handleSkip}
                accessibilityLabel={tr(`Saltar reto. Quedan ${settings.skipLimit - skipCount} cambios`, `Skip card. ${settings.skipLimit - skipCount} left`)}
                accessibilityRole="button"
                accessibilityState={{ disabled: !canSkip }}
              >
                <Text style={[styles.skipButtonText, !canSkip && styles.skipButtonTextDisabled]}>
                  {tr('Pasar', 'Skip')} ({settings.skipLimit - skipCount})
                </Text>
              </AccessibleTouchable>

              <AccessibleTouchable
                style={[
                  styles.completeButton,
                  { backgroundColor: level === 'love' ? '#DB2777' : theme.colors.primary },
                ]}
                onPress={handleComplete}
                accessibilityLabel={tr('Completar reto', 'Complete round')}
                accessibilityRole="button"
              >
                <Text style={styles.completeButtonText}>
                  {timeLeft === 0 ? tr('¡Tiempo Cumplido!', "Time's Up!") : tr('¡Completado!', 'Done!')}
                </Text>
                <ModernIcon name="arrow-right" size={17} color="#FFFFFF" />
              </AccessibleTouchable>
            </View>

            <Text style={styles.swipeHintText}>
              {canSkip
                ? tr('← Desliza para pasar  ·  Desliza para completar →', '← Swipe to skip  ·  Swipe to complete →')
                : tr('Desliza a la derecha para completar →', 'Swipe right to complete →')}
            </Text>
          </Animated.View>
        </ScrollView>

        {/* OLED Punishment / Shot Modal */}
        <Modal
          visible={showPunishmentModal}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowPunishmentModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.punishmentCard}>
              <Text style={styles.punishmentTitle}>{tr('CASTIGO · SHOT', 'PENALTY · SHOT')}</Text>
              <Text style={styles.punishmentSubtitle}>
                {tr('Por no cumplir el reto, toca pagar penitencia:', 'Refused the challenge? Time to pay the penalty:')}
              </Text>
              <View style={styles.punishmentBox}>
                <Text style={styles.punishmentText}>{PUNISHMENTS[currentPunishmentIdx] || PUNISHMENTS[0]}</Text>
              </View>
              <View style={styles.punishmentActions}>
                <TouchableOpacity
                  style={styles.anotherPunishmentBtn}
                  onPress={() => {
                    setCurrentPunishmentIdx(pickNextPunishmentIndex());
                    soundManager.playSound('shot');
                  }}
                >
                  <Text style={styles.anotherPunishmentBtnText}>{tr('↻ Otro', '↻ Another')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.acceptPunishmentBtn, { backgroundColor: theme.colors.primary }]}
                  onPress={() => {
                    recordSeen(question.id);
                    setShowPunishmentModal(false);
                    soundManager.playSound('complete');
                    onComplete(question.id, question.category, true, getElapsedSeconds());
                  }}
                >
                  <Text style={styles.acceptPunishmentBtnText}>{tr('Cumplido 🥃', 'Done 🥃')}</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                style={styles.modalDismissLink}
                onPress={() => setShowPunishmentModal(false)}
              >
                <Text style={styles.modalDismissText}>{tr('Volver al reto', 'Back to card')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* Live Party Scoreboard Modal */}
        <PartyScoreboardModal
          visible={showScoreboard}
          scores={sessionScores}
          roundCount={sessionRoundCount}
          onClose={() => setShowScoreboard(false)}
          onResetSession={() => onResetSessionScores?.()}
        />

        {/* Share Card Modal */}
        {showShareModal && (
          <ShareCard
            title="Kinky Finger Picker"
            subtitle={formattedQuestionText}
            emoji={getLevelEmoji()}
            stats={{ level }}
            onShareSuccess={onShareSuccess}
            onClose={() => setShowShareModal(false)}
          />
        )}
      </View>
    </SwipeGesture>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  scrollView: {
    flex: 1,
    width: '100%',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 44,
    paddingBottom: 32,
    paddingHorizontal: 20,
  },
  content: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  topUtilityBar: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    gap: 8,
  },
  topUtilityLeft: {
    flexDirection: 'row',
    gap: 8,
  },
  topUtilityRight: {
    flexDirection: 'row',
    gap: 8,
  },
  transparentUtilityBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 8,
    backgroundColor: 'transparent',
  },
  utilityChipText: {
    color: '#D4D4D8',
    fontSize: 12.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  quickToastBanner: {
    backgroundColor: '#0B0B0E',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    marginBottom: 14,
  },
  quickToastText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  winnerSection: {
    alignItems: 'center',
    marginBottom: 18,
    width: '100%',
  },
  soloWinnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  winnerLabel: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  winnerDot: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.9)',
  },
  winnerDotInner: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  groupContainer: {
    alignItems: 'center',
    backgroundColor: '#0B0B0E',
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    width: '100%',
  },
  groupBannerText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
    marginBottom: 8,
    textAlign: 'center',
  },
  groupSubDescription: {
    color: '#A1A1AA',
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
    marginBottom: 12,
  },
  allVsOneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  soloHighlightCard: {
    alignItems: 'center',
    backgroundColor: '#121216',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(229, 9, 20, 0.45)',
  },
  soloHighlightLabel: {
    color: '#FF4D5A',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
    marginBottom: 6,
  },
  soloName: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 6,
  },
  groupDotLarge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  groupDotNumberLarge: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  groupTeamCard: {
    alignItems: 'center',
    backgroundColor: '#121216',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  groupTeamLabel: {
    color: '#E4E4E7',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  groupTeamDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    maxWidth: 160,
    justifyContent: 'center',
  },
  groupDotSmall: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  groupDotNumberSmall: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  groupTeamRole: {
    color: '#A1A1AA',
    fontSize: 11,
    marginTop: 6,
  },
  groupVsContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  groupVsSub: {
    color: '#71717A',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  singlePairCenterRow: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  singlePairCard: {
    alignItems: 'center',
    gap: 8,
  },
  singlePairHeart: {
    color: '#E50914',
    fontSize: 18,
    marginHorizontal: 8,
  },
  singlePairCardTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  crossCouplesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  pairsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  pairBox: {
    alignItems: 'center',
    backgroundColor: '#121216',
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  pairBoxTitle: {
    color: '#A1A1AA',
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  pairDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  groupDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  groupDotNumber: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  pairPlus: {
    color: '#71717A',
    fontSize: 13,
    fontWeight: '700',
    marginHorizontal: 2,
  },
  pairHeaderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    backgroundColor: '#0B0B0E',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 20,
    width: '100%',
  },
  pairPlayerCard: {
    alignItems: 'center',
    flex: 1,
  },
  pairDotNumber: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },
  pairRoleTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 6,
  },
  pairRoleSubtext: {
    color: '#A1A1AA',
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  pairArrowContainer: {
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  pairArrow: {
    color: '#A1A1AA',
    fontSize: 20,
    fontWeight: '600',
  },
  pairArrowLabel: {
    color: '#71717A',
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  metadataText: {
    color: '#A1A1AA',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.1,
    textAlign: 'center',
    marginBottom: 14,
  },
  typeSwitcherRow: {
    flexDirection: 'row',
    backgroundColor: '#0B0B0E',
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    marginBottom: 18,
    width: '100%',
  },
  typeSwitchBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeSwitchText: {
    color: '#A1A1AA',
    fontSize: 13,
    fontWeight: '600',
  },
  typeSwitchTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  timerContainer: {
    backgroundColor: '#0B0B0E',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 11,
    marginBottom: 14,
    width: '100%',
    gap: 10,
  },
  timerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timerValueGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timerText: {
    fontSize: 24,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  timerInlineActions: {
    flexDirection: 'row',
    gap: 8,
  },
  timerMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#16161C',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    minHeight: 34,
  },
  timerMiniBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  timerTrack: {
    width: '100%',
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  timerFill: {
    height: '100%',
    borderRadius: 2,
  },
  questionCardWrap: {
    width: '100%',
    marginBottom: 16,
  },
  questionCardInner: {
    paddingHorizontal: 24,
    paddingTop: 22,
    paddingBottom: 20,
  },
  questionCardInnerCompact: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 16,
  },
  questionCardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  questionType: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  questionDegree: {
    fontSize: 28,
    fontWeight: '200',
    color: 'rgba(255, 255, 255, 0.86)',
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  questionText: {
    fontSize: 23,
    lineHeight: 33,
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: '700',
    letterSpacing: -0.3,
    marginBottom: 24,
  },
  questionTextCompact: {
    fontSize: 20,
    lineHeight: 29,
    marginBottom: 20,
  },
  cardFooterControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  inlineCardBtn: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: 'transparent',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inlineCardBtnText: {
    color: '#E4E4E7',
    fontSize: 12.5,
    fontWeight: '700',
  },
  controlsGrid: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginBottom: 10,
  },
  obsidianBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    backgroundColor: '#0B0B0E',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  obsidianBtnDisabled: {
    opacity: 0.35,
  },
  obsidianBtnText: {
    color: '#E4E4E7',
    fontSize: 13,
    fontWeight: '700',
  },
  obsidianBtnTextDisabled: {
    color: '#71717A',
  },
  punishmentButton: {
    width: '100%',
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#0B0B0E',
    borderWidth: 1,
    borderColor: 'rgba(229, 9, 20, 0.32)',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    minHeight: 44,
  },
  punishmentButtonText: {
    color: '#FF6B74',
    fontSize: 13,
    fontWeight: '700',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  skipButton: {
    flex: 1,
    backgroundColor: '#0B0B0E',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 54,
  },
  skipButtonDisabled: {
    opacity: 0.35,
  },
  skipButtonText: {
    color: '#E4E4E7',
    fontSize: 15,
    fontWeight: '700',
  },
  skipButtonTextDisabled: {
    color: '#71717A',
  },
  completeButton: {
    flex: 2,
    flexDirection: 'row',
    gap: 8,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 54,
  },
  completeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  swipeHintText: {
    marginTop: 14,
    color: '#52525B',
    fontSize: 11.5,
    fontWeight: '600',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  punishmentCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#0B0B0E',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(229, 9, 20, 0.35)',
    alignItems: 'center',
  },
  punishmentTitle: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.6,
    color: '#FF4D5A',
    marginBottom: 8,
  },
  punishmentSubtitle: {
    fontSize: 14,
    color: '#A1A1AA',
    textAlign: 'center',
    marginBottom: 18,
  },
  punishmentBox: {
    width: '100%',
    backgroundColor: '#121216',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: 20,
  },
  punishmentText: {
    fontSize: 18,
    lineHeight: 26,
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: '700',
  },
  punishmentActions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  anotherPunishmentBtn: {
    flex: 1,
    backgroundColor: '#16161C',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  anotherPunishmentBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  acceptPunishmentBtn: {
    flex: 1.5,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  acceptPunishmentBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  modalDismissLink: {
    marginTop: 14,
    paddingVertical: 6,
  },
  modalDismissText: {
    color: '#A1A1AA',
    fontSize: 13,
    fontWeight: '600',
  },
});
