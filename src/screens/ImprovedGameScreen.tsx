import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Animated,
  TouchableOpacity,
  GestureResponderEvent,
  NativeSyntheticEvent,
  Platform,
  Modal,
  TextInput,
  ScrollView,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { GameMode, IntensityLevel, Player, GroupInteractionContext, SessionScoreEntry } from '../types';
import { getRandomColor } from '../utils/colors';
import { soundManager } from '../utils/sounds';
import { useTheme } from '../context/ThemeContext';
import RouletteAnimation from '../components/RouletteAnimation';
import RippleEffect from '../components/RippleEffect';
import PulsingCircle from '../components/PulsingCircle';
import BounceAnimation from '../components/BounceAnimation';
import GlowEffect from '../components/GlowEffect';
import AccessibleTouchable from '../components/AccessibleTouchable';
import AlternativeGameModesView from '../components/AlternativeGameModesView';
import PartyScoreboardModal from '../components/PartyScoreboardModal';

// Get dimensions dynamically (will update on orientation change)
const getWindowDimensions = () => Dimensions.get('window');

// Proper types for touch events
interface Touch {
  identifier: number;
  pageX: number;
  pageY: number;
}

interface Props {
  mode: GameMode;
  level: IntensityLevel;
  customNames?: string[];
  onUpdateCustomNames?: (names: string[]) => void;
  sessionScores?: SessionScoreEntry[];
  sessionRoundCount?: number;
  autoEscalate?: boolean;
  coupleTurnIndex?: number;
  onAdvanceCoupleTurn?: () => void;
  onResetSessionScores?: () => void;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  escalationBanner?: string | null;
  onDismissEscalation?: () => void;
  onPlayerSelected: (player: Player, targetPlayer?: Player, groupContext?: GroupInteractionContext) => void;
  onBack: () => void;
  onChangeLevel: () => void;
}

interface RippleData {
  id: number;
  x: number;
  y: number;
  color: string;
}

