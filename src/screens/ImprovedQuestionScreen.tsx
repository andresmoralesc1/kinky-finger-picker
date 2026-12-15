import React, { useEffect, useRef, useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Modal, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Player, IntensityLevel, Question, QuestionCategory, Settings, GameMode, GroupInteractionContext, SessionScoreEntry } from '../types';
import { getRandomQuestion, formatQuestionForPair, formatQuestionForGroup } from '../data/questions';
import ConfettiEffect from '../components/ConfettiEffect';
import { soundManager } from '../utils/sounds';
import { useTheme } from '../context/ThemeContext';
import AccessibleTouchable from '../components/AccessibleTouchable';
import { SwipeGesture } from '../components/SwipeGesture';
import ShareCard from '../components/ShareCard';
import PartyScoreboardModal from '../components/PartyScoreboardModal';

const LEVEL_LABELS: Record<IntensityLevel, string> = {
  love: 'Enamorarse',
  mild: 'Suave',
  spicy: 'Picante',
  extreme: 'Extremo',
};

const DEPTH_BLOCK_LABELS: Record<1 | 2 | 3, string> = {
  1: 'Bloque I · Hielo emocional',
  2: 'Bloque II · Confianza',
  3: 'Bloque III · Vulnerabilidad',
};

const CATEGORY_LABELS: Record<QuestionCategory, string> = {
  classic: 'Clásico',
  romantic: 'Romántico',
  party: 'Fiesta',
  nsfw: 'Picante +18',
  custom: 'Personalizado',
};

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
  const isGroupRound = Boolean(groupContext && groupContext.pairs && groupContext.pairs.length > 0);
  const [showScoreboard, setShowScoreboard] = useState(false);
  const [quickToast, setQuickToast] = useState<string | null>(null);
  const [preferredType, setPreferredType] = useState<'all' | 'question' | 'dare'>('all');
  const questionShownAtRef = useRef<number>(Date.now());
  const cardSwapAnim = useRef(new Animated.Value(1)).current;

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

  const animateCardSwap = () => {
    cardSwapAnim.setValue(0.92);
    Animated.spring(cardSwapAnim, {
      toValue: 1,
      tension: 90,
      friction: 9,
      useNativeDriver: true,
    }).start();
  };

  // Stable level change listener: picks a fresh question in-place when levelUp or levelDown is clicked
  const currentLevelRef = useRef(level);
  useEffect(() => {
    if (currentLevelRef.current !== level) {
      currentLevelRef.current = level;
      setQuestion(
        getRandomQuestion(
          level,
          settings.categories,
          [...usedQuestionIds, question.id],
          isGroupRound,
          groupContext?.interactionType,
          customQuestions,
          hiddenQuestionIds,
          preferredType === 'all' ? undefined : preferredType
        )
      );
      questionShownAtRef.current = Date.now();
      setIsTimerActive(false);
      setTimeLeft(settings.timerDuration);
      animateCardSwap();
    }
  }, [level, settings.categories, settings.timerDuration, usedQuestionIds, isGroupRound, groupContext?.interactionType, customQuestions, hiddenQuestionIds, question.id, preferredType]);

  const formattedQuestionText = useMemo(() => {
    if (groupContext && groupContext.pairs && groupContext.pairs.length > 0) {
      return formatQuestionForGroup(question.text, groupContext);
    }
    return formatQuestionForPair(question.text, player, targetPlayer);
  }, [question.text, player, targetPlayer, groupContext]);

  const [showConfetti, setShowConfetti] = useState(true);
  const [timeLeft, setTimeLeft] = useState(settings.timerDuration);
  const [isTimerActive, setIsTimerActive] = useState(false);
  const [showPunishmentModal, setShowPunishmentModal] = useState(false);
  const [currentPunishment, setCurrentPunishment] = useState('');
  const [showShareModal, setShowShareModal] = useState(false);

  // Party punishments when someone refuses a dare / challenge
  const PUNISHMENTS = [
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

  const handleOpenPunishment = () => {
    const randomPunishment = PUNISHMENTS[Math.floor(Math.random() * PUNISHMENTS.length)];
    setCurrentPunishment(randomPunishment);
    setShowPunishmentModal(true);
    soundManager.playSound('shot');
    if (settings.hapticEnabled) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
  };

  const scaleAnim = useRef(new Animated.Value(0)).current;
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
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();

    // Hide confetti after 2 seconds
    const confettiTimer = setTimeout(() => setShowConfetti(false), 2000);
    return () => clearTimeout(confettiTimer);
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

        // Pulse animation when time is running low
        if (prev <= 10) {
          Animated.sequence([
            Animated.timing(timerAnim, {
              toValue: 1.2,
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
  }, [isTimerActive]);

  const handleToggleTimer = () => {
    if (timeLeft === 0) {
      setTimeLeft(settings.timerDuration);
      setIsTimerActive(true);
    } else {
      setIsTimerActive(prev => !prev);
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
      setQuickToast(prev => (prev === msg ? null : prev));
    }, 2200);
  };

  const handleRerollQuestion = (overrideType?: 'all' | 'question' | 'dare') => {
    const activeType = overrideType ?? preferredType;
    const nextQ = getRandomQuestion(
      level,
      settings.categories,
      [...usedQuestionIds, question.id],
      isGroupRound,
      groupContext?.interactionType,
      customQuestions,
      hiddenQuestionIds,
      activeType === 'all' ? undefined : activeType
    );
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
    showTempToast(alreadyFav ? 'Quitado de favoritos' : '⭐ Guardado en favoritos');
  };

  const handleHidePress = () => {
    if (!onHideQuestion) return;
    const nextHidden = [...hiddenQuestionIds, question.id];
    onHideQuestion(question.id);
    const nextQ = getRandomQuestion(
      level,
      settings.categories,
      [...usedQuestionIds, question.id],
      isGroupRound,
      groupContext?.interactionType,
      customQuestions,
      nextHidden
    );
    setQuestion(nextQ);
    setIsTimerActive(false);
    setTimeLeft(settings.timerDuration);
    soundManager.playSound('skip');
    showTempToast('🚫 Reto ocultado del mazo');
  };

  const isFavorite = favoriteQuestionIds.includes(question.id);

  const getElapsedSeconds = () => {
    const secs = Math.max(1, Math.round((Date.now() - questionShownAtRef.current) / 1000));
    return secs;
  };

  const handleComplete = () => {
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
    soundManager.playSound('skip');
    onSkip(question.id);
  };

  const getLevelColor = (): readonly [string, string] => {
    switch (level) {
      case 'love': return ['#2B0B21', '#140614'];
      case 'mild': return ['#0B1B14', '#16080D'];
      case 'spicy': return ['#2A0608', '#4A080C'];
      case 'extreme': return ['#3A0004', '#150002'];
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

  const handleSwipeComplete = () => onComplete(question.id, question.category, false, getElapsedSeconds());
  const handleSwipeSkip = () => {
    if (canSkip) handleSkip();
  };

  return (
    <SwipeGesture
      onSwipeRight={handleSwipeComplete}
      onSwipeLeft={handleSwipeSkip}
      enableRightSwipe={true}
      enableLeftSwipe={canSkip}
    >
      <LinearGradient
        colors={getLevelColor()}
        style={styles.container}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        {showConfetti && <ConfettiEffect colors={[player.color, '#fff', '#FFD700']} />}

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
        {/* Top Utility Row: Sound, Scoreboard, Favorite, Hide */}
        <View style={styles.topUtilityBar}>
          <View style={styles.topUtilityLeft}>
            {onToggleSound && (
              <TouchableOpacity
                style={styles.utilityChip}
                onPress={onToggleSound}
                accessibilityRole="button"
                accessibilityLabel={soundEnabled ? 'Silenciar audio' : 'Activar audio'}
              >
                <Text style={styles.utilityChipText}>{soundEnabled ? '🔊' : '🔇'}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.utilityChip}
              onPress={() => setShowScoreboard(true)}
              accessibilityRole="button"
              accessibilityLabel="Ver marcador en vivo"
            >
              <Text style={styles.utilityChipText}>🏆{sessionRoundCount > 0 ? ` ${sessionRoundCount}` : ''}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.topUtilityRight}>
            {onToggleFavorite && (
              <TouchableOpacity
                style={[styles.utilityChip, isFavorite && styles.utilityChipFav]}
                onPress={handleFavoritePress}
                accessibilityRole="button"
                accessibilityLabel={isFavorite ? 'Quitar de favoritos' : 'Marcar como favorito'}
              >
                <Text style={styles.utilityChipText}>{isFavorite ? '⭐ Favorito' : '☆ Favorito'}</Text>
              </TouchableOpacity>
            )}
            {onHideQuestion && (
              <TouchableOpacity
                style={styles.utilityChip}
                onPress={handleHidePress}
                accessibilityRole="button"
                accessibilityLabel="Ocultar este reto"
              >
                <Text style={styles.utilityChipText}>🚫 Ocultar</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {quickToast && (
          <View style={styles.quickToastBanner}>
            <Text style={styles.quickToastText}>{quickToast}</Text>
          </View>
        )}

        {/* Winner indicator / Interactive Pair indicator / Group indicator */}
        <View style={styles.winnerSection}>
          {isGroupRound && groupContext ? (
            <View style={styles.groupContainer}>
              <View style={styles.groupBanner}>
                <Text style={styles.groupBannerText}>
                  {groupContext.title || (groupContext.totalPlayers === 4
                    ? '🔥 DUELO DE PAREJAS (2vs2)'
                    : `🔥 DINÁMICA GRUPAL (${groupContext.totalPlayers} JUGADORES)`)}
                </Text>
              </View>

              {groupContext.targetDescription ? (
                <Text style={styles.groupSubDescription}>{groupContext.targetDescription}</Text>
              ) : null}

              {/* Mode: ALL VS ONE (3 pa 1) */}
              {groupContext.interactionType === 'all_vs_one' ? (
                <View style={styles.allVsOneRow}>
                  {/* Solo player in spotlight */}
                  <View style={styles.soloHighlightCard}>
                    <Text style={styles.soloHighlightLabel}>👑 EN EL BLANCO</Text>
                    <View style={[styles.groupDotLarge, { backgroundColor: (groupContext.soloPlayer || player).color }]}>
                      <Text style={styles.groupDotNumberLarge}>
                        {(groupContext.soloPlayer || player).id >= 1001 && (groupContext.soloPlayer || player).id <= 1010
                          ? ((groupContext.soloPlayer || player).id === 1010 ? '0' : (groupContext.soloPlayer || player).id - 1000)
                          : ((groupContext.soloPlayer || player).gender === 'female' ? '♀️' : (groupContext.soloPlayer || player).gender === 'male' ? '♂️' : '1')}
                      </Text>
                    </View>
                    <Text style={styles.soloName}>
                      {(groupContext.soloPlayer || player).name || ((groupContext.soloPlayer || player).gender === 'female' ? 'Ella' : (groupContext.soloPlayer || player).gender === 'male' ? 'Él' : 'Elegido')}
                    </Text>
                  </View>

                  <View style={styles.groupVsContainer}>
                    <Text style={styles.groupVsText}>⚡</Text>
                    <Text style={styles.groupVsSub}>VS</Text>
                  </View>

                  {/* The rest of the group */}
                  <View style={styles.groupTeamCard}>
                    <Text style={styles.groupTeamLabel}>
                      👥 EL GRUPO ({groupContext.groupMembers?.length || groupContext.totalPlayers - 1})
                    </Text>
                    <View style={styles.groupTeamDots}>
                      {(groupContext.groupMembers || [targetPlayer]).filter(Boolean).map((member, mIdx) => (
                        <View key={member!.id || mIdx} style={[styles.groupDotSmall, { backgroundColor: member!.color }]}>
                          <Text style={styles.groupDotNumberSmall}>
                            {member!.id >= 1001 && member!.id <= 1010
                              ? (member!.id === 1010 ? '0' : member!.id - 1000)
                              : (member!.gender === 'female' ? '♀️' : member!.gender === 'male' ? '♂️' : `${mIdx + 1}`)}
                          </Text>
                        </View>
                      ))}
                    </View>
                    <Text style={styles.groupTeamRole}>Jueces del Reto</Text>
                  </View>
                </View>
              ) : groupContext.interactionType === 'single_pair' && groupContext.pairs.length > 0 ? (
                /* Mode: SINGLE PAIR PROTAGONIST */
                <View style={styles.singlePairCenterRow}>
                  <View style={styles.singlePairCard}>
                    <View style={styles.pairDots}>
                      <View style={[styles.groupDotLarge, { backgroundColor: groupContext.pairs[0].player1.color }]}>
                        <Text style={styles.groupDotNumberLarge}>
                          {groupContext.pairs[0].player1.id >= 1001 && groupContext.pairs[0].player1.id <= 1010
                            ? (groupContext.pairs[0].player1.id === 1010 ? '0' : groupContext.pairs[0].player1.id - 1000)
                            : (groupContext.pairs[0].player1.gender === 'female' ? '♀️' : groupContext.pairs[0].player1.gender === 'male' ? '♂️' : '1A')}
                        </Text>
                      </View>
                      <Text style={styles.singlePairHeart}>❤️</Text>
                      <View style={[styles.groupDotLarge, { backgroundColor: groupContext.pairs[0].player2.color }]}>
                        <Text style={styles.groupDotNumberLarge}>
                          {groupContext.pairs[0].player2.id >= 1001 && groupContext.pairs[0].player2.id <= 1010
                            ? (groupContext.pairs[0].player2.id === 1010 ? '0' : groupContext.pairs[0].player2.id - 1000)
                            : (groupContext.pairs[0].player2.gender === 'female' ? '♀️' : groupContext.pairs[0].player2.gender === 'male' ? '♂️' : '1B')}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.singlePairCardTitle}>
                      {groupContext.pairs[0].player1.name && groupContext.pairs[0].player2.name
                        ? `${groupContext.pairs[0].player1.name} y ${groupContext.pairs[0].player2.name}`
                        : 'Pareja Protagonista'}
                    </Text>
                  </View>
                </View>
              ) : groupContext.interactionType === 'cross_couples' && groupContext.pairs.length >= 2 ? (
                /* Mode: CROSS COUPLES */
                <View style={styles.crossCouplesRow}>
                  <View style={styles.pairBox}>
                    <Text style={styles.pairBoxTitle}>De Pareja 1</Text>
                    <View style={[styles.groupDot, { backgroundColor: groupContext.pairs[0].player1.color }]}>
                      <Text style={styles.groupDotNumber}>
                        {groupContext.pairs[0].player1.id >= 1001 && groupContext.pairs[0].player1.id <= 1010
                          ? (groupContext.pairs[0].player1.id === 1010 ? '0' : groupContext.pairs[0].player1.id - 1000)
                          : (groupContext.pairs[0].player1.gender === 'female' ? '♀️' : groupContext.pairs[0].player1.gender === 'male' ? '♂️' : '1')}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.groupVsContainer}>
                    <Text style={styles.groupVsText}>🔀</Text>
                    <Text style={styles.groupVsSub}>CRUCE</Text>
                  </View>

                  <View style={styles.pairBox}>
                    <Text style={styles.pairBoxTitle}>De Pareja 2</Text>
                    <View style={[styles.groupDot, { backgroundColor: groupContext.pairs[1].player2.color }]}>
                      <Text style={styles.groupDotNumber}>
                        {groupContext.pairs[1].player2.id >= 1001 && groupContext.pairs[1].player2.id <= 1010
                          ? (groupContext.pairs[1].player2.id === 1010 ? '0' : groupContext.pairs[1].player2.id - 1000)
                          : (groupContext.pairs[1].player2.gender === 'female' ? '♀️' : groupContext.pairs[1].player2.gender === 'male' ? '♂️' : '2')}
                      </Text>
                    </View>
                  </View>
                </View>
              ) : (
                /* Mode: COUPLES (Standard Duelo) */
                <View style={styles.pairsRow}>
                  {groupContext.pairs.map((pair, pIdx) => (
                    <React.Fragment key={pair.pairIndex}>
                      <View style={styles.pairBox}>
                        <Text style={styles.pairBoxTitle}>Pareja {pair.pairIndex}</Text>
                        <View style={styles.pairDots}>
                          {/* Player 1 */}
                          <View style={[styles.groupDot, { backgroundColor: pair.player1.color }]}>
                            <Text style={styles.groupDotNumber}>
                              {pair.player1.id >= 1001 && pair.player1.id <= 1010
                                ? (pair.player1.id === 1010 ? '0' : pair.player1.id - 1000)
                                : (pair.player1.gender === 'female' ? '♀️' : pair.player1.gender === 'male' ? '♂️' : `${pair.pairIndex}A`)}
                            </Text>
                          </View>
                          <Text style={styles.pairPlus}>+</Text>
                          {/* Player 2 */}
                          <View style={[styles.groupDot, { backgroundColor: pair.player2.color }]}>
                            <Text style={styles.groupDotNumber}>
                              {pair.player2.id >= 1001 && pair.player2.id <= 1010
                                ? (pair.player2.id === 1010 ? '0' : pair.player2.id - 1000)
                                : (pair.player2.gender === 'female' ? '♀️' : pair.player2.gender === 'male' ? '♂️' : `${pair.pairIndex}B`)}
                            </Text>
                          </View>
                        </View>
                      </View>
                      {pIdx < groupContext.pairs.length - 1 && (
                        <View style={styles.groupVsContainer}>
                          <Text style={styles.groupVsText}>⚔️</Text>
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
              {/* Actor Player */}
              <View style={styles.pairPlayerCard}>
                <View style={[styles.winnerDot, { backgroundColor: player.color }]}>
                  <Text style={styles.pairDotNumber}>
                    {player.id >= 1001 && player.id <= 1010
                      ? (player.id === 1010 ? '0' : player.id - 1000)
                      : (player.gender === 'female' ? '♀️' : player.gender === 'male' ? '♂️' : '1')}
                  </Text>
                </View>
                <Text style={styles.pairRoleTitle}>
                  {player.name || (player.gender === 'female' ? '♀️ Ella' : player.gender === 'male' ? '♂️ Él' : 'Jugador 1')}
                </Text>
                <Text style={styles.pairRoleSubtext}>
                  {question.type === 'dare' ? 'Realiza el reto' : 'Pregunta'}
                </Text>
              </View>

              {/* Interaction Arrow */}
              <View style={styles.pairArrowContainer}>
                <Text style={styles.pairArrow}>➔</Text>
                <Text style={styles.pairArrowLabel}>hacia</Text>
              </View>

              {/* Target Player */}
              <View style={styles.pairPlayerCard}>
                <View style={[styles.winnerDot, { backgroundColor: targetPlayer.color }]}>
                  <Text style={styles.pairDotNumber}>
                    {targetPlayer.id >= 1001 && targetPlayer.id <= 1010
                      ? (targetPlayer.id === 1010 ? '0' : targetPlayer.id - 1000)
                      : (targetPlayer.gender === 'female' ? '♀️' : targetPlayer.gender === 'male' ? '♂️' : '2')}
                  </Text>
                </View>
                <Text style={styles.pairRoleTitle}>
                  {targetPlayer.name || (targetPlayer.gender === 'female' ? '♀️ Ella' : targetPlayer.gender === 'male' ? '♂️ Él' : 'Jugador 2')}
                </Text>
                <Text style={styles.pairRoleSubtext}>
                  {question.type === 'dare' ? 'Recibe el reto' : 'Responde'}
                </Text>
              </View>
            </View>
          ) : (
            <>
              <Text style={styles.winnerLabel}>{player.name || 'Jugador Seleccionado'}</Text>
              <View style={[styles.winnerDot, { backgroundColor: player.color }]}>
                <View style={styles.winnerDotInner} />
              </View>
            </>
          )}
        </View>

        {/* Clean localized metadata line */}
        <View style={styles.metadataRow}>
          <Text style={styles.metadataText}>
            {getLevelEmoji()} {LEVEL_LABELS[level]}
            {level === 'love' && question.depthBlock
              ? `  ·  ${DEPTH_BLOCK_LABELS[question.depthBlock]}`
              : `  ·  ${CATEGORY_LABELS[question.category] || question.category}`}
          </Text>
        </View>

        {/* Segmented Truth / Dare Filter */}
        <View style={styles.typeSwitcherRow}>
          {([
            { id: 'all', label: 'Aleatorio' },
            { id: 'question', label: level === 'love' ? 'Preguntas' : 'Verdad' },
            { id: 'dare', label: level === 'love' ? 'Conexión' : 'Reto' },
          ] as const).map(opt => {
            const active = preferredType === opt.id;
            return (
              <TouchableOpacity
                key={opt.id}
                style={[
                  styles.typeSwitchBtn,
                  active && { backgroundColor: level === 'love' ? '#BE185D' : theme.colors.primary },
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

        {/* Timer display when running or partially elapsed */}
        {(isTimerActive || timeLeft < settings.timerDuration) && (
          <Animated.View
            style={[
              styles.timerContainer,
              { transform: [{ scale: timerAnim }] }
            ]}
          >
            <Text style={[styles.timerText, { color: getTimerColor() }]}>
              {timeLeft}s
            </Text>
            <View style={styles.timerInlineActions}>
              <TouchableOpacity onPress={handleToggleTimer} style={styles.timerMiniBtn} accessibilityRole="button" accessibilityLabel={isTimerActive ? 'Pausar temporizador' : 'Reanudar temporizador'}>
                <Text style={styles.timerMiniBtnText}>{isTimerActive ? 'Pausar' : 'Reanudar'}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleResetTimer} style={styles.timerMiniBtn} accessibilityRole="button" accessibilityLabel="Reiniciar temporizador">
                <Text style={styles.timerMiniBtnText}>Reiniciar</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        )}

        {/* Question Card (Dominant Focal Anchor) */}
        <Animated.View
          style={[
            styles.questionContainer,
            {
              borderColor: level === 'love' ? 'rgba(244, 114, 182, 0.45)' : 'rgba(255, 255, 255, 0.22)',
              shadowColor: level === 'love' ? '#BE185D' : theme.colors.primary,
              transform: [{ scale: cardSwapAnim }],
            },
          ]}
        >
          <Text style={[styles.questionType, { color: level === 'love' ? '#F472B6' : theme.colors.accent }]}>
            {level === 'love'
              ? question.type === 'dare'
                ? '💞 Dinámica de Conexión'
                : '💬 Pregunta para Enamorarse'
              : question.type === 'dare'
              ? '💋 Reto'
              : '❓ Pregunta / Verdad'}
          </Text>
          <Text style={styles.questionText}>{formattedQuestionText}</Text>
        </Animated.View>

        {/* Timer & Reroll Quick Controls */}
        <View style={styles.quickControlsRow}>
          {!isTimerActive && timeLeft === settings.timerDuration && (
            <AccessibleTouchable
              style={[styles.timerButton, { borderColor: level === 'love' ? '#F472B6' : theme.colors.primary }]}
              onPress={handleToggleTimer}
              accessibilityLabel="Iniciar cronómetro"
              accessibilityHint={`Iniciar cuenta regresiva de ${settings.timerDuration} segundos para el reto`}
              accessibilityRole="button"
            >
              <Text style={styles.timerButtonText}>⏱️ {settings.timerDuration}s</Text>
            </AccessibleTouchable>
          )}
          <AccessibleTouchable
            style={styles.rerollButton}
            onPress={() => handleRerollQuestion()}
            accessibilityLabel="Otro reto del mismo nivel"
            accessibilityHint="Cambia el reto actual por uno nuevo del mismo nivel"
            accessibilityRole="button"
          >
            <Text style={styles.rerollButtonText}>🎲 Otro</Text>
          </AccessibleTouchable>
        </View>

        {/* Level controls */}
        <View style={styles.levelControls}>
          <AccessibleTouchable
            style={[styles.levelButton, !canLevelDown && styles.levelButtonDisabled]}
            onPress={canLevelDown ? onChangeLevelDown : undefined}
            accessibilityLabel="Hacer más suave"
            accessibilityHint={canLevelDown ? "Disminuir intensidad" : "Ya está en el nivel más suave"}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canLevelDown }}
          >
            <Text style={[styles.levelButtonText, !canLevelDown && styles.levelButtonTextDisabled]}>
              ⬇️ Más Suave
            </Text>
          </AccessibleTouchable>

          <AccessibleTouchable
            style={[styles.levelButton, !canLevelUp && styles.levelButtonDisabled]}
            onPress={canLevelUp ? onChangeLevelUp : undefined}
            accessibilityLabel="Hacer más picante"
            accessibilityHint={canLevelUp ? "Aumentar intensidad" : "Ya está en el nivel más caliente"}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canLevelUp }}
          >
            <Text style={[styles.levelButtonText, !canLevelUp && styles.levelButtonTextDisabled]}>
              Más Picante ⬆️
            </Text>
          </AccessibleTouchable>
        </View>

        {/* Secondary Actions: Punishment (Shot) & Share */}
        <View style={styles.secondaryActionsRow}>
          <AccessibleTouchable
            style={styles.punishmentButton}
            onPress={handleOpenPunishment}
            accessibilityLabel="Castigo o Shot si alguien se acobarda"
            accessibilityHint="Muestra un castigo divertido para quien no cumpla el reto"
            accessibilityRole="button"
          >
            <Text style={styles.punishmentButtonText}>🥃 ¿Se acobardó? (Castigo)</Text>
          </AccessibleTouchable>

          <AccessibleTouchable
            style={styles.shareStoryButton}
            onPress={() => setShowShareModal(true)}
            accessibilityLabel="Compartir reto en historias"
            accessibilityHint="Genera una tarjeta elegante para compartir en Instagram o WhatsApp"
            accessibilityRole="button"
          >
            <Text style={styles.shareStoryButtonText}>📸 Compartir</Text>
          </AccessibleTouchable>
        </View>

        {/* Action buttons */}
        <View style={styles.actionButtons}>
          <AccessibleTouchable
            style={[styles.skipButton, !canSkip && styles.skipButtonDisabled]}
            onPress={handleSkip}
            accessibilityLabel={`Saltar reto. Quedan ${settings.skipLimit - skipCount} cambios`}
            accessibilityHint="Pasar de este reto"
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSkip }}
          >
            <Text style={[styles.skipButtonText, !canSkip && styles.skipButtonTextDisabled]}>
              Pasar ({settings.skipLimit - skipCount})
            </Text>
          </AccessibleTouchable>

          <AccessibleTouchable
            style={[styles.completeButton, { backgroundColor: theme.colors.primary, shadowColor: theme.colors.primary }]}
            onPress={handleComplete}
            accessibilityLabel="Completar reto"
            accessibilityHint="Marcar reto como cumplido y sumar experiencia"
            accessibilityRole="button"
          >
            <Text style={styles.completeButtonText}>
              {timeLeft === 0 ? "¡Tiempo Cumplido! →" : '¡Completado! →'}
            </Text>
          </AccessibleTouchable>
        </View>
      </Animated.View>
      </ScrollView>

      {/* Punishment / Shot Modal */}
      <Modal
        visible={showPunishmentModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowPunishmentModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.punishmentCard}>
            <Text style={styles.punishmentTitle}>🥃 ¡CASTIGO / SHOT!</Text>
            <Text style={styles.punishmentSubtitle}>
              Por no cumplir el reto, toca pagar penitencia:
            </Text>
            <View style={styles.punishmentBox}>
              <Text style={styles.punishmentText}>{currentPunishment}</Text>
            </View>
            <View style={styles.punishmentActions}>
              <TouchableOpacity
                style={styles.anotherPunishmentBtn}
                onPress={() => {
                  const randomPunishment = PUNISHMENTS[Math.floor(Math.random() * PUNISHMENTS.length)];
                  setCurrentPunishment(randomPunishment);
                  soundManager.playSound('shot');
                }}
              >
                <Text style={styles.anotherPunishmentBtnText}>🎲 Otro Castigo</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.acceptPunishmentBtn, { backgroundColor: theme.colors.primary }]}
                onPress={() => {
                  setShowPunishmentModal(false);
                  soundManager.playSound('complete');
                  onComplete(question.id, question.category, true, getElapsedSeconds());
                }}
              >
                <Text style={styles.acceptPunishmentBtnText}>¡Castigo Cumplido! 🥃</Text>
              </TouchableOpacity>
            </View>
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
          stats={{
            level,
          }}
          onShareSuccess={onShareSuccess}
          onClose={() => setShowShareModal(false)}
        />
      )}
    </LinearGradient>
    </SwipeGesture>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    width: '100%',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 20,
  },
  content: {
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
  },
  topUtilityBar: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    gap: 8,
    flexWrap: 'wrap',
  },
  topUtilityLeft: {
    flexDirection: 'row',
    gap: 8,
  },
  topUtilityRight: {
    flexDirection: 'row',
    gap: 8,
  },
  utilityChip: {
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 38,
    justifyContent: 'center',
    alignItems: 'center',
  },
  utilityChipFav: {
    backgroundColor: 'rgba(250, 204, 21, 0.18)',
    borderColor: 'rgba(250, 204, 21, 0.7)',
  },
  utilityChipText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  quickToastBanner: {
    backgroundColor: 'rgba(0,0,0,0.68)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 12,
    marginBottom: 12,
  },
  quickToastText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  winnerSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  winnerLabel: {
    fontSize: 16,
    color: '#fff',
    opacity: 0.9,
    marginBottom: 12,
    fontWeight: '600',
  },
  winnerDot: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  winnerDotInner: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  groupContainer: {
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: 24,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(229, 9, 20, 0.4)',
    width: '100%',
    maxWidth: 520,
  },
  groupBanner: {
    backgroundColor: 'rgba(229, 9, 20, 0.25)',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E50914',
  },
  groupBannerText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  groupSubDescription: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 10,
    paddingHorizontal: 8,
  },
  allVsOneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  soloHighlightCard: {
    alignItems: 'center',
    backgroundColor: 'rgba(229, 9, 20, 0.15)',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#E50914',
  },
  soloHighlightLabel: {
    color: '#FFA040',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  soloName: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  groupDotLarge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 5,
    elevation: 5,
    borderWidth: 2,
    borderColor: '#fff',
  },
  groupDotNumberLarge: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '900',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  groupTeamCard: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  groupTeamLabel: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 6,
    opacity: 0.9,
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
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 3,
  },
  groupDotNumberSmall: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '900',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  groupTeamRole: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 4,
  },
  singlePairCenterRow: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  singlePairCard: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#E50914',
  },
  singlePairHeart: {
    fontSize: 20,
    marginHorizontal: 8,
  },
  singlePairCardTitle: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800',
    marginTop: 6,
  },
  crossCouplesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  pairsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  pairBox: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  pairBoxTitle: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
    opacity: 0.9,
  },
  pairDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  groupDot: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  groupDotNumber: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '900',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  pairPlus: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    opacity: 0.8,
  },
  groupVsContainer: {
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  groupVsText: {
    fontSize: 18,
  },
  groupVsSub: {
    color: '#E50914',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  pairHeaderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  pairPlayerCard: {
    alignItems: 'center',
    minWidth: 80,
  },
  pairDotNumber: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '900',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  pairRoleTitle: {
    color: '#fff',
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 6,
  },
  pairRoleSubtext: {
    color: '#fff',
    fontSize: 11,
    opacity: 0.75,
    marginTop: 2,
    fontWeight: '600',
  },
  pairArrowContainer: {
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  pairArrow: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '900',
    opacity: 0.9,
  },
  pairArrowLabel: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
    opacity: 0.7,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  metadataRow: {
    marginBottom: 10,
    alignItems: 'center',
  },
  metadataText: {
    color: 'rgba(255,255,255,0.84)',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  typeSwitcherRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14,
    padding: 4,
    gap: 4,
    marginBottom: 14,
    width: '100%',
    maxWidth: 360,
  },
  typeSwitchBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 38,
  },
  typeSwitchText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 13,
    fontWeight: '700',
  },
  typeSwitchTextActive: {
    color: '#fff',
    fontWeight: '800',
  },
  timerContainer: {
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 20,
    marginBottom: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  timerText: {
    fontSize: 30,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  timerInlineActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  timerMiniBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  timerMiniBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  questionContainer: {
    backgroundColor: 'rgba(20, 20, 28, 0.78)',
    borderRadius: 24,
    padding: 24,
    marginBottom: 18,
    minHeight: 168,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    shadowColor: '#E50914',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  questionType: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FF4D5A',
    marginBottom: 12,
    letterSpacing: 1,
  },
  questionText: {
    fontSize: 21,
    color: '#fff',
    textAlign: 'center',
    lineHeight: 30,
    fontWeight: '700',
  },
  quickControlsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
    width: '100%',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  timerButton: {
    backgroundColor: 'rgba(229, 9, 20, 0.16)',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'rgba(229, 9, 20, 0.6)',
    minHeight: 44,
    justifyContent: 'center',
  },
  timerButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  rerollButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.24)',
    minHeight: 44,
    justifyContent: 'center',
  },
  rerollButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  levelControls: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
    width: '100%',
  },
  levelButton: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingVertical: 12,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelButtonDisabled: {
    opacity: 0.25,
  },
  levelButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  levelButtonTextDisabled: {
    opacity: 0.4,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  skipButton: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    paddingVertical: 16,
    borderRadius: 22,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.28)',
  },
  skipButtonDisabled: {
    opacity: 0.3,
  },
  skipButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  skipButtonTextDisabled: {
    opacity: 0.5,
  },
  completeButton: {
    flex: 1.4,
    backgroundColor: '#E50914',
    paddingVertical: 16,
    borderRadius: 22,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.85)',
    shadowColor: '#E50914',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.6,
    shadowRadius: 10,
    elevation: 8,
  },
  completeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  secondaryActionsRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginBottom: 12,
  },
  punishmentButton: {
    flex: 1.2,
    backgroundColor: 'rgba(255, 140, 0, 0.16)',
    paddingVertical: 12,
    borderRadius: 18,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 140, 0, 0.65)',
  },
  punishmentButtonText: {
    color: '#FFA040',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  shareStoryButton: {
    flex: 0.8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingVertical: 12,
    borderRadius: 18,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  shareStoryButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  punishmentCard: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: '#160809',
    borderRadius: 26,
    padding: 26,
    borderWidth: 2,
    borderColor: '#E50914',
    alignItems: 'center',
    shadowColor: '#E50914',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.6,
    shadowRadius: 18,
    elevation: 14,
  },
  punishmentTitle: {
    color: '#FFA040',
    fontSize: 24,
    fontWeight: '900',
    marginBottom: 8,
    textAlign: 'center',
    letterSpacing: 0.8,
  },
  punishmentSubtitle: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
    fontWeight: '600',
  },
  punishmentBox: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 18,
    padding: 20,
    width: '100%',
    marginBottom: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 140, 0, 0.4)',
  },
  punishmentText: {
    color: '#fff',
    fontSize: 18,
    textAlign: 'center',
    lineHeight: 26,
    fontWeight: '700',
  },
  punishmentActions: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  anotherPunishmentBtn: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingVertical: 14,
    borderRadius: 18,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  anotherPunishmentBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  acceptPunishmentBtn: {
    flex: 1.2,
    backgroundColor: '#E50914',
    paddingVertical: 14,
    borderRadius: 18,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.85)',
  },
  acceptPunishmentBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '900',
  },
});
