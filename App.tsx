import React, { useState, useEffect, useRef, useMemo } from 'react';
import { View, Text, StyleSheet, Animated, Image } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { GameMode, IntensityLevel, Player, Settings, GameStats, Question, PlayerStats, UserProgress, Achievement, DailyChallengeProgress, Screen, GroupInteractionContext, SessionScoreEntry, ThemeName, Language } from './src/types';
// Note: Navigation uses a lightweight hand-rolled state machine (useState<Screen> + ScreenTransition)
// rather than @react-navigation to optimize bundle size and startup speed for mobile and web.
import ModeSelectionScreen from './src/screens/ModeSelectionScreen';
import LevelSelectionScreen from './src/screens/LevelSelectionScreen';
import ImprovedGameScreen from './src/screens/ImprovedGameScreen';
import ImprovedQuestionScreen from './src/screens/ImprovedQuestionScreen';
import TutorialScreen from './src/screens/TutorialScreen';
import InteractiveOnboardingScreen from './src/screens/InteractiveOnboardingScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import StatsScreen from './src/screens/StatsScreen';
import CustomQuestionsScreen from './src/screens/CustomQuestionsScreen';
import AchievementsScreen from './src/screens/AchievementsScreen';
import DailyChallengesScreen from './src/screens/DailyChallengesScreen';
import ThemesScreen from './src/screens/ThemesScreen';
import AchievementUnlockedModal from './src/components/AchievementUnlockedModal';
import { ScreenTransition, TransitionType, TransitionDirection } from './src/components/ScreenTransition';
import { OfflineIndicator } from './src/components/PWAInstallButton';
import { ThemeProvider } from './src/context/ThemeContext';
import { LanguageProvider } from './src/context/LanguageContext';
import { StorageService, defaultSettings, defaultStats, defaultUserProgress } from './src/utils/storage';
import { soundManager } from './src/utils/sounds';
import { checkAchievements } from './src/utils/achievements';
import { isNewDay, resetDailyStats, updateChallengeProgress } from './src/utils/dailyChallenges';

function LoadingScreen() {
  const spinValue = useRef(new Animated.Value(0)).current;
  const pulseValue = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Rotation animation
    Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 2000,
        useNativeDriver: true,
      })
    ).start();

    // Pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseValue, {
          toValue: 1.2,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseValue, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={loadingStyles.container}>
      <Animated.Image
        source={require('./assets/logo.png')}
        style={[
          loadingStyles.logo,
          {
            transform: [{ scale: pulseValue }],
          },
        ]}
        resizeMode="cover"
      />
      <Text style={loadingStyles.title}>Kinky Finger Picker</Text>
      <Text style={loadingStyles.subtitle}>Cargando · Loading...</Text>
    </View>
  );
}

const loadingStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: 140,
    height: 140,
    borderRadius: 34,
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.6,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#A1A1AA',
  },
});

// Navigation flow configuration for transitions
const NAVIGATION_FLOW: Record<Screen, Screen[]> = {
  tutorial: ['mode'],
  mode: ['level', 'settings', 'stats', 'achievements', 'dailyChallenges', 'themes'],
  level: ['mode', 'game'],
  game: ['level', 'question'],
  question: ['game'],
  settings: ['mode', 'customQuestions', 'themes'],
  stats: ['mode'],
  customQuestions: ['settings'],
  achievements: ['mode'],
  dailyChallenges: ['mode'],
  themes: ['mode', 'settings'],
};