export default function ImprovedGameScreen({
  mode,
  level,
  customNames: externalCustomNames,
  onUpdateCustomNames,
  sessionScores = [],
  sessionRoundCount = 0,
  autoEscalate = false,
  coupleTurnIndex = 0,
  onAdvanceCoupleTurn,
  onResetSessionScores,
  soundEnabled = true,
  onToggleSound,
  escalationBanner,
  onDismissEscalation,
  onPlayerSelected,
  onBack,
  onChangeLevel,
}: Props) {
  const { theme } = useTheme();
  const isAlternativeMode = mode === 'couple' || mode === 'roulette';
  const [showScoreboard, setShowScoreboard] = useState(false);
  const [players, setPlayers] = useState<Player[]>([]);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isSelecting, setIsSelecting] = useState(false);
  const [showRoulette, setShowRoulette] = useState(false);
  const [ripples, setRipples] = useState<RippleData[]>([]);
  const [screenWidth, setScreenWidth] = useState(getWindowDimensions().width);
  const [showNamesModal, setShowNamesModal] = useState(false);
  const [localNames, setLocalNames] = useState<string[]>([]);
  const [inputName, setInputName] = useState('');
  const customNames = externalCustomNames ?? localNames;
  const setCustomNames = (nextNames: string[]) => {
    if (onUpdateCustomNames) {
      onUpdateCustomNames(nextNames);
    } else {
      setLocalNames(nextNames);
    }
  };
  const usedColors = useRef<string[]>([]);
  const rippleIdCounter = useRef(0);

  // Track active touches by their identifier
  const activeTouches = useRef<Map<number | string, Player>>(new Map());
  const activeMouseTouchId = useRef<number | null>(null);
  const countdownTimeout = useRef<NodeJS.Timeout | null>(null);
  const countdownInterval = useRef<NodeJS.Timeout | null>(null);
  const rippleTimeouts = useRef<Set<NodeJS.Timeout>>(new Set());
  const containerRef = useRef<View>(null);

  const countdownAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const headerAnim = useRef(new Animated.Value(-50)).current;
  const playerCountAnim = useRef(new Animated.Value(100)).current;

  // Fade-in animation on mount
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.spring(headerAnim, {
        toValue: 0,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Update screen width on orientation change
  useEffect(() => {
    const updateDimensions = () => {
      const newWidth = getWindowDimensions().width;
      setScreenWidth(newWidth);
    };

    const subscription = Dimensions.addEventListener('change', updateDimensions);
    return () => subscription?.remove();
  }, []);

  // Animate player count banner smoothly into view when players join
  useEffect(() => {
    if (players.length > 0 && countdown === null && !showRoulette) {
      Animated.spring(playerCountAnim, {
        toValue: 0,
        tension: 65,
        friction: 9,
        useNativeDriver: true,
      }).start();
    } else {
      playerCountAnim.setValue(30);
    }
  }, [players.length, countdown, showRoulette, playerCountAnim]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      // Clear countdown timeouts/intervals
      if (countdownTimeout.current) {
        clearTimeout(countdownTimeout.current);
        countdownTimeout.current = null;
      }
      if (countdownInterval.current) {
        clearInterval(countdownInterval.current);
        countdownInterval.current = null;
      }
      // Clear all ripple timeouts
      rippleTimeouts.current.forEach(timeout => clearTimeout(timeout));
      rippleTimeouts.current.clear();
    };
  }, []);

  // Keyboard shortcut simulator for desktop:
  // Keys 1-5 simulate left side (e.g. Female in hetero mode)
  // Keys 6-0 simulate right side (e.g. Male in hetero mode)
  const cancelCountdown = useCallback(() => {
    if (countdownTimeout.current) {
      clearTimeout(countdownTimeout.current);
      countdownTimeout.current = null;
    }
    if (countdownInterval.current) {
      clearInterval(countdownInterval.current);
      countdownInterval.current = null;
    }
    setCountdown(null);
  }, []);

  const handleClearTouches = useCallback(() => {
    activeTouches.current.clear();
    setPlayers([]);
    cancelCountdown();
    usedColors.current = [];
  }, [cancelCountdown]);

  const startCountdown = useCallback(() => {
    if (countdownInterval.current) {
      clearInterval(countdownInterval.current);
    }
    setCountdown(3);
    soundManager.playSound('heartbeat');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    countdownInterval.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev === null || prev <= 1) {
          if (countdownInterval.current) {
            clearInterval(countdownInterval.current);
            countdownInterval.current = null;
          }
          setIsSelecting(true);
          setShowRoulette(true);
          soundManager.playSound('roulette');
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          return null;
        }

        const nextVal = prev - 1;
        // Escalating haptic feedback and heartbeat as time runs down
        if (nextVal === 2) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          soundManager.playSound('heartbeat');
        } else if (nextVal === 1) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          soundManager.playSound('heartbeat');
        }

        // Bounce animation on countdown
        Animated.sequence([
          Animated.timing(countdownAnim, {
            toValue: 1.25,
            duration: 100,
            useNativeDriver: true,
          }),
          Animated.timing(countdownAnim, {
            toValue: 1,
            duration: 100,
            useNativeDriver: true,
          }),
        ]).start();

        return nextVal;
      });
    }, 1000);
  }, [countdownAnim]);

  const evaluateCountdownEligibility = useCallback((currentPlayers: Player[]) => {
    if (currentPlayers.length < 2) {
      cancelCountdown();
      return false;
    }

    if (mode === 'hetero') {
      const hasFemale = currentPlayers.some(p => p.gender === 'female');
      const hasMale = currentPlayers.some(p => p.gender === 'male');
      if (!hasFemale || !hasMale) {
        cancelCountdown();
        return false;
      }
    }

    return true;
  }, [mode, cancelCountdown]);

  const checkCountdownTrigger = useCallback((currentPlayers: Player[]) => {
    if (isSelecting || showRoulette) return;

    const isEligible = evaluateCountdownEligibility(currentPlayers);
    if (!isEligible) return;

    if (countdown === null && countdownTimeout.current === null && countdownInterval.current === null) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      soundManager.playSound('tap');

      countdownTimeout.current = setTimeout(() => {
        countdownTimeout.current = null;
        startCountdown();
      }, 350);
    }
  }, [isSelecting, showRoulette, evaluateCountdownEligibility, countdown, startCountdown]);

  const addRipple = useCallback((x: number, y: number, color: string) => {
    const ripple: RippleData = {
      id: rippleIdCounter.current++,
      x,
      y,
      color,
    };
    setRipples(prev => [...prev, ripple]);

    const timeout = setTimeout(() => {
      setRipples(prev => prev.filter(r => r.id !== ripple.id));
      rippleTimeouts.current.delete(timeout);
    }, 600);
    rippleTimeouts.current.add(timeout);
  }, []);

  const toggleVirtualTouch = useCallback((keyIndex: number) => {
    if (isSelecting || showRoulette) return;

    const virtualId = 1000 + keyIndex; // Distinct numeric ID for keys 1..10
    const dims = getWindowDimensions();
    const width = dims.width;
    const height = dims.height;

    if (activeTouches.current.has(virtualId)) {
      activeTouches.current.delete(virtualId);
      const remaining = Array.from(activeTouches.current.values());
      setPlayers(remaining);
      if (remaining.length < 2) {
        cancelCountdown();
      } else {
        checkCountdownTrigger(remaining);
      }
      return;
    }

    const isLeftSide = keyIndex <= 5;
    const sideSlot = isLeftSide ? keyIndex - 1 : keyIndex - 6; // 0..4
    const totalSlots = 5;

    const yMargin = height * 0.22;
    const availableHeight = height * 0.56;
    const y = yMargin + (availableHeight / (totalSlots - 1)) * sideSlot;
    const x = isLeftSide ? width * 0.25 : width * 0.75;

    const color = getRandomColor(usedColors.current);
    usedColors.current.push(color);

    const player: Player = {
      id: virtualId,
      x,
      y,
      color,
      gender: mode === 'hetero' ? (isLeftSide ? 'female' : 'male') : undefined,
    };

    activeTouches.current.set(virtualId, player);
    addRipple(x, y, color);

    const allPlayers = Array.from(activeTouches.current.values());
    setPlayers(allPlayers);
    if (allPlayers.length >= 2) {
      checkCountdownTrigger(allPlayers);
    }
  }, [isSelecting, showRoulette, mode, cancelCountdown, checkCountdownTrigger, addRipple]);

  // Listen to keyboard on web
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement?.tagName || '').toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea') return;

      const key = e.key;
      let slot: number | null = null;
      if (['1', '2', '3', '4', '5'].includes(key)) {
        slot = parseInt(key, 10);
      } else if (['6', '7', '8', '9'].includes(key)) {
        slot = parseInt(key, 10);
      } else if (key === '0') {
        slot = 10;
      } else if (key === 'Escape' || key === 'c' || key === 'C') {
        e.preventDefault();
        handleClearTouches();
        return;
      }

      if (slot !== null) {
        e.preventDefault();
        toggleVirtualTouch(slot);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleVirtualTouch, handleClearTouches]);

  // Calibrate coordinates relative to container
  const getCoordinatesFromEvent = useCallback((evt: any): { x: number; y: number } | null => {
    if (!evt) return null;

    // 1. If native responder event with locationX/locationY (React Native standard)
    if (typeof evt.locationX === 'number' && typeof evt.locationY === 'number') {
      return { x: evt.locationX, y: evt.locationY };
    }

    // 2. On Web, calibrate relative to containerRef bounding client rect
    if (Platform.OS === 'web' && typeof window !== 'undefined' && containerRef.current) {
      const el = containerRef.current as any;
      if (typeof el.getBoundingClientRect === 'function') {
        const rect = el.getBoundingClientRect();
        const clientX = typeof evt.clientX === 'number' ? evt.clientX : evt.pageX;
        const clientY = typeof evt.clientY === 'number' ? evt.clientY : evt.pageY;
        if (typeof clientX === 'number' && typeof clientY === 'number') {
          return {
            x: clientX - rect.left,
            y: clientY - rect.top,
          };
        }
      }
    }

    const x = evt.clientX ?? evt.pageX;
    const y = evt.clientY ?? evt.pageY;
    if (typeof x === 'number' && typeof y === 'number') {
      return { x, y };
    }

    return null;
  }, []);

  // Multitouch synchronizer across Web & Native
  const syncFingers = useCallback((rawTouches: any[], isEndEvent: boolean = false) => {
    if (isSelecting || showRoulette) return;

    const currentScreenW = screenWidth || getWindowDimensions().width;
    const activeFingerIds = new Set<string | number>();
    let hasChanges = false;

    if (rawTouches && rawTouches.length > 0) {
      for (let i = 0; i < rawTouches.length; i++) {
        const touch = rawTouches[i];
        if (!touch) continue;
        const touchId = touch.identifier !== undefined ? touch.identifier : i;
        activeFingerIds.add(touchId);

        const coords = getCoordinatesFromEvent(touch);
        if (!coords) continue;
        const { x, y } = coords;

        const existingPlayer = activeTouches.current.get(touchId);
        if (existingPlayer) {
          if (Math.abs(existingPlayer.x - x) > 1 || Math.abs(existingPlayer.y - y) > 1) {
            existingPlayer.x = x;
            existingPlayer.y = y;
            if (mode === 'hetero') {
              existingPlayer.gender = x < currentScreenW / 2 ? 'female' : 'male';
            }
            hasChanges = true;
          }
        } else if (!isEndEvent) {
          const color = getRandomColor(usedColors.current);
          usedColors.current.push(color);

          const player: Player = {
            id: touchId,
            x,
            y,
            color,
            gender: mode === 'hetero' ? (x < currentScreenW / 2 ? 'female' : 'male') : undefined,
          };

          activeTouches.current.set(touchId, player);
          addRipple(x, y, color);
          hasChanges = true;
        }
      }
    }

    // Remove any physical touch that is no longer active
    for (const [id] of activeTouches.current.entries()) {
      if (typeof id === 'number' && id >= 1001 && id <= 1010) continue;
      if (id === activeMouseTouchId.current && (!rawTouches || rawTouches.length === 0)) continue;

      if (!activeFingerIds.has(id)) {
        activeTouches.current.delete(id);
        hasChanges = true;
      }
    }

    if (hasChanges) {
      const allPlayers = Array.from(activeTouches.current.values());
      setPlayers(allPlayers);
      if (allPlayers.length < 2) {
        cancelCountdown();
      } else {
        checkCountdownTrigger(allPlayers);
      }
    }
  }, [isSelecting, showRoulette, screenWidth, mode, getCoordinatesFromEvent, addRipple, cancelCountdown, checkCountdownTrigger]);

  // Native DOM touch listeners for web to ensure rock-solid multi-finger tracking
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || isAlternativeMode) return;

    const onNativeTouch = (e: TouchEvent) => {
      // Don't intercept clicks on interactive header buttons
      const target = e.target as HTMLElement | null;
      if (target && (target.closest('button') || target.closest('[role="button"]'))) {
        return;
      }

      if (e.cancelable) {
        e.preventDefault();
      }

      const touches = Array.from(e.touches);
      const isEnd = e.type === 'touchend' || e.type === 'touchcancel';
      syncFingers(touches, isEnd);
    };

    window.addEventListener('touchstart', onNativeTouch, { passive: false });
    window.addEventListener('touchmove', onNativeTouch, { passive: false });
    window.addEventListener('touchend', onNativeTouch, { passive: false });
    window.addEventListener('touchcancel', onNativeTouch, { passive: false });

    return () => {
      window.removeEventListener('touchstart', onNativeTouch);
      window.removeEventListener('touchmove', onNativeTouch);
      window.removeEventListener('touchend', onNativeTouch);
      window.removeEventListener('touchcancel', onNativeTouch);
    };
  }, [syncFingers, isAlternativeMode]);

  const handleMouseClick = (nativeEvt: any) => {
    if (isSelecting || showRoulette) return;
    const coords = getCoordinatesFromEvent(nativeEvt);
    if (!coords) return;
    const { x, y } = coords;
    if (y < 85) return; // Don't place pin inside header area

    const existingEntry = Array.from(activeTouches.current.entries()).find(([_, p]) => {
      const dx = p.x - x;
      const dy = p.y - y;
      return Math.sqrt(dx * dx + dy * dy) < 45;
    });

    if (existingEntry) {
      const [existingId] = existingEntry;
      activeTouches.current.delete(existingId);
      activeMouseTouchId.current = null;
      const allPlayers = Array.from(activeTouches.current.values());
      setPlayers(allPlayers);
      if (allPlayers.length < 2) {
        cancelCountdown();
      } else {
        checkCountdownTrigger(allPlayers);
      }
      return;
    }

    const touchId = Date.now();
    activeMouseTouchId.current = touchId;
    const color = getRandomColor(usedColors.current);
    usedColors.current.push(color);

    const player: Player = {
      id: touchId,
      x,
      y,
      color,
      gender: mode === 'hetero' ? (x < screenWidth / 2 ? 'female' : 'male') : undefined,
    };

    activeTouches.current.set(touchId, player);
    addRipple(x, y, color);

    const allPlayers = Array.from(activeTouches.current.values());
    setPlayers(allPlayers);
    if (allPlayers.length >= 2) {
      checkCountdownTrigger(allPlayers);
    }
  };

  const handleMouseMove = (nativeEvt: any) => {
    if (isSelecting || showRoulette || activeMouseTouchId.current === null) return;
    const coords = getCoordinatesFromEvent(nativeEvt);
    if (!coords) return;
    const { x, y } = coords;

    const existingPlayer = activeTouches.current.get(activeMouseTouchId.current);
    if (existingPlayer) {
      activeTouches.current.set(activeMouseTouchId.current, {
        ...existingPlayer,
        x,
        y,
        gender: mode === 'hetero' ? (x < screenWidth / 2 ? 'female' : 'male') : existingPlayer.gender,
      });
      setPlayers(Array.from(activeTouches.current.values()));
    }
  };

  const handleResponderStart = (evt: GestureResponderEvent) => {
    const nativeEvt = evt.nativeEvent as any;
    const rawTouches = (nativeEvt?.touches || []) as unknown as Touch[];
    if (rawTouches.length > 0) {
      syncFingers(rawTouches as any, false);
    } else if (typeof nativeEvt?.pageX === 'number' || typeof nativeEvt?.clientX === 'number') {
      handleMouseClick(nativeEvt);
    }
  };

  const handleResponderMove = (evt: GestureResponderEvent) => {
    const nativeEvt = evt.nativeEvent as any;
    const rawTouches = (nativeEvt?.touches || []) as unknown as Touch[];
    if (rawTouches.length > 0) {
      syncFingers(rawTouches as any, false);
    } else if (activeMouseTouchId.current !== null && (typeof nativeEvt?.pageX === 'number' || typeof nativeEvt?.clientX === 'number')) {
      handleMouseMove(nativeEvt);
    }
  };

  const handleResponderEnd = (evt: GestureResponderEvent) => {
    const nativeEvt = evt.nativeEvent as any;
    const rawTouches = (nativeEvt?.touches || []) as unknown as Touch[];
    if (rawTouches.length > 0) {
      syncFingers(rawTouches as any, true);
    }
  };

  const handleResponderRelease = (evt: GestureResponderEvent) => {
    activeMouseTouchId.current = null;
    const nativeEvt = evt.nativeEvent as any;
    const rawTouches = (nativeEvt?.touches || []) as unknown as Touch[];
    syncFingers(rawTouches as any, true);
  };

  const handleResponderTerminate = () => {
    activeMouseTouchId.current = null;
    handleClearTouches();
  };

  const handleRouletteComplete = (winner: Player, target?: Player, groupContext?: GroupInteractionContext) => {
    let finalWinner = { ...winner };
    let finalTarget = target ? { ...target } : undefined;
    let finalGroupContext = groupContext ? { ...groupContext } : undefined;

    // If custom names are configured, assign them dynamically (shuffled so each round varies)
    if (customNames.length > 0) {
      const shuffledNames = [...customNames].sort(() => Math.random() - 0.5);
      if (finalWinner && !finalWinner.name) {
        finalWinner.name = shuffledNames[0];
      }
      if (finalTarget && !finalTarget.name && shuffledNames.length > 1) {
        finalTarget.name = shuffledNames[1];
      }
      if (finalGroupContext && finalGroupContext.pairs) {
        let nameIdx = 0;
        finalGroupContext.pairs = finalGroupContext.pairs.map((pair) => {
          const p1Name = shuffledNames[nameIdx % shuffledNames.length];
          nameIdx++;
          const p2Name = shuffledNames[nameIdx % shuffledNames.length];
          nameIdx++;
          return {
            ...pair,
            player1: { ...pair.player1, name: pair.player1.name || p1Name },
            player2: { ...pair.player2, name: pair.player2.name || p2Name },
          };
        });
        if (finalGroupContext.soloPlayer && !finalGroupContext.soloPlayer.name) {
          finalGroupContext.soloPlayer = {
            ...finalGroupContext.soloPlayer,
            name: finalWinner.name || shuffledNames[0],
          };
        }
      }
    }

    onPlayerSelected(finalWinner, finalTarget, finalGroupContext);
    setIsSelecting(false);
    setPlayers([]);
    setShowRoulette(false);
    usedColors.current = [];
    activeTouches.current.clear();
  };

  const getLevelColor = () => {
    switch (level) {
      case 'love': return '#FF75A0';
      case 'mild': return '#34D399';
      case 'spicy': return '#FF6B35';
      case 'extreme': return '#E50914';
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

  const getLevelLabel = () => {
    switch (level) {
      case 'love': return 'ENAMORARSE';
      case 'mild': return 'SUAVE';
      case 'spicy': return 'PICANTE';
      case 'extreme': return 'EXTREMO';
    }
  };

  return (
    <Animated.View
      ref={containerRef}
      style={[styles.container, { opacity: fadeAnim, backgroundColor: theme.colors.background }]}
      onStartShouldSetResponder={() => !isAlternativeMode}
      onMoveShouldSetResponder={() => !isAlternativeMode}
      onResponderGrant={isAlternativeMode ? undefined : handleResponderStart}
      onResponderStart={isAlternativeMode ? undefined : handleResponderStart}
      onResponderMove={isAlternativeMode ? undefined : handleResponderMove}
      onResponderEnd={isAlternativeMode ? undefined : handleResponderEnd}
      onResponderRelease={isAlternativeMode ? undefined : handleResponderRelease}
      onResponderTerminate={isAlternativeMode ? undefined : handleResponderTerminate}
      onResponderTerminationRequest={() => false}
    >
      {/* Animated Header */}
      <Animated.View style={[styles.header, { transform: [{ translateY: headerAnim }] }]}>
        <AccessibleTouchable
          style={styles.backButton}
          onPress={onBack}
          accessibilityLabel="Volver"
          accessibilityHint="Regresar a la selección de nivel"
          accessibilityRole="button"
        >
          <Text style={styles.backButtonText}>← Volver</Text>
        </AccessibleTouchable>

        <View style={styles.headerRightActions}>
          {onToggleSound && (
            <AccessibleTouchable
              style={styles.iconPillButton}
              onPress={onToggleSound}
              accessibilityLabel={soundEnabled ? 'Silenciar audio' : 'Activar audio'}
              accessibilityRole="button"
            >
              <Text style={styles.iconPillText}>{soundEnabled ? '🔊' : '🔇'}</Text>
            </AccessibleTouchable>
          )}

          <AccessibleTouchable
            style={[styles.iconPillButton, sessionRoundCount > 0 && { borderColor: theme.colors.primary }]}
            onPress={() => setShowScoreboard(true)}
            accessibilityLabel="Ver marcador en vivo"
            accessibilityRole="button"
          >
            <Text style={styles.namesButtonText}>🏆{sessionRoundCount > 0 ? ` ${sessionRoundCount}` : ''}</Text>
          </AccessibleTouchable>

          {!isAlternativeMode && (
            <AccessibleTouchable
              style={[
                styles.namesButton,
                customNames.length > 0 && {
                  backgroundColor: 'rgba(255,255,255,0.14)',
                  borderColor: theme.colors.primary,
                },
              ]}
              onPress={() => setShowNamesModal(true)}
              accessibilityLabel="Configurar nombres de jugadores"
              accessibilityHint="Ingresa los nombres de los jugadores para personalizar los retos"
              accessibilityRole="button"
            >
              <Text style={styles.namesButtonText}>
                👥 {customNames.length > 0 ? customNames.length : 'Nombres'}
              </Text>
            </AccessibleTouchable>
          )}

          <AccessibleTouchable
            style={styles.levelButton}
            onPress={onChangeLevel}
            accessibilityLabel={`Cambiar nivel de intensidad. Actual es ${level}`}
            accessibilityHint="Toca para cambiar la intensidad"
            accessibilityRole="button"
          >
            <GlowEffect color={getLevelColor()} intensity={15}>
              <Text style={[styles.levelText, { color: getLevelColor() }]}>
                {autoEscalate ? '📈 ' : ''}{getLevelEmoji()} {getLevelLabel()}
              </Text>
            </GlowEffect>
          </AccessibleTouchable>
        </View>
      </Animated.View>

      {escalationBanner && (
        <TouchableOpacity
          style={[styles.escalationBanner, { borderColor: getLevelColor() }]}
          onPress={onDismissEscalation}
          activeOpacity={0.9}
          accessibilityRole="button"
          accessibilityLabel="Cerrar aviso de subida de intensidad"
        >
          <Text style={styles.escalationBannerText}>{escalationBanner}</Text>
        </TouchableOpacity>
      )}

      {isAlternativeMode ? (
        <AlternativeGameModesView
          mode={mode}
          customNames={customNames}
          onUpdateCustomNames={setCustomNames}
          coupleTurnIndex={coupleTurnIndex}
          onAdvanceCoupleTurn={() => onAdvanceCoupleTurn?.()}
          onPlayerSelected={(winner, target) => onPlayerSelected(winner, target)}
        />
      ) : (
      <>
      {/* Split screen divider for hetero mode */}
      {mode === 'hetero' && (
        <View style={[styles.divider, { left: screenWidth / 2 }]} pointerEvents="none">
          <View style={styles.dividerLine} />
          <Text style={styles.dividerTextLeft}>♀️</Text>
          <Text style={styles.dividerTextRight}>♂️</Text>
        </View>
      )}

      {/* Instruction text */}
      {players.length === 0 && !isSelecting && (
        <BounceAnimation trigger={true}>
          <View style={styles.instructionContainer} pointerEvents="none">
            <Text style={styles.instructionTitle}>¿Listos para jugar?</Text>
            <Text style={styles.instructionText}>
              {Platform.OS === 'web'
                ? 'Haz clic o toca la pantalla para colocar dedos (o teclas 1-0)'
                : 'Todos los jugadores coloquen un dedo en la pantalla'}
            </Text>
            <Text style={styles.instructionSubtext}>
              {Platform.OS === 'web'
                ? 'Mínimo 2 jugadores • Arrastra para mover • [C] limpiar'
                : 'Mínimo 2 jugadores para comenzar'}
            </Text>
          </View>
        </BounceAnimation>
      )}

      {/* Countdown */}
      {countdown !== null && (
        <Animated.View
          style={[
            styles.countdownContainer,
            {
              transform: [{ scale: countdownAnim }],
            },
          ]}
          pointerEvents="none"
        >
          <GlowEffect color="#FF006E" intensity={20}>
            <Text style={styles.countdownText}>{countdown}</Text>
          </GlowEffect>
        </Animated.View>
      )}

      {/* Touch indicators, ripples & pulse overlay with exact coordinate matching */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {players.map((player) => (
          <React.Fragment key={player.id}>
            <View
              style={[
                styles.touchIndicator,
                {
                  left: player.x - 40,
                  top: player.y - 40,
                  backgroundColor: player.color,
                },
              ]}
            >
              <View style={styles.touchInner}>
                <Text style={styles.touchKeyText}>
                  {player.id >= 1001 && player.id <= 1010
                    ? (player.id === 1010 ? '0' : String(player.id - 1000))
                    : (player.gender === 'female' ? '♀️' : player.gender === 'male' ? '♂️' : '✋')}
                </Text>
              </View>
            </View>
            {/* Pulsing effect while waiting */}
            {!showRoulette && countdown === null && (
              <PulsingCircle x={player.x} y={player.y} color={player.color} />
            )}
          </React.Fragment>
        ))}

        {/* Ripple effects */}
        {ripples.map((ripple) => (
          <RippleEffect
            key={ripple.id}
            x={ripple.x}
            y={ripple.y}
            color={ripple.color}
          />
        ))}
      </View>

      {/* Roulette animation */}
      {showRoulette && (
        <RouletteAnimation
          players={players}
          mode={mode}
          onComplete={handleRouletteComplete}
        />
      )}

      {/* Player count */}
      {players.length > 0 && countdown === null && !showRoulette && (() => {
        const hasFemale = players.some(p => p.gender === 'female');
        const hasMale = players.some(p => p.gender === 'male');
        const missingSide = mode === 'hetero' && players.length >= 2 && (!hasFemale || !hasMale);
        const primaryStatus = players.length === 1
          ? '1 jugador detectado — ¡falta 1 más!'
          : missingSide
          ? (!hasFemale ? 'Falta al menos 1 dedo en el lado ♀️' : 'Falta al menos 1 dedo en el lado ♂️')
          : `¡${players.length} jugadores listos! Mantengan la posición`;
        const secondaryStatus = missingSide
          ? 'Coloquen dedos en ambos lados para iniciar'
          : 'No suelten la pantalla...';

        return (
          <Animated.View
            style={[
              styles.playerCountContainer,
              { transform: [{ translateY: playerCountAnim }] },
            ]}
            pointerEvents="none"
          >
            <View style={styles.playerCountCard}>
              <Text style={styles.playerCountText}>{primaryStatus}</Text>
              <Text style={styles.playerCountSubtext}>{secondaryStatus}</Text>
            </View>
          </Animated.View>
        );
      })()}

      {/* Desktop Keyboard HUD Bar (shown on wider web screens) */}
      {Platform.OS === 'web' && screenWidth >= 640 && (
        <View style={styles.desktopHudContainer} pointerEvents="box-none">
          <View style={styles.desktopHudGroup}>
            <Text style={styles.desktopHudTitle}>
              {mode === 'hetero' ? '♀️ Izquierda' : 'Izquierda'} [1 - 5]
            </Text>
            <View style={styles.desktopKeyRow}>
              {[1, 2, 3, 4, 5].map((slot) => {
                const active = players.find((p) => p.id === 1000 + slot);
                return (
                  <TouchableOpacity
                    key={slot}
                    style={[
                      styles.desktopKeyButton,
                      active ? { backgroundColor: active.color, borderColor: '#fff' } : null,
                    ]}
                    onPress={() => toggleVirtualTouch(slot)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.desktopKeyText,
                        active ? styles.desktopKeyTextActive : null,
                      ]}
                    >
                      {slot}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {players.length > 0 && (
            <TouchableOpacity
              style={styles.desktopClearButton}
              onPress={handleClearTouches}
              activeOpacity={0.8}
            >
              <Text style={styles.desktopClearButtonText}>Limpiar (C)</Text>
            </TouchableOpacity>
          )}

          <View style={styles.desktopHudGroup}>
            <Text style={styles.desktopHudTitle}>
              {mode === 'hetero' ? '♂️ Derecha' : 'Derecha'} [6 - 0]
            </Text>
            <View style={styles.desktopKeyRow}>
              {[6, 7, 8, 9, 10].map((slot) => {
                const active = players.find((p) => p.id === 1000 + slot);
                const label = slot === 10 ? '0' : String(slot);
                return (
                  <TouchableOpacity
                    key={slot}
                    style={[
                      styles.desktopKeyButton,
                      active ? { backgroundColor: active.color, borderColor: '#fff' } : null,
                    ]}
                    onPress={() => toggleVirtualTouch(slot)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.desktopKeyText,
                        active ? styles.desktopKeyTextActive : null,
                      ]}
                    >
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      )}
      </>
      )}

      {/* Live Party Scoreboard Modal */}
      <PartyScoreboardModal
        visible={showScoreboard}
        scores={sessionScores}
        roundCount={sessionRoundCount}
        onClose={() => setShowScoreboard(false)}
        onResetSession={() => onResetSessionScores?.()}
      />

      {/* Player Names Setup Modal */}
      <Modal
        visible={showNamesModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowNamesModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>👥 Nombres de Jugadores</Text>
            <Text style={styles.modalSubtitle}>
              Ingresa los nombres de quienes juegan para que los retos salgan con nombres reales:
            </Text>

            <View style={styles.nameInputRow}>
              <TextInput
                style={styles.nameInput}
                placeholder="Nombre (ej. Andrés, Sofía)"
                placeholderTextColor="rgba(255,255,255,0.4)"
                value={inputName}
                onChangeText={setInputName}
                onSubmitEditing={() => {
                  const trimmed = inputName.trim();
                  if (trimmed && !customNames.includes(trimmed)) {
                    setCustomNames([...customNames, trimmed]);
                    setInputName('');
                    soundManager.playSound('tap');
                  }
                }}
              />
              <TouchableOpacity
                style={styles.addNameButton}
                onPress={() => {
                  const trimmed = inputName.trim();
                  if (trimmed && !customNames.includes(trimmed)) {
                    setCustomNames([...customNames, trimmed]);
                    setInputName('');
                    soundManager.playSound('tap');
                  }
                }}
              >
                <Text style={styles.addNameButtonText}>+ Añadir</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.namesList} showsVerticalScrollIndicator={false}>
              {customNames.length === 0 ? (
                <Text style={styles.emptyNamesText}>
                  Sin nombres personalizados aún (se usarán etiquetas por defecto como 'Ella', 'Él' o 'tu pareja').
                </Text>
              ) : (
                <View style={styles.nameTagsContainer}>
                  {customNames.map((name, idx) => (
                    <View key={idx} style={styles.nameTag}>
                      <Text style={styles.nameTagText}>{name}</Text>
                      <TouchableOpacity
                        onPress={() => {
                          setCustomNames(customNames.filter((_, i) => i !== idx));
                          soundManager.playSound('tap');
                        }}
                        style={styles.removeNameBtn}
                      >
                        <Text style={styles.removeNameBtnText}>✕</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>

            <View style={styles.modalActions}>
              {customNames.length > 0 && (
                <TouchableOpacity
                  style={styles.clearNamesBtn}
                  onPress={() => {
                    setCustomNames([]);
                    soundManager.playSound('tap');
                  }}
                >
                  <Text style={styles.clearNamesBtnText}>Borrar Todos</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.closeModalBtn}
                onPress={() => setShowNamesModal(false)}
              >
                <Text style={styles.closeModalBtnText}>Listo ✓</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </Animated.View>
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
    zIndex: 10,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
  },
  iconPillButton: {
    minWidth: 40,
    minHeight: 40,
    paddingHorizontal: 10,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconPillText: {
    fontSize: 16,
  },
  namesButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  namesButtonActive: {
    backgroundColor: 'rgba(229, 9, 20, 0.35)',
    borderColor: '#E50914',
  },
  namesButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  backButton: {
    padding: 10,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 18,
  },
  levelButton: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 18,
    minHeight: 40,
    justifyContent: 'center',
  },
  levelText: {
    fontSize: 14,
    fontWeight: '800',
  },
  escalationBanner: {
    position: 'absolute',
    top: 106,
    alignSelf: 'center',
    zIndex: 40,
    backgroundColor: 'rgba(18, 10, 22, 0.94)',
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 10,
    maxWidth: '90%',
  },
  escalationBannerText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  divider: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    zIndex: 5,
  },
  dividerLine: {
    width: 2,
    height: '100%',
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  dividerTextLeft: {
    position: 'absolute',
    fontSize: 40,
    left: -60,
    top: '50%',
    marginTop: -20,
  },
  dividerTextRight: {
    position: 'absolute',
    fontSize: 40,
    left: 20,
    top: '50%',
    marginTop: -20,
  },
  instructionContainer: {
    position: 'absolute',
    top: '50%',
    left: 0,
    right: 0,
    alignItems: 'center',
    marginTop: -60,
  },
  instructionTitle: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 20,
  },
  instructionText: {
    fontSize: 18,
    color: '#fff',
    opacity: 0.8,
    textAlign: 'center',
    marginBottom: 10,
  },
  instructionSubtext: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.5,
  },
  countdownContainer: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -75,
    marginTop: -75,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,0,110,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 20,
  },
  countdownText: {
    fontSize: 80,
    fontWeight: 'bold',
    color: '#fff',
  },
  touchIndicator: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  touchInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  touchKeyText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
  },
  playerCountContainer: {
    position: 'absolute',
    bottom: 120,
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 25,
  },
  playerCountCard: {
    backgroundColor: 'rgba(12, 12, 18, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: 18,
    paddingHorizontal: 20,
    paddingVertical: 12,
    alignItems: 'center',
  },
  playerCountText: {
    fontSize: 19,
    color: '#fff',
    fontWeight: '800',
    marginBottom: 4,
    textAlign: 'center',
  },
  playerCountSubtext: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
  },
  desktopHudContainer: {
    position: 'absolute',
    bottom: 20,
    left: 18,
    right: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 30,
  },
  desktopHudGroup: {
    backgroundColor: 'rgba(18, 18, 26, 0.88)',
    borderRadius: 18,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 8,
  },
  desktopHudTitle: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 8,
    letterSpacing: 0.6,
    opacity: 0.95,
  },
  desktopKeyRow: {
    flexDirection: 'row',
    gap: 8,
  },
  desktopKeyButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  desktopKeyText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  desktopKeyTextActive: {
    color: '#fff',
    fontWeight: '900',
  },
  desktopClearButton: {
    backgroundColor: '#E50914',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.85)',
    shadowColor: '#E50914',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.6,
    shadowRadius: 10,
    elevation: 8,
  },
  desktopClearButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#12121A',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.2)',
    shadowColor: '#E50914',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 12,
  },
  modalTitle: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 6,
    textAlign: 'center',
  },
  modalSubtitle: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 18,
    lineHeight: 20,
  },
  nameInputRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  nameInput: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: '#fff',
    fontSize: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  addNameButton: {
    backgroundColor: '#E50914',
    borderRadius: 14,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addNameButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
  namesList: {
    maxHeight: 180,
    marginBottom: 18,
  },
  emptyNamesText: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 13,
    textAlign: 'center',
    fontStyle: 'italic',
    paddingVertical: 16,
  },
  nameTagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  nameTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(229, 9, 20, 0.25)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(229, 9, 20, 0.6)',
    gap: 6,
  },
  nameTagText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  removeNameBtn: {
    padding: 2,
  },
  removeNameBtnText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    fontWeight: 'bold',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  clearNamesBtn: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  clearNamesBtnText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    fontWeight: '700',
  },
  closeModalBtn: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 14,
    backgroundColor: '#E50914',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeModalBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
  },
});
