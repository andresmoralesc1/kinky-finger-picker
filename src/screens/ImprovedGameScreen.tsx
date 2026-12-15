import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  useWindowDimensions,
  Animated,
  TouchableOpacity,
  GestureResponderEvent,
  Platform,
  Modal,
  TextInput,
  ScrollView,
  LayoutChangeEvent,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { GameMode, IntensityLevel, Player, GroupInteractionContext, SessionScoreEntry } from '../types';
import { getRandomColor } from '../utils/colors';
import { soundManager } from '../utils/sounds';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import RouletteAnimation from '../components/RouletteAnimation';
import RippleEffect from '../components/RippleEffect';
import FingerTouchNode from '../components/FingerTouchNode';
import BounceAnimation from '../components/BounceAnimation';
import AccessibleTouchable from '../components/AccessibleTouchable';
import AlternativeGameModesView from '../components/AlternativeGameModesView';
import PartyScoreboardModal from '../components/PartyScoreboardModal';
import { OpticAmbientGlow, OPTIC_TONES } from '../components/ui/OpticSurface';
import { ModernIcon } from '../components/ui/ModernIcon';

interface TouchLike {
  identifier: number;
  pageX: number;
  pageY: number;
  clientX?: number;
  clientY?: number;
  locationX?: number;
  locationY?: number;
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

const isJest = Boolean(
  typeof process !== 'undefined' &&
    process.env &&
    (process.env.JEST_WORKER_ID || process.env.NODE_ENV === 'test')
);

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
  const { tr } = useLanguage();
  const { width: winWidth, height: winHeight } = useWindowDimensions();