// Get transition type between screens
function getTransitionConfig(
  from: Screen | null,
  to: Screen
): { type: TransitionType; direction: TransitionDirection } {
  // Game flow transitions (horizontal slide)
  if ((from === 'mode' && to === 'level') ||
      (from === 'level' && to === 'game') ||
      (from === 'game' && to === 'question')) {
    return { type: 'slide-horizontal', direction: 'forward' };
  }

  // Reverse game flow
  if ((from === 'level' && to === 'mode') ||
      (from === 'game' && to === 'level') ||
      (from === 'question' && to === 'game')) {
    return { type: 'slide-horizontal', direction: 'backward' };
  }

  // Settings/screens from main menu (fade)
  if (from === 'mode' && ['settings', 'stats', 'achievements', 'dailyChallenges'].includes(to)) {
    return { type: 'fade', direction: 'forward' };
  }

  // Back to main menu
  if (from && ['settings', 'stats', 'achievements', 'dailyChallenges'].includes(from) && to === 'mode') {
    return { type: 'fade', direction: 'backward' };
  }

  // Tutorial to mode (fade)
  if (from === 'tutorial' && to === 'mode') {
    return { type: 'fade', direction: 'forward' };
  }

  // Question to game (scale for dramatic effect)
  if (from === 'question' && to === 'game') {
    return { type: 'scale', direction: 'backward' };
  }

  // Custom questions from settings (horizontal)
  if (from === 'settings' && to === 'customQuestions') {
    return { type: 'slide-horizontal', direction: 'forward' };
  }

  if (from === 'customQuestions' && to === 'settings') {
    return { type: 'slide-horizontal', direction: 'backward' };
  }

  // Default fallback
  return { type: 'fade', direction: 'forward' };
}

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('mode');
  const [previousScreen, setPreviousScreen] = useState<Screen | null>(null);
  const [gameMode, setGameMode] = useState<GameMode>('hetero');
  const [intensityLevel, setIntensityLevel] = useState<IntensityLevel>('mild');
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [targetPlayer, setTargetPlayer] = useState<Player | null>(null);
  const [groupContext, setGroupContext] = useState<GroupInteractionContext | null>(null);
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [stats, setStats] = useState<GameStats>(defaultStats);
  const [customQuestions, setCustomQuestions] = useState<Question[]>([]);
  const [customNames, setCustomNames] = useState<string[]>([]);
  const [favoriteQuestionIds, setFavoriteQuestionIds] = useState<string[]>([]);
  const [hiddenQuestionIds, setHiddenQuestionIds] = useState<string[]>([]);
  const [sessionScores, setSessionScores] = useState<SessionScoreEntry[]>([]);
  const [sessionRoundCount, setSessionRoundCount] = useState(0);
  const [coupleTurnIndex, setCoupleTurnIndex] = useState(0);
  const [usedQuestionIds, setUsedQuestionIds] = useState<string[]>([]);
  const [playerSkipCounts, setPlayerSkipCounts] = useState<Map<number, number>>(new Map());
  const [isLoading, setIsLoading] = useState(true);
  const [userProgress, setUserProgress] = useState<UserProgress>(defaultUserProgress);
  const [newlyUnlockedAchievements, setNewlyUnlockedAchievements] = useState<Achievement[]>([]);
  const [dailyChallenges, setDailyChallenges] = useState<DailyChallengeProgress | null>(null);
  const [escalationBanner, setEscalationBanner] = useState<string | null>(null);
  const escalationTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showEscalationBanner = (message: string) => {
    setEscalationBanner(message);
    if (escalationTimeoutRef.current) {
      clearTimeout(escalationTimeoutRef.current);
    }
    escalationTimeoutRef.current = setTimeout(() => {
      setEscalationBanner(null);
    }, 4500);
  };

  useEffect(() => {
    return () => {
      if (escalationTimeoutRef.current) {
        clearTimeout(escalationTimeoutRef.current);
      }
    };
  }, []);

  // Load data on mount
  useEffect(() => {
    loadData();
    soundManager.init();
  }, []);

  // Keep web document lang attribute synced with selected language
  useEffect(() => {
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.lang = settings.language || 'es';
    }
  }, [settings.language]);

  // Navigate to screen with transition
  const navigateToScreen = (screen: Screen) => {
    setPreviousScreen(currentScreen);
    setCurrentScreen(screen);
  };

  // Get transition config for a specific screen
  const getScreenTransition = (screen: Screen) => {
    // Only the current screen should be visible with transition
    if (screen !== currentScreen) {
      return { type: 'none' as TransitionType, direction: 'forward' as TransitionDirection };
    }
    return getTransitionConfig(previousScreen, currentScreen);
  };

  const loadData = async () => {
    try {
      const [
        loadedSettings,
        loadedStats,
        loadedCustomQuestions,
        loadedPlayerNames,
        loadedFavorites,
        loadedHidden,
        loadedUsedQuestions,
        tutorialSeen,
        loadedUserProgress,
        loadedChallenges,
      ] = await Promise.all([
        StorageService.getSettings(),
        StorageService.getStats(),
        StorageService.getCustomQuestions(),
        StorageService.getPlayerNames(),
        StorageService.getFavoriteQuestionIds(),
        StorageService.getHiddenQuestionIds(),
        StorageService.getUsedQuestionIds(),
        StorageService.getTutorialSeen(),
        StorageService.getUserProgress(),
        StorageService.getDailyChallenges(),
      ]);

      setSettings(loadedSettings);
      setStats(loadedStats);
      setCustomQuestions(loadedCustomQuestions);
      setCustomNames(loadedPlayerNames);
      setFavoriteQuestionIds(loadedFavorites);
      setHiddenQuestionIds(loadedHidden);
      setUsedQuestionIds(loadedUsedQuestions);
      setUserProgress(loadedUserProgress);

      // Check if it's a new day and reset daily challenges if needed
      if (isNewDay(loadedChallenges.date)) {
        const resetChallenges = resetDailyStats(loadedChallenges);
        setDailyChallenges(resetChallenges);
        await StorageService.saveDailyChallenges(resetChallenges);
      } else {
        setDailyChallenges(loadedChallenges);
      }

      // Apply sound settings
      soundManager.setSoundEnabled(loadedSettings.soundEnabled);
      soundManager.setMusicEnabled(loadedSettings.musicEnabled);

      // Always land directly on Home (Mode Selection)
      navigateToScreen('mode');
    } catch (error) {
      console.error('Error loading data:', error);
      navigateToScreen('mode');
    } finally {
      setIsLoading(false);
    }
  };

  const saveSettings = async (newSettings: Settings) => {
    setSettings(newSettings);
    await StorageService.saveSettings(newSettings);
    soundManager.setSoundEnabled(newSettings.soundEnabled);
    soundManager.setMusicEnabled(newSettings.musicEnabled);
  };

  const saveStats = async (newStats: GameStats) => {
    setStats(newStats);
    await StorageService.saveStats(newStats);
  };

  const updateUserProgress = async (updates: Partial<UserProgress['stats']>) => {
    const updatedProgress = { ...userProgress };
    updatedProgress.stats = { ...updatedProgress.stats, ...updates };

    // Check for newly unlocked achievements
    const { updatedAchievements, newlyUnlocked } = checkAchievements(
      updatedProgress,
      updatedProgress.achievements
    );

    updatedProgress.achievements = updatedAchievements;

    // Add XP from newly unlocked achievements
    if (newlyUnlocked.length > 0) {
      const totalXpEarned = newlyUnlocked.reduce((sum, ach) => sum + ach.xpReward, 0);
      const progressWithXp = await StorageService.addXP(totalXpEarned);
      updatedProgress.xp = progressWithXp.xp;
      updatedProgress.level = progressWithXp.level;

      // Show unlock modals
      setNewlyUnlockedAchievements(newlyUnlocked);
    }

    setUserProgress(updatedProgress);
    await StorageService.saveUserProgress(updatedProgress);
  };

  const updateDailyChallenges = async (statsUpdate: Partial<DailyChallengeProgress['dailyStats']>) => {
    if (!dailyChallenges) return;

    // Update daily stats
    const updatedDailyStats = {
      ...dailyChallenges.dailyStats,
      ...statsUpdate,
    };

    // Update challenge progress based on new stats
    const updatedProgress = updateChallengeProgress(dailyChallenges, updatedDailyStats);

    // Check for newly completed challenges and award XP
    const newlyCompleted = updatedProgress.challenges.filter(
      (c, i) => c.completed && !dailyChallenges.challenges[i].completed
    );

    if (newlyCompleted.length > 0) {
      const totalXpEarned = newlyCompleted.reduce((sum, c) => sum + c.xpReward, 0);
      await StorageService.addXP(totalXpEarned);
      const updatedUserProgress = await StorageService.getUserProgress();
      setUserProgress(updatedUserProgress);
    }

    setDailyChallenges(updatedProgress);
    await StorageService.saveDailyChallenges(updatedProgress);
  };

  const handleTutorialComplete = async () => {
    await StorageService.setTutorialSeen();
    navigateToScreen('mode');
  };

  const handleModeSelect = (mode: GameMode) => {
    setGameMode(mode);
    if (settings.lastMode !== mode) {
      saveSettings({ ...settings, lastMode: mode });
    }
    navigateToScreen('level');
  };

  const handleLevelSelect = (level: IntensityLevel) => {
    setIntensityLevel(level);
    if (settings.lastLevel !== level) {
      saveSettings({ ...settings, lastLevel: level });
    }
    navigateToScreen('game');
  };

  const handlePlayerSelected = (player: Player, target?: Player, context?: GroupInteractionContext) => {
    setSelectedPlayer(player);
    setTargetPlayer(target || null);
    setGroupContext(context || null);

    // Update stats - track this player
    const newStats = { ...stats };
    newStats.totalRounds += 1;

    // Helper to ensure player exists in session stats
    const trackPlayer = (p: Player) => {
      let pStat = newStats.currentSession.find(s => s.playerId === p.id);
      if (!pStat) {
        pStat = {
          playerId: p.id,
          color: p.color,
          timesSelected: 0,
          daresCompleted: 0,
          daresSkipped: 0,
        };
        newStats.currentSession.push(pStat);
      }
      pStat.timesSelected += 1;
    };

    if (context?.pairs && context.pairs.length > 0) {
      context.pairs.forEach(pair => {
        trackPlayer(pair.player1);
        trackPlayer(pair.player2);
      });
    } else {
      trackPlayer(player);
      if (target) {
        trackPlayer(target);
      }
    }

    newStats.totalPlayers = Math.max(newStats.totalPlayers, newStats.currentSession.length);
    saveStats(newStats);

    // Update user progress for achievements
    updateUserProgress({
      timesSelected: userProgress.stats.timesSelected + 1,
    });

    // Update daily challenges - round played
    if (dailyChallenges) {
      updateDailyChallenges({
        roundsPlayed: dailyChallenges.dailyStats.roundsPlayed + 1,
        modeStats: {
          ...dailyChallenges.dailyStats.modeStats,
          [gameMode]: (dailyChallenges.dailyStats.modeStats[gameMode] || 0) + 1,
        },
      });
    }

    navigateToScreen('question');
  };

  const updateLiveSessionScore = (
    player: Player,
    outcome: 'complete' | 'skip' | 'punishment'
  ) => {
    const isEn = settings.language === 'en';
    const label =
      player.name?.trim() ||
      (player.gender === 'female'
        ? isEn
          ? 'Her ♀️'
          : 'Ella ♀️'
        : player.gender === 'male'
        ? isEn
          ? 'Him ♂️'
          : 'Él ♂️'
        : `${isEn ? 'Player' : 'Jugador'} ${player.id % 100}`);
    const key = player.name?.trim() ? `name:${player.name.trim().toLowerCase()}` : `id:${player.id}`;
    const basePoints = intensityLevel === 'extreme' ? 25 : intensityLevel === 'spicy' ? 15 : 10;

    setSessionScores(prev => {
      const next = prev.map(e => ({ ...e }));
      let entry = next.find(e => e.key === key);
      if (!entry) {
        entry = {
          key,
          name: label,
          color: player.color,
          points: 0,
          completed: 0,
          skipped: 0,
          drinks: 0,
          streak: 0,
          bestStreak: 0,
        };
        next.push(entry);
      }

      if (outcome === 'complete') {
        entry.completed += 1;
        entry.streak += 1;
        entry.bestStreak = Math.max(entry.bestStreak, entry.streak);
        const streakBonus = entry.streak >= 2 ? 5 : 0;
        entry.points += basePoints + streakBonus;
      } else if (outcome === 'punishment') {
        entry.drinks += 1;
        entry.streak = 0;
        entry.points += 5;
      } else {
        entry.skipped += 1;
        entry.streak = 0;
      }
      return next;
    });
  };

  const markQuestionSeen = (questionId: string) => {
    if (!questionId) return;
    setUsedQuestionIds(prev => {
      const next = [...prev.filter(id => id !== questionId), questionId].slice(-600);
      StorageService.saveUsedQuestionIds(next);
      return next;
    });
  };

  const handleResetUsedQuestions = async () => {
    setUsedQuestionIds([]);
    await StorageService.clearUsedQuestionIds();
  };

  const handleQuestionComplete = (
    questionId: string,
    category?: string,
    wasPunishment?: boolean,
    elapsedSeconds?: number
  ) => {
    if (!selectedPlayer) {
      navigateToScreen('game');
      return;
    }

    try {
      // Mark question as seen (deduplicated & persisted in chronological LRU order)
      markQuestionSeen(questionId);

      // Update live party scoreboard
      updateLiveSessionScore(selectedPlayer, wasPunishment ? 'punishment' : 'complete');

      // Increment session round count & check progressive auto-escalation
      const nextRoundCount = sessionRoundCount + 1;
      setSessionRoundCount(nextRoundCount);
      if (settings.autoEscalate) {
        const every = settings.escalateEveryRounds || 4;
        const isEn = settings.language === 'en';
        if (nextRoundCount > 0 && nextRoundCount % every === 0) {
          if (intensityLevel === 'love') {
            setIntensityLevel('mild');
            soundManager.playSound('levelUp');
            showEscalationBanner(
              isEn
                ? '📈 Heating up! Now on MILD level 🌶️'
                : '📈 ¡Subió la temperatura! Ahora en nivel SUAVE 🌶️'
            );
          } else if (intensityLevel === 'mild') {
            setIntensityLevel('spicy');
            soundManager.playSound('levelUp');
            showEscalationBanner(
              isEn
                ? '📈 Heating up! Now on SPICY level 🌶️🌶️'
                : '📈 ¡Subió la temperatura! Ahora en nivel PICANTE 🌶️🌶️'
            );
          } else if (intensityLevel === 'spicy') {
            setIntensityLevel('extreme');
            soundManager.playSound('levelUp');
            showEscalationBanner(
              isEn
                ? '🔥 Max heat! Now on EXTREME level 🌶️🌶️🌶️'
                : '🔥 ¡Temperatura al máximo! Ahora en nivel EXTREMO 🌶️🌶️🌶️'
            );
          }
        }
      }

      // Update stats
      const newStats = {
        ...stats,
        levelDistribution: { ...stats.levelDistribution },
        categoryDistribution: { ...stats.categoryDistribution },
        currentSession: stats.currentSession.map(p => ({ ...p })),
      };
      newStats.levelDistribution[intensityLevel] = (newStats.levelDistribution[intensityLevel] || 0) + 1;
      if (category && category in newStats.categoryDistribution) {
        const catKey = category as keyof typeof newStats.categoryDistribution;
        newStats.categoryDistribution[catKey] += 1;
      }

      const playerStat = newStats.currentSession.find(p => p.playerId === selectedPlayer.id);
      if (playerStat) {
        playerStat.daresCompleted += 1;
      }

      saveStats(newStats);

      // Update user progress for achievements
      const newConsecutive = userProgress.stats.consecutiveCompletions + 1;
      const updatedLevels = new Set(userProgress.stats.levelsPlayed);
      updatedLevels.add(intensityLevel);

      const updatedCategories = new Set(userProgress.stats.categoriesPlayed);
      if (category) {
        updatedCategories.add(category as any);
      }

      const validElapsed =
        typeof elapsedSeconds === 'number' && Number.isFinite(elapsedSeconds) && elapsedSeconds > 0
          ? elapsedSeconds
          : undefined;
      const nextFastestOverall =
        validElapsed !== undefined
          ? Math.min(userProgress.stats.fastestCompletion || 999, validElapsed)
          : userProgress.stats.fastestCompletion;
      const nextLongestSession = Math.max(userProgress.stats.longestSession || 0, nextRoundCount);

      updateUserProgress({
        totalRounds: userProgress.stats.totalRounds + 1,
        totalDaresCompleted: userProgress.stats.totalDaresCompleted + 1,
        consecutiveCompletions: newConsecutive,
        maxConsecutiveCompletions: Math.max(newConsecutive, userProgress.stats.maxConsecutiveCompletions),
        fastestCompletion: nextFastestOverall,
        longestSession: nextLongestSession,
        levelsPlayed: updatedLevels,
        categoriesPlayed: updatedCategories,
      });

      // Update daily challenges - dare completed
      if (dailyChallenges) {
        const updatedLevelStats = {
          ...dailyChallenges.dailyStats.levelStats,
          [intensityLevel]: (dailyChallenges.dailyStats.levelStats[intensityLevel] || 0) + 1,
        };

        const updatedCategoryStats = category
          ? {
              ...dailyChallenges.dailyStats.categoryStats,
              [category]: (dailyChallenges.dailyStats.categoryStats[category as keyof typeof dailyChallenges.dailyStats.categoryStats] || 0) + 1,
            }
          : dailyChallenges.dailyStats.categoryStats;

        const nextFastestDaily =
          validElapsed !== undefined
            ? Math.min(dailyChallenges.dailyStats.fastestCompletion || 999, validElapsed)
            : dailyChallenges.dailyStats.fastestCompletion;

        updateDailyChallenges({
          daresCompleted: dailyChallenges.dailyStats.daresCompleted + 1,
          consecutiveCompletions: dailyChallenges.dailyStats.consecutiveCompletions + 1,
          fastestCompletion: nextFastestDaily,
          levelStats: updatedLevelStats,
          categoryStats: updatedCategoryStats,
        });
      }
    } catch (err) {
      console.error('Error updating progress on question completion:', err);
    } finally {
      // Move to next round
      setSelectedPlayer(null);
      setGroupContext(null);
      navigateToScreen('game');
    }
  };

  const handleQuestionSkip = (questionId: string) => {
    if (!selectedPlayer) {
      navigateToScreen('game');
      return;
    }

    // Mark question as seen
    markQuestionSeen(questionId);

    // Update live party scoreboard
    updateLiveSessionScore(selectedPlayer, 'skip');
    setSessionRoundCount(prev => prev + 1);

    // Update skip count for this player
    const newSkipCounts = new Map(playerSkipCounts);
    const currentSkips = newSkipCounts.get(selectedPlayer.id) || 0;
    newSkipCounts.set(selectedPlayer.id, currentSkips + 1);
    setPlayerSkipCounts(newSkipCounts);

    // Update stats
    const newStats = {
      ...stats,
      currentSession: stats.currentSession.map(p => ({ ...p })),
    };
    const playerStat = newStats.currentSession.find(p => p.playerId === selectedPlayer.id);
    if (playerStat) {
      playerStat.daresSkipped += 1;
    }

    saveStats(newStats);

    // Update user progress for achievements - reset consecutive completions
    updateUserProgress({
      totalDaresSkipped: userProgress.stats.totalDaresSkipped + 1,
      consecutiveCompletions: 0,
    });

    // Update daily challenges - reset consecutive completions
    if (dailyChallenges) {
      updateDailyChallenges({
        consecutiveCompletions: 0,
      });
    }

    // Move to next round
    setSelectedPlayer(null);
    setGroupContext(null);
    navigateToScreen('game');
  };

  const handleBackToMode = () => {
    navigateToScreen('mode');
    setSelectedPlayer(null);
    setGroupContext(null);
    setPlayerSkipCounts(new Map());
  };

  const handleBackToLevel = () => {
    navigateToScreen('level');
    setSelectedPlayer(null);
  };

  const handleLevelUp = () => {
    if (intensityLevel === 'love') {
      setIntensityLevel('mild');
      soundManager.playSound('levelUp');
    } else if (intensityLevel === 'mild') {
      setIntensityLevel('spicy');
      soundManager.playSound('levelUp');
    } else if (intensityLevel === 'spicy') {
      setIntensityLevel('extreme');
      soundManager.playSound('levelUp');
    }
  };

  const handleLevelDown = () => {
    if (intensityLevel === 'extreme') {
      setIntensityLevel('spicy');
      soundManager.playSound('levelDown');
    } else if (intensityLevel === 'spicy') {
      setIntensityLevel('mild');
      soundManager.playSound('levelDown');
    } else if (intensityLevel === 'mild') {
      setIntensityLevel('love');
      soundManager.playSound('levelDown');
    }
  };

  const handleUpdateCustomNames = async (names: string[]) => {
    setCustomNames(names);
    await StorageService.savePlayerNames(names);
  };

  const handleOpenTutorial = () => {
    navigateToScreen('tutorial');
  };

  const handleChangeLevel = () => {
    navigateToScreen('level');
  };

  const handleOpenSettings = () => {
    navigateToScreen('settings');
  };

  const handleOpenStats = () => {
    navigateToScreen('stats');
  };

  const handleOpenAchievements = () => {
    navigateToScreen('achievements');
  };

  const handleOpenCustomQuestions = () => {
    navigateToScreen('customQuestions');
  };

  const handleOpenDailyChallenges = () => {
    navigateToScreen('dailyChallenges');
  };

  const handleOpenThemes = () => {
    navigateToScreen('themes');
  };

  const handleSelectTheme = async (themeName: ThemeName) => {
    await saveSettings({ ...settings, selectedTheme: themeName });
  };

  const isAudioEnabled = settings.soundEnabled || settings.musicEnabled;

  const handleToggleSound = async () => {
    const nextEnabled = !isAudioEnabled;
    await saveSettings({
      ...settings,
      soundEnabled: nextEnabled,
      musicEnabled: nextEnabled,
    });
  };

  const handleChangeLanguage = async (language: Language) => {
    await saveSettings({ ...settings, language });
  };

  const handleToggleFavorite = async (questionId: string) => {
    const next = favoriteQuestionIds.includes(questionId)
      ? favoriteQuestionIds.filter(id => id !== questionId)
      : [...favoriteQuestionIds, questionId];
    setFavoriteQuestionIds(next);
    await StorageService.saveFavoriteQuestionIds(next);
  };

  const handleHideQuestion = async (questionId: string) => {
    if (hiddenQuestionIds.includes(questionId)) return;
    const next = [...hiddenQuestionIds, questionId];
    setHiddenQuestionIds(next);
    await StorageService.saveHiddenQuestionIds(next);
  };

  const handleRestoreHidden = async (questionId: string) => {
    const next = hiddenQuestionIds.filter(id => id !== questionId);
    setHiddenQuestionIds(next);
    await StorageService.saveHiddenQuestionIds(next);
  };

  const handleImportQuestions = async (imported: Question[]) => {
    const merged = [...customQuestions, ...imported];
    setCustomQuestions(merged);
    await StorageService.saveCustomQuestions(merged);
  };

  const handleResetSessionScores = () => {
    setSessionScores([]);
    setSessionRoundCount(0);
    setCoupleTurnIndex(0);
  };

  const handleShareSuccess = () => {
    updateUserProgress({
      sharesCount: userProgress.stats.sharesCount + 1,
    });
    if (dailyChallenges) {
      updateDailyChallenges({
        sharesCount: dailyChallenges.dailyStats.sharesCount + 1,
      });
    }
  };

  const handleCloseAchievementModal = () => {
    // Remove the first achievement from the queue
    setNewlyUnlockedAchievements(prev => prev.slice(1));
  };

  const handleQuickPlay = () => {
    const mode = settings.lastMode || 'hetero';
    const level = settings.lastLevel || 'mild';
    setGameMode(mode);
    setIntensityLevel(level);
    navigateToScreen('game');
    soundManager.playSound('tap');
  };

  const handleQuickLove = () => {
    setGameMode('couple');
    setIntensityLevel('love');
    saveSettings({ ...settings, lastMode: 'couple', lastLevel: 'love' });
    navigateToScreen('game');
    soundManager.playSound('tap');
  };

  const handleQuickLevel = (level: IntensityLevel) => {
    const mode: GameMode = level === 'love' ? 'couple' : settings.lastMode || 'hetero';
    setGameMode(mode);
    setIntensityLevel(level);
    saveSettings({ ...settings, lastMode: mode, lastLevel: level });
    navigateToScreen('game');
    soundManager.playSound('tap');
  };

  const handleResetStats = async () => {
    await StorageService.resetStats();
    const newStats = await StorageService.getStats();
    setStats(newStats);
  };

  const handleAddCustomQuestion = async (question: Question) => {
    await StorageService.addCustomQuestion(question);
    const questions = await StorageService.getCustomQuestions();
    setCustomQuestions(questions);
  };

  const handleDeleteCustomQuestion = async (id: string) => {
    await StorageService.deleteCustomQuestion(id);
    const questions = await StorageService.getCustomQuestions();
    setCustomQuestions(questions);
  };

  if (isLoading) {
    return <LoadingScreen />;
  }

  return (
    <LanguageProvider language={settings.language || 'es'} onChangeLanguage={handleChangeLanguage}>
    <ThemeProvider themeName={settings.selectedTheme}>
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="light" />

      {/* Tutorial Screen */}
      {currentScreen === 'tutorial' && (
        <ScreenTransition
          visible={true}
          type={getScreenTransition('tutorial').type}
          direction={getScreenTransition('tutorial').direction}
          duration={300}
        >
          <InteractiveOnboardingScreen onComplete={handleTutorialComplete} />
        </ScreenTransition>
      )}

      {/* Mode Selection Screen */}
      {currentScreen === 'mode' && (
        <ScreenTransition
          visible={true}
          type={getScreenTransition('mode').type}
          direction={getScreenTransition('mode').direction}
          duration={300}
        >
          <ModeSelectionScreen
            onSelectMode={handleModeSelect}
            onQuickPlay={handleQuickPlay}
            onQuickLove={handleQuickLove}
            onQuickLevel={handleQuickLevel}
            onOpenSettings={handleOpenSettings}
            onOpenStats={handleOpenStats}
            onOpenAchievements={handleOpenAchievements}
            onOpenDailyChallenges={handleOpenDailyChallenges}
            onOpenThemes={handleOpenThemes}
            onOpenTutorial={handleOpenTutorial}
            soundEnabled={isAudioEnabled}
            onToggleSound={handleToggleSound}
            userLevel={userProgress.level}
            lastMode={settings.lastMode}
            lastLevel={settings.lastLevel}
            dailyCompletedCount={dailyChallenges ? dailyChallenges.challenges.filter(c => c.completed).length : 0}
            dailyTotalCount={dailyChallenges ? dailyChallenges.challenges.length : 0}
          />
        </ScreenTransition>
      )}

      {/* Level Selection Screen */}
      {currentScreen === 'level' && (
        <ScreenTransition
          visible={true}
          type={getScreenTransition('level').type}
          direction={getScreenTransition('level').direction}
          duration={300}
        >
          <LevelSelectionScreen
            settings={settings}
            onUpdateSettings={saveSettings}
            onSelectLevel={handleLevelSelect}
            onBack={handleBackToMode}
            soundEnabled={isAudioEnabled}
            onToggleSound={handleToggleSound}
          />
        </ScreenTransition>
      )}

      {/* Game Screen */}
      {currentScreen === 'game' && (
        <ScreenTransition
          visible={true}
          type={getScreenTransition('game').type}
          direction={getScreenTransition('game').direction}
          duration={300}
        >
          <ImprovedGameScreen
            mode={gameMode}
            level={intensityLevel}
            customNames={customNames}
            onUpdateCustomNames={handleUpdateCustomNames}
            sessionScores={sessionScores}
            sessionRoundCount={sessionRoundCount}
            autoEscalate={Boolean(settings.autoEscalate)}
            escalationBanner={escalationBanner}
            onDismissEscalation={() => setEscalationBanner(null)}
            coupleTurnIndex={coupleTurnIndex}
            onAdvanceCoupleTurn={() => setCoupleTurnIndex(prev => prev + 1)}
            onResetSessionScores={handleResetSessionScores}
            soundEnabled={isAudioEnabled}
            onToggleSound={handleToggleSound}
            onPlayerSelected={handlePlayerSelected}
            onBack={handleBackToLevel}
            onChangeLevel={handleChangeLevel}
          />
        </ScreenTransition>
      )}

      {/* Question Screen */}
      {currentScreen === 'question' && (
        <ScreenTransition
          visible={true}
          type={getScreenTransition('question').type}
          direction={getScreenTransition('question').direction}
          duration={300}
        >
          {selectedPlayer && (
            <ImprovedQuestionScreen
              player={selectedPlayer}
              targetPlayer={targetPlayer}
              groupContext={groupContext}
              mode={gameMode}
              level={intensityLevel}
              settings={settings}
              customQuestions={customQuestions}
              usedQuestionIds={settings.avoidRepetition ? usedQuestionIds : []}
              onQuestionSeen={markQuestionSeen}
              favoriteQuestionIds={favoriteQuestionIds}
              hiddenQuestionIds={hiddenQuestionIds}
              onToggleFavorite={handleToggleFavorite}
              onHideQuestion={handleHideQuestion}
              onShareSuccess={handleShareSuccess}
              sessionScores={sessionScores}
              sessionRoundCount={sessionRoundCount}
              onResetSessionScores={handleResetSessionScores}
              soundEnabled={isAudioEnabled}
              onToggleSound={handleToggleSound}
              skipCount={playerSkipCounts.get(selectedPlayer.id) || 0}
              onComplete={handleQuestionComplete}
              onSkip={handleQuestionSkip}
              onChangeLevelUp={handleLevelUp}
              onChangeLevelDown={handleLevelDown}
              canLevelUp={intensityLevel !== 'extreme'}
              canLevelDown={intensityLevel !== 'love'}
            />
          )}
        </ScreenTransition>
      )}

      {/* Settings Screen */}
      {currentScreen === 'settings' && (
        <ScreenTransition
          visible={true}
          type={getScreenTransition('settings').type}
          direction={getScreenTransition('settings').direction}
          duration={300}
        >
          <SettingsScreen
            settings={settings}
            onUpdateSettings={saveSettings}
            onBack={() => navigateToScreen('mode')}
            onResetStats={handleResetStats}
            onResetSeenQuestions={handleResetUsedQuestions}
            seenQuestionsCount={usedQuestionIds.length}
            onOpenCustomQuestions={handleOpenCustomQuestions}
            onOpenThemes={handleOpenThemes}
            onOpenTutorial={handleOpenTutorial}
          />
        </ScreenTransition>
      )}

      {/* Themes Screen */}
      {currentScreen === 'themes' && (
        <ScreenTransition
          visible={true}
          type={getScreenTransition('themes').type}
          direction={getScreenTransition('themes').direction}
          duration={300}
        >
          <ThemesScreen
            currentTheme={settings.selectedTheme}
            userProgress={userProgress}
            onSelectTheme={handleSelectTheme}
            onBack={() => navigateToScreen(previousScreen === 'settings' ? 'settings' : 'mode')}
          />
        </ScreenTransition>
      )}

      {/* Stats Screen */}
      {currentScreen === 'stats' && (
        <ScreenTransition
          visible={true}
          type={getScreenTransition('stats').type}
          direction={getScreenTransition('stats').direction}
          duration={300}
        >
          <StatsScreen
            stats={stats}
            sessionScores={sessionScores}
            onBack={() => navigateToScreen('mode')}
          />
        </ScreenTransition>
      )}

      {/* Custom Questions Screen */}
      {currentScreen === 'customQuestions' && (
        <ScreenTransition
          visible={true}
          type={getScreenTransition('customQuestions').type}
          direction={getScreenTransition('customQuestions').direction}
          duration={300}
        >
          <CustomQuestionsScreen
            customQuestions={customQuestions}
            favoriteQuestionIds={favoriteQuestionIds}
            hiddenQuestionIds={hiddenQuestionIds}
            onAddQuestion={handleAddCustomQuestion}
            onImportQuestions={handleImportQuestions}
            onDeleteQuestion={handleDeleteCustomQuestion}
            onToggleFavorite={handleToggleFavorite}
            onRestoreHidden={handleRestoreHidden}
            onBack={() => navigateToScreen('settings')}
          />
        </ScreenTransition>
      )}

      {/* Achievements Screen */}
      {currentScreen === 'achievements' && (
        <ScreenTransition
          visible={true}
          type={getScreenTransition('achievements').type}
          direction={getScreenTransition('achievements').direction}
          duration={300}
        >
          <AchievementsScreen
            userProgress={userProgress}
            onBack={() => navigateToScreen('mode')}
          />
        </ScreenTransition>
      )}

      {/* Daily Challenges Screen */}
      {dailyChallenges && currentScreen === 'dailyChallenges' && (
        <ScreenTransition
          visible={true}
          type={getScreenTransition('dailyChallenges').type}
          direction={getScreenTransition('dailyChallenges').direction}
          duration={300}
        >
          <DailyChallengesScreen
            challengeProgress={dailyChallenges}
            onBack={() => navigateToScreen('mode')}
          />
        </ScreenTransition>
      )}

      {/* Achievement Unlocked Modal */}
      {newlyUnlockedAchievements.length > 0 && (
        <AchievementUnlockedModal
          key={newlyUnlockedAchievements[0].id}
          achievement={newlyUnlockedAchievements[0]}
          onClose={handleCloseAchievementModal}
        />
      )}

      {/* Offline Mode Indicator */}
      <OfflineIndicator />
    </GestureHandlerRootView>
    </ThemeProvider>
    </LanguageProvider>
  );
}