  const isAlternativeMode = mode === 'couple' || mode === 'roulette';
  const [arenaSize, setArenaSize] = useState({ width: winWidth, height: winHeight });
  const [headerHeight, setHeaderHeight] = useState(84);
  const [showScoreboard, setShowScoreboard] = useState(false);
  const [players, setPlayers] = useState<Player[]>([]);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isSelecting, setIsSelecting] = useState(false);
  const [showRoulette, setShowRoulette] = useState(false);
  const [ripples, setRipples] = useState<RippleData[]>([]);
  const [showNamesModal, setShowNamesModal] = useState(false);
  const [localNames, setLocalNames] = useState<string[]>([]);
  const [inputName, setInputName] = useState('');
  const [dockExpanded, setDockExpanded] = useState(true);

  const arenaWidth = arenaSize.width > 0 ? arenaSize.width : winWidth;
  const arenaHeight = arenaSize.height > 0 ? arenaSize.height : winHeight;
  const isCompact = arenaWidth < 430;
  const isWideWeb = Platform.OS === 'web' && arenaWidth >= 680;
  // On portrait phones in hetero mode, split TOP / BOTTOM so players facing each other never collide hands
  const isPortraitSplit = mode === 'hetero' && arenaHeight > arenaWidth && arenaWidth < 640;
  const ringSize = isCompact ? 94 : 108;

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
  const activeTouches = useRef<Map<number | string, Player>>(new Map());
  const activeMouseTouchId = useRef<number | null>(null);
  const lastNativeTouchTimeRef = useRef<number>(0);
  const countdownTimeout = useRef<NodeJS.Timeout | null>(null);
  const countdownInterval = useRef<NodeJS.Timeout | null>(null);
  const rippleTimeouts = useRef<Set<NodeJS.Timeout>>(new Set());
  const containerRef = useRef<View>(null);
  const prevPlayerCountRef = useRef<number>(0);

  const countdownAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const headerAnim = useRef(new Animated.Value(-24)).current;
  const playerCountAnim = useRef(new Animated.Value(28)).current;

  const isOverlayOpen = showNamesModal || showScoreboard;

  const resolveGenderForPoint = useCallback(
    (x: number, y: number): 'female' | 'male' | undefined => {
      if (mode !== 'hetero') return undefined;
      if (isPortraitSplit) {
        const splitY = headerHeight + (arenaHeight - headerHeight) / 2;
        return y < splitY ? 'female' : 'male';
      }
      return x < arenaWidth / 2 ? 'female' : 'male';
    },
    [mode, isPortraitSplit, arenaWidth, arenaHeight, headerHeight]
  );

  // Sync window resize into arenaSize fallback
  useEffect(() => {
    setArenaSize((prev) =>
      prev.width === winWidth && prev.height === winHeight
        ? prev
        : { width: winWidth, height: winHeight }
    );
  }, [winWidth, winHeight]);

  // Re-evaluate hetero gender assignments cleanly if screen orientation flips
  useEffect(() => {
    if (mode !== 'hetero' || activeTouches.current.size === 0) return;
    let changed = false;
    for (const [id, p] of activeTouches.current.entries()) {
      const nextGender = resolveGenderForPoint(p.x, p.y);
      if (p.gender !== nextGender) {
        activeTouches.current.set(id, { ...p, gender: nextGender });
        changed = true;
      }
    }
    if (changed) {
      setPlayers(Array.from(activeTouches.current.values()));
    }
  }, [mode, isPortraitSplit, resolveGenderForPoint]);

  // Fade-in animation on mount
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 320,
        useNativeDriver: true,
      }),
      Animated.spring(headerAnim, {
        toValue: 0,
        tension: 65,
        friction: 9,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, headerAnim]);

  // Animate player count banner smoothly into view when players join
  useEffect(() => {
    if (players.length > 0 && countdown === null && !showRoulette) {
      Animated.spring(playerCountAnim, {
        toValue: 0,
        tension: 70,
        friction: 9,
        useNativeDriver: true,
      }).start();
    } else {
      playerCountAnim.setValue(28);
    }
  }, [players.length, countdown, showRoulette, playerCountAnim]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (countdownTimeout.current) {
        clearTimeout(countdownTimeout.current);
        countdownTimeout.current = null;
      }
      if (countdownInterval.current) {
        clearInterval(countdownInterval.current);
        countdownInterval.current = null;
      }
      rippleTimeouts.current.forEach((timeout) => clearTimeout(timeout));
      rippleTimeouts.current.clear();
    };
  }, []);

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
    activeMouseTouchId.current = null;
    prevPlayerCountRef.current = 0;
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
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

    Animated.sequence([
      Animated.timing(countdownAnim, { toValue: 1.18, duration: 90, useNativeDriver: true }),
      Animated.spring(countdownAnim, { toValue: 1, tension: 80, friction: 7, useNativeDriver: true }),
    ]).start();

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
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          return null;
        }

        const nextVal = prev - 1;
        if (nextVal === 2) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
          soundManager.playSound('heartbeat');
        } else if (nextVal === 1) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
          soundManager.playSound('heartbeat');
        }

        Animated.sequence([
          Animated.timing(countdownAnim, {
            toValue: 1.24,
            duration: 95,
            useNativeDriver: true,
          }),
          Animated.spring(countdownAnim, {
            toValue: 1,
            tension: 85,
            friction: 7,
            useNativeDriver: true,
          }),
        ]).start();

        return nextVal;
      });
    }, 950);
  }, [countdownAnim]);

  const evaluateCountdownEligibility = useCallback(
    (currentPlayers: Player[]) => {
      if (currentPlayers.length < 2) {
        cancelCountdown();
        return false;
      }

      if (mode === 'hetero') {
        const hasFemale = currentPlayers.some((p) => p.gender === 'female');
        const hasMale = currentPlayers.some((p) => p.gender === 'male');
        if (!hasFemale || !hasMale) {
          cancelCountdown();
          return false;
        }
      }

      return true;
    },
    [mode, cancelCountdown]
  );

  const checkCountdownTrigger = useCallback(
    (currentPlayers: Player[], resetIfJoined: boolean = false) => {
      if (isSelecting || showRoulette) return;

      const isEligible = evaluateCountdownEligibility(currentPlayers);
      if (!isEligible) return;

      // If a latecomer adds a finger while countdown is active, fairly reset to 3
      if (resetIfJoined && (countdown !== null || countdownInterval.current !== null)) {
        cancelCountdown();
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        soundManager.playSound('tap');
        countdownTimeout.current = setTimeout(() => {
          countdownTimeout.current = null;
          startCountdown();
        }, 280);
        return;
      }

      if (countdown === null && countdownTimeout.current === null && countdownInterval.current === null) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
        soundManager.playSound('tap');

        countdownTimeout.current = setTimeout(() => {
          countdownTimeout.current = null;
          startCountdown();
        }, 320);
      }
    },
    [isSelecting, showRoulette, evaluateCountdownEligibility, countdown, cancelCountdown, startCountdown]
  );

  const addRipple = useCallback((x: number, y: number, color: string) => {
    const ripple: RippleData = {
      id: rippleIdCounter.current++,
      x,
      y,
      color,
    };
    setRipples((prev) => [...prev.slice(-12), ripple]);

    const timeout = setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== ripple.id));
      rippleTimeouts.current.delete(timeout);
    }, 560);
    rippleTimeouts.current.add(timeout);
  }, []);

  const toggleVirtualTouch = useCallback(
    (keyIndex: number) => {
      if (isSelecting || showRoulette || isOverlayOpen) return;

      const virtualId = 1000 + keyIndex;
      if (activeTouches.current.has(virtualId)) {
        activeTouches.current.delete(virtualId);
        const remaining = Array.from(activeTouches.current.values());
        prevPlayerCountRef.current = remaining.length;
        setPlayers(remaining);
        if (remaining.length < 2) {
          cancelCountdown();
        } else {
          checkCountdownTrigger(remaining, false);
        }
        return;
      }

      const isZoneA = keyIndex <= 5;
      const sideSlot = isZoneA ? keyIndex - 1 : keyIndex - 6; // 0..4
      const totalSlots = 5;

      let x: number;
      let y: number;

      if (isPortraitSplit) {
        const usableH = Math.max(240, arenaHeight - headerHeight - 90);
        const halfH = usableH / 2;
        const marginX = Math.max(56, arenaWidth * 0.16);
        const spanX = Math.max(80, arenaWidth - marginX * 2);
        x = marginX + (spanX / (totalSlots - 1)) * sideSlot;
        y = isZoneA
          ? headerHeight + halfH * 0.5
          : headerHeight + halfH + halfH * 0.5;
      } else {
        const topSafe = headerHeight + 56;
        const bottomSafe = isWideWeb ? 136 : 96;
        const usableH = Math.max(180, arenaHeight - topSafe - bottomSafe);
        y = topSafe + (usableH / (totalSlots - 1)) * sideSlot;
        x = isZoneA ? arenaWidth * 0.26 : arenaWidth * 0.74;
      }

      const color = getRandomColor(usedColors.current);
      usedColors.current.push(color);

      const player: Player = {
        id: virtualId,
        x,
        y,
        color,
        gender: mode === 'hetero' ? (isZoneA ? 'female' : 'male') : undefined,
      };

      activeTouches.current.set(virtualId, player);
      addRipple(x, y, color);

      const allPlayers = Array.from(activeTouches.current.values());
      const joined = allPlayers.length > prevPlayerCountRef.current;
      prevPlayerCountRef.current = allPlayers.length;
      setPlayers(allPlayers);
      if (allPlayers.length >= 2) {
        checkCountdownTrigger(allPlayers, joined);
      }
    },
    [
      isSelecting,
      showRoulette,
      isOverlayOpen,
      isPortraitSplit,
      arenaWidth,
      arenaHeight,
      headerHeight,
      isWideWeb,
      mode,
      cancelCountdown,
      checkCountdownTrigger,
      addRipple,
    ]
  );

  // Listen to keyboard on web
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || isAlternativeMode || isOverlayOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement?.tagName || '').toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea') return;

      const key = e.key;
      let slot: number | null = null;
      if (['1', '2', '3', '4', '5', '6', '7', '8', '9'].includes(key)) {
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
  }, [toggleVirtualTouch, handleClearTouches, isAlternativeMode, isOverlayOpen]);

  // Calibrate coordinates relative to container
  const getCoordinatesFromEvent = useCallback((evt: any): { x: number; y: number } | null => {
    if (!evt) return null;

    // On Web, always calibrate relative to containerRef bounding client rect for pixel-exact alignment
    if (Platform.OS === 'web' && typeof window !== 'undefined' && containerRef.current) {
      const el = containerRef.current as any;
      if (typeof el.getBoundingClientRect === 'function') {
        const rect = el.getBoundingClientRect();
        const clientX = typeof evt.clientX === 'number' ? evt.clientX : evt.pageX;
        const clientY = typeof evt.clientY === 'number' ? evt.clientY : evt.pageY;
        if (typeof clientX === 'number' && typeof clientY === 'number') {
          return {
            x: Math.max(24, Math.min(rect.width - 24, clientX - rect.left)),
            y: Math.max(headerHeight + 12, Math.min(rect.height - 24, clientY - rect.top)),
          };
        }
      }
    }

    if (typeof evt.locationX === 'number' && typeof evt.locationY === 'number') {
      return { x: evt.locationX, y: evt.locationY };
    }

    const x = evt.clientX ?? evt.pageX;
    const y = evt.clientY ?? evt.pageY;
    if (typeof x === 'number' && typeof y === 'number') {
      return { x, y };
    }

    return null;
  }, [headerHeight]);

  // Multitouch synchronizer across Web & Native
  const syncFingers = useCallback(
    (rawTouches: any[], isEndEvent: boolean = false) => {
      if (isSelecting || showRoulette || isOverlayOpen) return;

      const activeFingerIds = new Set<string | number>();
      let hasChanges = false;
      let newlyAdded = false;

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
            if (Math.abs(existingPlayer.x - x) > 1.5 || Math.abs(existingPlayer.y - y) > 1.5) {
              existingPlayer.x = x;
              existingPlayer.y = y;
              if (mode === 'hetero') {
                existingPlayer.gender = resolveGenderForPoint(x, y);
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
              gender: resolveGenderForPoint(x, y),
            };

            activeTouches.current.set(touchId, player);
            addRipple(x, y, color);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            hasChanges = true;
            newlyAdded = true;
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
        prevPlayerCountRef.current = allPlayers.length;
        setPlayers(allPlayers);
        if (allPlayers.length < 2) {
          cancelCountdown();
        } else {
          checkCountdownTrigger(allPlayers, newlyAdded);
        }
      }
    },
    [
      isSelecting,
      showRoulette,
      isOverlayOpen,
      mode,
      resolveGenderForPoint,
      getCoordinatesFromEvent,
      addRipple,
      cancelCountdown,
      checkCountdownTrigger,
    ]
  );

  // Native DOM touch listeners for web to ensure rock-solid multi-finger tracking
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || isAlternativeMode || isOverlayOpen) {
      return;
    }

    const onNativeTouch = (e: TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.closest('button') ||
          target.closest('[role="button"]') ||
          target.closest('input') ||
          target.closest('textarea') ||
          target.closest('[data-interactive-ui="true"]'))
      ) {
        return;
      }

      lastNativeTouchTimeRef.current = Date.now();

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
  }, [syncFingers, isAlternativeMode, isOverlayOpen]);

  const handleMouseClick = (nativeEvt: any) => {
    if (isSelecting || showRoulette || isOverlayOpen) return;
    // Ignore synthetic mouse events dispatched right after real multi-touch on mobile browsers
    if (Date.now() - lastNativeTouchTimeRef.current < 550) return;

    const rawClientY = nativeEvt.clientY ?? nativeEvt.pageY;
    if (Platform.OS === 'web' && containerRef.current && typeof (containerRef.current as any).getBoundingClientRect === 'function') {
      const rect = (containerRef.current as any).getBoundingClientRect();
      if (typeof rawClientY === 'number' && rawClientY - rect.top < headerHeight + 4) {
        return;
      }
    }

    const coords = getCoordinatesFromEvent(nativeEvt);
    if (!coords) return;
    const { x, y } = coords;

    // Clicking an existing pin removes it cleanly
    const hitRadius = ringSize * 0.56;
    const existingEntry = Array.from(activeTouches.current.entries()).find(([_, p]) => {
      const dx = p.x - x;
      const dy = p.y - y;
      return Math.sqrt(dx * dx + dy * dy) < hitRadius;
    });

    if (existingEntry) {
      const [existingId] = existingEntry;
      activeTouches.current.delete(existingId);
      activeMouseTouchId.current = null;
      const allPlayers = Array.from(activeTouches.current.values());
      prevPlayerCountRef.current = allPlayers.length;
      setPlayers(allPlayers);
      if (allPlayers.length < 2) {
        cancelCountdown();
      } else {
        checkCountdownTrigger(allPlayers, false);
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
      gender: resolveGenderForPoint(x, y),
    };

    activeTouches.current.set(touchId, player);
    addRipple(x, y, color);

    const allPlayers = Array.from(activeTouches.current.values());
    const joined = allPlayers.length > prevPlayerCountRef.current;
    prevPlayerCountRef.current = allPlayers.length;
    setPlayers(allPlayers);
    if (allPlayers.length >= 2) {
      checkCountdownTrigger(allPlayers, joined);
    }
  };

  const handleMouseMove = (nativeEvt: any) => {
    if (isSelecting || showRoulette || isOverlayOpen || activeMouseTouchId.current === null) return;
    if (Date.now() - lastNativeTouchTimeRef.current < 550) return;

    const coords = getCoordinatesFromEvent(nativeEvt);
    if (!coords) return;
    const { x, y } = coords;

    const existingPlayer = activeTouches.current.get(activeMouseTouchId.current);
    if (existingPlayer) {
      activeTouches.current.set(activeMouseTouchId.current, {
        ...existingPlayer,
        x,
        y,
        gender: mode === 'hetero' ? resolveGenderForPoint(x, y) : existingPlayer.gender,
      });
      setPlayers(Array.from(activeTouches.current.values()));
    }
  };

  const handleResponderStart = (evt: GestureResponderEvent) => {
    if (isOverlayOpen) return;
    const nativeEvt = evt.nativeEvent as any;
    const rawTouches = (nativeEvt?.touches || []) as unknown as TouchLike[];
    if (rawTouches.length > 0) {
      lastNativeTouchTimeRef.current = Date.now();
      syncFingers(rawTouches as any, false);
    } else if (typeof nativeEvt?.pageX === 'number' || typeof nativeEvt?.clientX === 'number') {
      handleMouseClick(nativeEvt);
    }
  };

  const handleResponderMove = (evt: GestureResponderEvent) => {
    if (isOverlayOpen) return;
    const nativeEvt = evt.nativeEvent as any;
    const rawTouches = (nativeEvt?.touches || []) as unknown as TouchLike[];
    if (rawTouches.length > 0) {
      syncFingers(rawTouches as any, false);
    } else if (
      activeMouseTouchId.current !== null &&
      (typeof nativeEvt?.pageX === 'number' || typeof nativeEvt?.clientX === 'number')
    ) {
      handleMouseMove(nativeEvt);
    }
  };

  const handleResponderEnd = (evt: GestureResponderEvent) => {
    if (isOverlayOpen) return;
    const nativeEvt = evt.nativeEvent as any;
    const rawTouches = (nativeEvt?.touches || []) as unknown as TouchLike[];
    if (rawTouches.length > 0) {
      syncFingers(rawTouches as any, true);
    }
  };

  const handleResponderRelease = (evt: GestureResponderEvent) => {
    activeMouseTouchId.current = null;
    if (isOverlayOpen) return;
    const nativeEvt = evt.nativeEvent as any;
    const rawTouches = (nativeEvt?.touches || []) as unknown as TouchLike[];
    if (rawTouches.length > 0) {
      syncFingers(rawTouches as any, true);
    }
  };

  const handleResponderTerminate = () => {
    activeMouseTouchId.current = null;
    handleClearTouches();
  };

  const handleRouletteComplete = (
    winner: Player,
    target?: Player,
    groupContext?: GroupInteractionContext
  ) => {
    let finalWinner = { ...winner };
    let finalTarget = target ? { ...target } : undefined;
    let finalGroupContext = groupContext ? { ...groupContext } : undefined;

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
    prevPlayerCountRef.current = 0;
    setShowRoulette(false);
    usedColors.current = [];
    activeTouches.current.clear();
  };

  const getLevelColor = () => {
    switch (level) {
      case 'love': return '#F472B6';
      case 'mild': return '#34D399';
      case 'spicy': return '#FB7185';
      case 'extreme': return '#E50914';
    }
  };

  const getLevelIconName = () => {
    switch (level) {
      case 'love': return 'heart' as const;
      case 'mild': return 'sparkles' as const;
      case 'spicy': return 'flame' as const;
      case 'extreme': return 'zap' as const;
    }
  };

  const getLevelLabel = () => {
    switch (level) {
      case 'love': return tr('Enamorarse', 'Fall in Love');
      case 'mild': return tr('Suave', 'Mild');
      case 'spicy': return tr('Picante', 'Spicy');
      case 'extreme': return tr('Extremo', 'Extreme');
    }
  };

  const femaleCount = players.filter((p) => p.gender === 'female').length;
  const maleCount = players.filter((p) => p.gender === 'male').length;
  const needFemaleZone = mode === 'hetero' && players.length >= 1 && femaleCount === 0;
  const needMaleZone = mode === 'hetero' && players.length >= 1 && maleCount === 0;
  const splitY = headerHeight + (arenaHeight - headerHeight) / 2;

  const handleContainerLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setArenaSize({ width, height });
    }
  };

  const handleHeaderLayout = (e: LayoutChangeEvent) => {
    const { height } = e.nativeEvent.layout;
    if (height > 40) {
      setHeaderHeight(Math.round(height));
    }
  };

  const webArenaStyle =
    Platform.OS === 'web'
      ? ({
          touchAction: 'none',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          WebkitTouchCallout: 'none',
        } as any)
      : undefined;

  return (
    <Animated.View
      ref={containerRef}
      onLayout={handleContainerLayout}
      style={[
        styles.container,
        { opacity: fadeAnim, backgroundColor: theme.colors.background },
        webArenaStyle,
      ]}
      onStartShouldSetResponder={() => !isAlternativeMode && !isOverlayOpen}
      onMoveShouldSetResponder={() => !isAlternativeMode && !isOverlayOpen}
      onResponderGrant={isAlternativeMode || isOverlayOpen ? undefined : handleResponderStart}
      onResponderStart={isAlternativeMode || isOverlayOpen ? undefined : handleResponderStart}
      onResponderMove={isAlternativeMode || isOverlayOpen ? undefined : handleResponderMove}
      onResponderEnd={isAlternativeMode || isOverlayOpen ? undefined : handleResponderEnd}
      onResponderRelease={isAlternativeMode || isOverlayOpen ? undefined : handleResponderRelease}
      onResponderTerminate={isAlternativeMode || isOverlayOpen ? undefined : handleResponderTerminate}
      onResponderTerminationRequest={() => false}
    >
      <OpticAmbientGlow color={OPTIC_TONES[level].glow} intensity={0.22} showBottom={true} />

      {/* Clean Single-Row Transparent-Icon Header */}
      <Animated.View
        onLayout={handleHeaderLayout}
        style={[
          styles.header,
          isCompact && styles.headerCompact,
          { transform: [{ translateY: headerAnim }] },
        ]}
        {...(Platform.OS === 'web' ? ({ dataSet: { interactiveUi: 'true' } } as any) : {})}
      >
        <AccessibleTouchable
          style={styles.transparentNavBtn}
          onPress={onBack}
          accessibilityLabel={tr('Volver', 'Back')}
          accessibilityHint={tr('Regresar a la selección de nivel', 'Return to level selection')}
          accessibilityRole="button"
        >
          <ModernIcon name="arrow-left" size={18} color="#FFFFFF" />
          <Text style={styles.backButtonText}>{tr('Volver', 'Back')}</Text>
        </AccessibleTouchable>

        <View style={styles.headerRightActions}>
          {onToggleSound && (
            <AccessibleTouchable
              style={styles.transparentIconBtn}
              onPress={onToggleSound}
              accessibilityLabel={
                soundEnabled ? tr('Silenciar audio', 'Mute audio') : tr('Activar audio', 'Unmute audio')
              }
              accessibilityRole="button"
            >
              <ModernIcon
                name={soundEnabled ? 'volume-on' : 'volume-off'}
                size={19}
                color={soundEnabled ? '#E4E4E7' : '#FF4D5A'}
              />
            </AccessibleTouchable>
          )}

          <AccessibleTouchable
            style={styles.transparentIconBtn}
            onPress={() => setShowScoreboard(true)}
            accessibilityLabel={tr('Ver marcador en vivo', 'View live scoreboard')}
            accessibilityRole="button"
          >
            <ModernIcon
              name="trophy"
              size={18}
              color={sessionRoundCount > 0 ? '#FFFFFF' : '#A1A1AA'}
            />
            {sessionRoundCount > 0 && (
              <Text style={styles.headerInlineCount}>{sessionRoundCount}</Text>
            )}
          </AccessibleTouchable>

          {!isAlternativeMode && (
            <AccessibleTouchable
              style={styles.transparentIconBtn}
              onPress={() => setShowNamesModal(true)}
              accessibilityLabel={tr('Configurar nombres de jugadores', 'Configure player names')}
              accessibilityHint={tr(
                'Ingresa los nombres de los jugadores para personalizar los retos',
                'Add player names to personalize cards'
              )}
              accessibilityRole="button"
            >
              <ModernIcon
                name="users"
                size={18}
                color={customNames.length > 0 ? '#FFFFFF' : '#A1A1AA'}
              />
              {!isCompact && (
                <Text
                  style={[
                    styles.headerActionLabel,
                    customNames.length > 0 && { color: '#FFFFFF' },
                  ]}
                >
                  {customNames.length > 0 ? customNames.length : tr('Nombres', 'Names')}
                </Text>
              )}
              {isCompact && customNames.length > 0 && (
                <Text style={styles.headerInlineCount}>{customNames.length}</Text>
              )}
            </AccessibleTouchable>
          )}

          <AccessibleTouchable
            style={styles.levelNavBtn}
            onPress={onChangeLevel}
            accessibilityLabel={tr(
              `Cambiar nivel de intensidad. Actual es ${getLevelLabel()}`,
              `Change intensity level. Current is ${getLevelLabel()}`
            )}
            accessibilityHint={tr('Toca para cambiar la intensidad', 'Tap to change intensity')}
            accessibilityRole="button"
          >
            <ModernIcon name={getLevelIconName()} size={16} color={getLevelColor()} />
            <Text style={[styles.levelText, { color: getLevelColor() }]} numberOfLines={1}>
              {autoEscalate ? '↑ ' : ''}
              {getLevelLabel()}
            </Text>
          </AccessibleTouchable>
        </View>
      </Animated.View>

      {escalationBanner && (
        <TouchableOpacity
          style={[styles.escalationBanner, { borderColor: getLevelColor() }]}
          onPress={onDismissEscalation}
          activeOpacity={0.9}
          accessibilityRole="button"
          accessibilityLabel={tr('Cerrar aviso de subida de intensidad', 'Dismiss intensity escalation notice')}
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
          {/* Responsive Split Zones for Hetero Mode (Top/Bottom on portrait mobile, Left/Right on landscape/desktop) */}
          {mode === 'hetero' && (
            <View
              style={[
                styles.splitZonesLayer,
                { top: headerHeight },
                isPortraitSplit ? styles.splitZonesColumn : styles.splitZonesRow,
              ]}
              pointerEvents="none"
            >
              {/* Zone A: Female */}
              <View
                style={[
                  styles.splitZoneHalf,
                  styles.splitZoneFemale,
                  needFemaleZone && styles.splitZoneNeedsFingerFemale,
                ]}
              >
                <View style={styles.zoneLabelWrap}>
                  <Text style={[styles.zoneSymbol, { color: '#F472B6' }]}>♀</Text>
                  <Text style={styles.zoneTitle}>
                    {tr('Ella', 'Her')}
                    {femaleCount > 0 ? ` · ${femaleCount}` : ''}
                  </Text>
                  {needFemaleZone && (
                    <Text style={[styles.zoneNeedHint, { color: '#F9A8D4' }]}>
                      {tr('Pon al menos 1 dedo aquí', 'Place at least 1 finger here')}
                    </Text>
                  )}
                </View>
              </View>

              {/* Hairline Divider */}
              <View
                style={
                  isPortraitSplit ? styles.dividerHorizontal : styles.dividerVertical
                }
              />

              {/* Zone B: Male */}
              <View
                style={[
                  styles.splitZoneHalf,
                  styles.splitZoneMale,
                  needMaleZone && styles.splitZoneNeedsFingerMale,
                ]}
              >
                <View style={styles.zoneLabelWrap}>
                  <Text style={[styles.zoneSymbol, { color: '#60A5FA' }]}>♂</Text>
                  <Text style={styles.zoneTitle}>
                    {tr('Él', 'Him')}
                    {maleCount > 0 ? ` · ${maleCount}` : ''}
                  </Text>
                  {needMaleZone && (
                    <Text style={[styles.zoneNeedHint, { color: '#93C5FD' }]}>
                      {tr('Pon al menos 1 dedo aquí', 'Place at least 1 finger here')}
                    </Text>
                  )}
                </View>
              </View>
            </View>
          )}

          {/* Subtle Magnetic Constellation Tether Lines connecting active fingers on Web */}
          {Platform.OS === 'web' && !isJest && players.length >= 2 && !showRoulette && (
            <View style={StyleSheet.absoluteFill} pointerEvents="none">
              <svg
                width={arenaWidth}
                height={arenaHeight}
                style={{ display: 'block', width: '100%', height: '100%' }}
              >
                {players.map((p1, i) =>
                  players.slice(i + 1).map((p2) => (
                    <line
                      key={`${p1.id}-${p2.id}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={countdown !== null ? '#FFFFFF' : 'rgba(255,255,255,0.26)'}
                      strokeWidth={countdown !== null ? 1.8 : 1}
                      strokeOpacity={countdown !== null ? 0.42 : 0.24}
                      strokeDasharray={countdown !== null ? undefined : '4 7'}
                    />
                  ))
                )}
              </svg>
            </View>
          )}

          {/* Clean Empty-State Tactile Guidance */}
          {players.length === 0 && !isSelecting && (
            <BounceAnimation trigger={true}>
              <View
                style={[
                  styles.instructionContainer,
                  mode === 'hetero' && isPortraitSplit && { top: splitY - 68 },
                ]}
                pointerEvents="none"
              >
                <View style={styles.instructionIconHalo}>
                  <ModernIcon name="hand" size={26} color={getLevelColor()} />
                </View>
                <Text style={[styles.instructionTitle, isCompact && styles.instructionTitleCompact]}>
                  {tr('Coloquen sus dedos', 'Place your fingers')}
                </Text>
                <Text style={styles.instructionText}>
                  {mode === 'hetero'
                    ? isPortraitSplit
                      ? tr(
                          'Arriba ♀ · Abajo ♂ — mantengan presionado para elegir',
                          'Top ♀ · Bottom ♂ — press & hold to select'
                        )
                      : tr(
                          'Izquierda ♀ · Derecha ♂ — toquen o hagan clic para empezar',
                          'Left ♀ · Right ♂ — touch or click anywhere to start'
                        )
                    : Platform.OS === 'web' && isWideWeb
                    ? tr(
                        'Toquen la pantalla o hagan clic para colocar dedos (mín. 2)',
                        'Touch screen or click anywhere to place fingers (min. 2)'
                      )
                    : tr(
                        'Cada jugador apoya un dedo en la pantalla (mín. 2)',
                        'Every player holds one finger on screen (min. 2)'
                      )}
                </Text>
              </View>
            </BounceAnimation>
          )}

          {/* Sleek OLED Center Countdown Ring */}
          {countdown !== null && !showRoulette && (
            <Animated.View
              style={[
                styles.countdownContainer,
                {
                  borderColor: getLevelColor(),
                  shadowColor: getLevelColor(),
                  transform: [{ scale: countdownAnim }],
                },
              ]}
              pointerEvents="none"
            >
              <Text style={styles.countdownNumber}>{countdown}</Text>
              <Text style={styles.countdownSubLabel}>
                {tr('NO SUELTEN', 'HOLD STILL')}
              </Text>
            </Animated.View>
          )}

          {/* Tactile Finger Rings & Shockwave Ripples */}
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {players.map((player, idx) => (
              <FingerTouchNode
                key={player.id}
                player={player}
                index={idx}
                ringSize={ringSize}
                isCountingDown={countdown !== null}
                countdownValue={countdown}
                isDimmed={showRoulette}
                arenaHeight={arenaHeight}
                label={customNames[idx]}
              />
            ))}

            {ripples.map((ripple) => (
              <RippleEffect
                key={ripple.id}
                x={ripple.x}
                y={ripple.y}
                color={ripple.color}
                size={ringSize + 44}
              />
            ))}
          </View>

          {/* Upgraded Roulette Selection Overlay */}
          {showRoulette && (
            <RouletteAnimation
              players={players}
              mode={mode}
              arenaWidth={arenaWidth}
              arenaHeight={arenaHeight}
              isPortraitSplit={isPortraitSplit}
              onComplete={handleRouletteComplete}
            />
          )}

          {/* Live Finger Count & Readiness Status */}
          {players.length > 0 && countdown === null && !showRoulette && (() => {
            const missingSide = mode === 'hetero' && players.length >= 2 && (femaleCount === 0 || maleCount === 0);
            const primaryStatus =
              players.length === 1
                ? tr('1 dedo detectado · falta 1 más', '1 finger placed · need 1 more')
                : missingSide
                ? femaleCount === 0
                  ? tr('Falta 1 dedo en zona ♀', 'Need 1 finger in ♀ zone')
                  : tr('Falta 1 dedo en zona ♂', 'Need 1 finger in ♂ zone')
                : tr(
                    `${players.length} listos · mantengan posición`,
                    `${players.length} ready · hold still`
                  );

            return (
              <Animated.View
                style={[
                  styles.playerCountContainer,
                  isWideWeb && dockExpanded && { bottom: 112 },
                  { transform: [{ translateY: playerCountAnim }] },
                ]}
                pointerEvents="box-none"
              >
                <View style={styles.playerCountCard}>
                  <Text style={styles.playerCountText}>{primaryStatus}</Text>
                  {Platform.OS === 'web' && !isWideWeb && (
                    <TouchableOpacity
                      style={styles.inlineResetBtn}
                      onPress={handleClearTouches}
                      accessibilityRole="button"
                      accessibilityLabel={tr('Limpiar dedos', 'Clear fingers')}
                    >
                      <ModernIcon name="x" size={14} color="#A1A1AA" />
                      <Text style={styles.inlineResetText}>{tr('Limpiar', 'Clear')}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </Animated.View>
            );
          })()}

          {/* Compact Collapsible Desktop Keyboard & Pin Dock */}
          {isWideWeb && (
            <View
              style={styles.desktopHudContainer}
              pointerEvents="box-none"
              {...(Platform.OS === 'web' ? ({ dataSet: { interactiveUi: 'true' } } as any) : {})}
            >
              {dockExpanded ? (
                <View style={styles.desktopDockBar}>
                  <View style={styles.desktopHudGroup}>
                    <Text style={styles.desktopHudTitle}>
                      {mode === 'hetero' ? tr('♀ Izquierda', '♀ Left') : tr('Grupo A', 'Group A')} · 1–5
                    </Text>
                    <View style={styles.desktopKeyRow}>
                      {[1, 2, 3, 4, 5].map((slot) => {
                        const active = players.find((p) => p.id === 1000 + slot);
                        return (
                          <TouchableOpacity
                            key={slot}
                            style={[
                              styles.desktopKeyButton,
                              active ? { backgroundColor: active.color, borderColor: '#FFFFFF' } : null,
                            ]}
                            onPress={() => toggleVirtualTouch(slot)}
                            activeOpacity={0.75}
                          >
                            <Text style={[styles.desktopKeyText, active && styles.desktopKeyTextActive]}>
                              {slot}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>

                  <View style={styles.desktopCenterActions}>
                    {players.length > 0 ? (
                      <TouchableOpacity
                        style={styles.desktopClearButton}
                        onPress={handleClearTouches}
                        activeOpacity={0.8}
                      >
                        <ModernIcon name="trash" size={14} color="#FFFFFF" />
                        <Text style={styles.desktopClearButtonText}>
                          {tr('Limpiar (C)', 'Clear (C)')}
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <Text style={styles.desktopHintCaption}>
                        {tr('Clic o teclas 1–0 · Arrastra para mover', 'Click or press 1–0 · Drag to move')}
                      </Text>
                    )}
                    <TouchableOpacity
                      style={styles.dockToggleLink}
                      onPress={() => setDockExpanded(false)}
                      accessibilityRole="button"
                      accessibilityLabel={tr('Ocultar panel de teclas', 'Hide keyboard dock')}
                    >
                      <Text style={styles.dockToggleText}>{tr('Ocultar teclado', 'Hide keys')}</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.desktopHudGroup}>
                    <Text style={styles.desktopHudTitle}>
                      {mode === 'hetero' ? tr('♂ Derecha', '♂ Right') : tr('Grupo B', 'Group B')} · 6–0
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
                              active ? { backgroundColor: active.color, borderColor: '#FFFFFF' } : null,
                            ]}
                            onPress={() => toggleVirtualTouch(slot)}
                            activeOpacity={0.75}
                          >
                            <Text style={[styles.desktopKeyText, active && styles.desktopKeyTextActive]}>
                              {label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                </View>
              ) : (
                <View style={styles.collapsedDockRow}>
                  {players.length > 0 && (
                    <TouchableOpacity
                      style={styles.desktopClearButton}
                      onPress={handleClearTouches}
                      activeOpacity={0.8}
                    >
                      <ModernIcon name="trash" size={14} color="#FFFFFF" />
                      <Text style={styles.desktopClearButtonText}>{tr('Limpiar', 'Clear')}</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={styles.collapsedDockBtn}
                    onPress={() => setDockExpanded(true)}
                  >
                    <ModernIcon name="sliders" size={15} color="#D4D4D8" />
                    <Text style={styles.collapsedDockText}>
                      {tr('Teclas 1–0', 'Keys 1–0')}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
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
            <Text style={styles.modalTitle}>{tr('Nombres de Jugadores', 'Player Names')}</Text>
            <Text style={styles.modalSubtitle}>
              {tr(
                'Ingresa los nombres de quienes juegan para personalizar los anillos y retos:',
                'Enter player names to personalize finger tags and challenges:'
              )}
            </Text>

            <View style={styles.nameInputRow}>
              <TextInput
                style={styles.nameInput}
                placeholder={tr('Nombre (ej. Andrés, Sofía)', 'Name (e.g. Alex, Maya)')}
                placeholderTextColor="#71717A"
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
                <ModernIcon name="plus" size={16} color="#FFFFFF" />
                <Text style={styles.addNameButtonText}>{tr('Añadir', 'Add')}</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.namesList} showsVerticalScrollIndicator={false}>
              {customNames.length === 0 ? (
                <Text style={styles.emptyNamesText}>
                  {tr(
                    'Sin nombres personalizados aún (se usarán etiquetas por defecto).',
                    'No custom names yet (default labels will be used).'
                  )}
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
                        accessibilityLabel={tr(`Quitar ${name}`, `Remove ${name}`)}
                      >
                        <ModernIcon name="x" size={13} color="#A1A1AA" />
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
                  <Text style={styles.clearNamesBtnText}>{tr('Borrar Todos', 'Clear All')}</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.closeModalBtn}
                onPress={() => setShowNamesModal(false)}
              >
                <ModernIcon name="check" size={16} color="#FFFFFF" />
                <Text style={styles.closeModalBtnText}>{tr('Listo', 'Done')}</Text>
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
    backgroundColor: '#000000',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Platform.OS === 'web' ? 16 : 48,
    paddingBottom: 12,
    paddingHorizontal: 18,
    zIndex: 30,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
  },
  headerCompact: {
    paddingHorizontal: 12,
    paddingTop: Platform.OS === 'web' ? 12 : 44,
    paddingBottom: 10,
  },
  transparentNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 6,
    backgroundColor: 'transparent',
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '700',
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexWrap: 'nowrap',
    flexShrink: 1,
  },
  transparentIconBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 8,
    backgroundColor: 'transparent',
  },
  headerInlineCount: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  headerActionLabel: {
    color: '#A1A1AA',
    fontSize: 13,
    fontWeight: '600',
  },
  levelNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 10,
    backgroundColor: 'transparent',
  },
  levelText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  escalationBanner: {
    position: 'absolute',
    top: 86,
    alignSelf: 'center',
    zIndex: 40,
    backgroundColor: 'rgba(11, 11, 14, 0.94)',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 10,
    maxWidth: '90%',
  },
  escalationBannerText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  splitZonesLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 4,
  },
  splitZonesRow: {
    flexDirection: 'row',
  },
  splitZonesColumn: {
    flexDirection: 'column',
  },
  splitZoneHalf: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  splitZoneFemale: {
    backgroundColor: 'rgba(244, 114, 182, 0.035)',
  },
  splitZoneMale: {
    backgroundColor: 'rgba(59, 130, 246, 0.035)',
  },
  splitZoneNeedsFingerFemale: {
    backgroundColor: 'rgba(244, 114, 182, 0.1)',
  },
  splitZoneNeedsFingerMale: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
  },
  dividerVertical: {
    width: 1,
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  dividerHorizontal: {
    height: 1,
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  zoneLabelWrap: {
    alignItems: 'center',
    opacity: 0.72,
  },
  zoneSymbol: {
    fontSize: 34,
    fontWeight: '300',
    marginBottom: 4,
  },
  zoneTitle: {
    color: '#D4D4D8',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    fontVariant: ['tabular-nums'],
  },
  zoneNeedHint: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: '700',
  },
  instructionContainer: {
    position: 'absolute',
    top: '44%',
    left: 24,
    right: 24,
    alignItems: 'center',
    zIndex: 12,
  },
  instructionIconHalo: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  instructionTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.6,
    textAlign: 'center',
    marginBottom: 10,
  },
  instructionTitleCompact: {
    fontSize: 24,
  },
  instructionText: {
    fontSize: 15,
    color: '#A1A1AA',
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 420,
  },
  countdownContainer: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -68,
    marginTop: -68,
    width: 136,
    height: 136,
    borderRadius: 68,
    backgroundColor: 'rgba(9, 9, 12, 0.88)',
    borderWidth: 2.5,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 24,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.65,
    shadowRadius: 26,
    elevation: 18,
  },
  countdownNumber: {
    fontSize: 64,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 70,
    fontVariant: ['tabular-nums'],
  },
  countdownSubLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    color: '#A1A1AA',
    marginTop: 2,
  },
  playerCountContainer: {
    position: 'absolute',
    bottom: 28,
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 25,
  },
  playerCountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(11, 11, 14, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  playerCountText: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '700',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  inlineResetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 10,
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(255, 255, 255, 0.14)',
    minHeight: 28,
  },
  inlineResetText: {
    color: '#A1A1AA',
    fontSize: 12.5,
    fontWeight: '700',
  },
  desktopHudContainer: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    alignItems: 'center',
    zIndex: 30,
  },
  desktopDockBar: {
    width: '100%',
    maxWidth: 960,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 14,
    backgroundColor: 'rgba(11, 11, 14, 0.9)',
    borderRadius: 18,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  desktopHudGroup: {
    alignItems: 'center',
  },
  desktopHudTitle: {
    color: '#71717A',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 6,
    letterSpacing: 0.4,
  },
  desktopKeyRow: {
    flexDirection: 'row',
    gap: 6,
  },
  desktopKeyButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  desktopKeyText: {
    color: '#E4E4E7',
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  desktopKeyTextActive: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  desktopCenterActions: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    flexShrink: 1,
  },
  desktopHintCaption: {
    color: '#71717A',
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
  desktopClearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#E50914',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    minHeight: 36,
  },
  desktopClearButtonText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },
  dockToggleLink: {
    paddingVertical: 2,
    paddingHorizontal: 6,
  },
  dockToggleText: {
    color: '#71717A',
    fontSize: 11,
    fontWeight: '600',
  },
  collapsedDockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  collapsedDockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(11, 11, 14, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 40,
  },
  collapsedDockText: {
    color: '#D4D4D8',
    fontSize: 12.5,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: '#0B0B0E',
    borderRadius: 22,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '800',
    marginBottom: 6,
    textAlign: 'center',
  },
  modalSubtitle: {
    color: '#A1A1AA',
    fontSize: 13.5,
    textAlign: 'center',
    marginBottom: 18,
    lineHeight: 19,
  },
  nameInputRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  nameInput: {
    flex: 1,
    backgroundColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#FFFFFF',
    fontSize: 14.5,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  addNameButton: {
    flexDirection: 'row',
    gap: 5,
    backgroundColor: '#E50914',
    borderRadius: 12,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 44,
  },
  addNameButtonText: {
    color: '#FFFFFF',
    fontSize: 13.5,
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
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    gap: 8,
  },
  nameTagText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  removeNameBtn: {
    padding: 4,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  clearNamesBtn: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.06)',
    minHeight: 44,
    justifyContent: 'center',
  },
  clearNamesBtnText: {
    color: '#A1A1AA',
    fontSize: 13.5,
    fontWeight: '700',
  },
  closeModalBtn: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 12,
    backgroundColor: '#E50914',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  closeModalBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
  },
});
