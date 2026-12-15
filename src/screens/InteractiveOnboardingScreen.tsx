import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableOpacity,
  GestureResponderEvent,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Player } from '../types';
import { getRandomColor } from '../utils/colors';
import ConfettiEffect from '../components/ConfettiEffect';
import { soundManager } from '../utils/sounds';
import { useTheme } from '../context/ThemeContext';

interface Props {
  onComplete: () => void;
}

type OnboardingStep = 'welcome' | 'touch' | 'countdown' | 'selected' | 'question' | 'complete';

export default function InteractiveOnboardingScreen({ onComplete }: Props) {
  const { width } = useWindowDimensions();
  const { theme } = useTheme();
  const [step, setStep] = useState<OnboardingStep>('welcome');
  const [players, setPlayers] = useState<Player[]>([]);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const handsPulse = useRef(new Animated.Value(1)).current;
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const revealTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playersRef = useRef<Player[]>([]);
  const containerRef = useRef<View>(null);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 55,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();

    return () => {
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
      if (revealTimeoutRef.current) clearTimeout(revealTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (step !== 'touch') return;
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(handsPulse, {
          toValue: 1.08,
          duration: 850,
          useNativeDriver: true,
        }),
        Animated.timing(handsPulse, {
          toValue: 1,
          duration: 850,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [step, handsPulse]);

  const selectPlayer = useCallback((currentPlayers: Player[]) => {
    if (currentPlayers.length === 0) return;
    const winner = currentPlayers[Math.floor(Math.random() * currentPlayers.length)];
    setSelectedPlayer(winner);
    setStep('selected');
    setShowConfetti(true);

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    soundManager.playSound('winner');

    revealTimeoutRef.current = setTimeout(() => {
      setShowConfetti(false);
      setStep('question');
    }, 1800);
  }, []);

  const startCountdown = useCallback(
    (currentPlayers: Player[]) => {
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
      setStep('countdown');
      setCountdown(3);

      countdownIntervalRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev === null || prev <= 1) {
            if (countdownIntervalRef.current) {
              clearInterval(countdownIntervalRef.current);
              countdownIntervalRef.current = null;
            }
            selectPlayer(currentPlayers);
            return null;
          }
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          soundManager.playSound('countdown');
          return prev - 1;
        });
      }, 900);
    },
    [selectPlayer]
  );

  const handleStart = () => {
    soundManager.playSound('tap');
    setPlayers([]);
    playersRef.current = [];
    setStep('touch');
  };

  const triggerTouchDemo = useCallback(
    (coordsList: Array<{ x: number; y: number }>) => {
      if (step !== 'touch' || coordsList.length === 0) return;

      const used: string[] = [];
      let demoPlayers: Player[];

      if (coordsList.length >= 2) {
        demoPlayers = coordsList.slice(0, 2).map((pt, index) => {
          const color = getRandomColor(used);
          used.push(color);
          return { id: index, x: pt.x, y: pt.y, color };
        });
      } else {
        const pt = coordsList[0];
        const c1 = getRandomColor(used);
        used.push(c1);
        const c2 = getRandomColor(used);
        demoPlayers = [
          { id: 0, x: Math.max(56, pt.x - 64), y: pt.y, color: c1 },
          { id: 1, x: Math.min(width - 56, pt.x + 64), y: pt.y, color: c2 },
        ];
      }

      playersRef.current = demoPlayers;
      setPlayers(demoPlayers);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      soundManager.playSound('tap');
      startCountdown(demoPlayers);
    },
    [step, width, startCountdown]
  );

  const handleResponderGrant = (evt: GestureResponderEvent) => {
    if (step !== 'touch') return;
    const nativeEvt = evt.nativeEvent as any;
    const rawTouches = nativeEvt?.touches || [];

    if (rawTouches.length > 0) {
      const coords = rawTouches.map((t: any) => ({
        x: typeof t.locationX === 'number' ? t.locationX : t.pageX,
        y: typeof t.locationY === 'number' ? t.locationY : t.pageY,
      }));
      triggerTouchDemo(coords);
      return;
    }

    const x =
      typeof nativeEvt?.locationX === 'number'
        ? nativeEvt.locationX
        : nativeEvt?.pageX ?? width / 2;
    const y =
      typeof nativeEvt?.locationY === 'number'
        ? nativeEvt.locationY
        : nativeEvt?.pageY ?? 320;
    triggerTouchDemo([{ x, y }]);
  };

  const handleComplete = () => {
    soundManager.playSound('complete');
    setStep('complete');
  };

  const stepIndex =
    step === 'welcome' ? 1 : step === 'touch' || step === 'countdown' ? 2 : step === 'selected' || step === 'question' ? 3 : 4;

  return (
    <View
      ref={containerRef}
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      onStartShouldSetResponder={() => step === 'touch'}
      onResponderGrant={handleResponderGrant}
    >
      <LinearGradient
        colors={[theme.colors.background, '#140812', theme.colors.background] as const}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      {showConfetti && (
        <ConfettiEffect colors={[theme.colors.primary, '#FFD700', '#FFFFFF']} />
      )}

      {/* Top Navigation Row */}
      <View style={styles.topBar}>
        <Text style={styles.stepIndicator}>Guía rápida · Paso {stepIndex} de 4</Text>
        <TouchableOpacity
          style={styles.skipButton}
          onPress={onComplete}
          accessibilityRole="button"
          accessibilityLabel="Saltar tutorial"
        >
          <Text style={styles.skipButtonText}>Saltar →</Text>
        </TouchableOpacity>
      </View>

      {/* STEP 1: Welcome */}
      {step === 'welcome' && (
        <Animated.View
          style={[
            styles.centerContent,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <View style={[styles.cardPanel, { backgroundColor: theme.colors.cardBackground, borderColor: theme.colors.borderColor }]}>
            <Text style={styles.emoji}>🌶️</Text>
            <Text style={styles.welcomeTitle}>¿Cómo se juega?</Text>
            <Text style={styles.welcomeSubtitle}>
              Aprende en 15 segundos probando una ronda rápida en vivo.
            </Text>

            <View style={styles.bulletList}>
              <Text style={styles.bulletItem}>1. Todos apoyan un dedo en la pantalla (o usan la Ruleta / Pareja).</Text>
              <Text style={styles.bulletItem}>2. Tras la cuenta regresiva, la app elige quién actúa y con quién.</Text>
              <Text style={styles.bulletItem}>3. Cumple el reto para sumar puntos o paga un castigo divertido.</Text>
            </View>

            <TouchableOpacity
              style={[styles.primaryButton, { backgroundColor: theme.colors.primary }]}
              onPress={handleStart}
              accessibilityRole="button"
              accessibilityLabel="Probar ronda de ejemplo"
            >
              <Text style={styles.primaryButtonText}>Probar ahora →</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      )}

      {/* STEP 2 & 3: Touch demo + Countdown */}
      {(step === 'touch' || step === 'countdown') && (
        <>
          {step === 'touch' && (
            <View style={styles.overlayInstruction} pointerEvents="none">
              <Animated.View style={{ transform: [{ scale: handsPulse }] }}>
                <Text style={styles.handsEmoji}>👆👆</Text>
              </Animated.View>
              <Text style={styles.instructionText}>
                {Platform.OS === 'web'
                  ? 'Toca o haz clic en la pantalla'
                  : 'Apoya 2 dedos en la pantalla'}
              </Text>
              <Text style={styles.instructionSubtext}>
                {Platform.OS === 'web'
                  ? 'Simularemos 2 jugadores automáticamente'
                  : 'En cualquier zona que prefieras'}
              </Text>
            </View>
          )}

          {players.map((player) => (
            <View
              key={player.id}
              pointerEvents="none"
              style={[
                styles.touchIndicator,
                {
                  left: player.x - 42,
                  top: player.y - 42,
                  backgroundColor: player.color,
                },
              ]}
            >
              <View style={styles.touchInner}>
                <Text style={styles.touchNumber}>{player.id + 1}</Text>
              </View>
            </View>
          ))}

          {countdown !== null && (
            <View
              pointerEvents="none"
              style={[styles.countdownContainer, { backgroundColor: theme.colors.primary }]}
            >
              <Text style={styles.countdownText}>{countdown}</Text>
            </View>
          )}
        </>
      )}

      {/* STEP 4: Selected */}
      {step === 'selected' && selectedPlayer && (
        <View style={styles.centerContent}>
          <Text style={styles.selectedEmoji}>🎉</Text>
          <Text style={styles.selectedTitle}>¡Jugador elegido!</Text>
          <View style={[styles.winnerDot, { backgroundColor: selectedPlayer.color }]}>
            <View style={styles.winnerInner}>
              <Text style={styles.winnerNumber}>{selectedPlayer.id + 1}</Text>
            </View>
          </View>
          <Text style={styles.selectedSubtitle}>Preparando tu primer reto de prueba...</Text>
        </View>
      )}

      {/* STEP 5: Sample Question */}
      {step === 'question' && (
        <View style={styles.centerContent}>
          <View style={[styles.cardPanel, { backgroundColor: theme.colors.cardBackground, borderColor: theme.colors.primary }]}>
            <Text style={[styles.questionType, { color: theme.colors.primary }]}>💋 TU PRIMER RETO</Text>
            <Text style={styles.questionText}>
              Dile a la persona a tu lado qué es lo que más te gusta de su personalidad.
            </Text>
            <TouchableOpacity
              style={[styles.primaryButton, { backgroundColor: theme.colors.primary }]}
              onPress={handleComplete}
              accessibilityRole="button"
              accessibilityLabel="Completar reto de prueba"
            >
              <Text style={styles.primaryButtonText}>¡Listo, entendido! →</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* STEP 6: Complete */}
      {step === 'complete' && (
        <View style={styles.centerContent}>
          <View style={[styles.cardPanel, { backgroundColor: theme.colors.cardBackground, borderColor: theme.colors.borderColor }]}>
            <Text style={styles.completeEmoji}>🔥</Text>
            <Text style={styles.completeTitle}>¡Todo listo para jugar!</Text>
            <Text style={styles.completeSubtitle}>
              Ahora elige el modo de juego, ajusta las categorías y que empiece la fiesta.
            </Text>
            <TouchableOpacity
              style={[styles.primaryButton, { backgroundColor: theme.colors.primary }]}
              onPress={onComplete}
              accessibilityRole="button"
              accessibilityLabel="Ir al menú principal"
            >
              <Text style={styles.primaryButtonText}>Ir a los Modos →</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
  },
  topBar: {
    position: 'absolute',
    top: 42,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 100,
  },
  stepIndicator: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 13,
    fontWeight: '700',
  },
  skipButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    minHeight: 44,
    justifyContent: 'center',
  },
  skipButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 80,
    paddingBottom: 24,
  },
  cardPanel: {
    width: '100%',
    maxWidth: 500,
    borderRadius: 24,
    padding: 28,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  emoji: {
    fontSize: 56,
    marginBottom: 12,
  },
  welcomeTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 10,
  },
  welcomeSubtitle: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 22,
  },
  bulletList: {
    width: '100%',
    gap: 10,
    marginBottom: 24,
  },
  bulletItem: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 14,
    lineHeight: 20,
  },
  primaryButton: {
    width: '100%',
    minHeight: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#fff',
  },
  overlayInstruction: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  handsEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  instructionText: {
    fontSize: 26,
    fontWeight: '900',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 8,
  },
  instructionSubtext: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.75)',
    textAlign: 'center',
  },
  touchIndicator: {
    position: 'absolute',
    width: 84,
    height: 84,
    borderRadius: 42,
    justifyContent: 'center',
    alignItems: 'center',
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
    backgroundColor: 'rgba(255,255,255,0.28)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  touchNumber: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '900',
  },
  countdownContainer: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -72,
    marginTop: -72,
    width: 144,
    height: 144,
    borderRadius: 72,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 16,
  },
  countdownText: {
    fontSize: 72,
    fontWeight: '900',
    color: '#fff',
    fontVariant: ['tabular-nums'],
  },
  selectedEmoji: {
    fontSize: 64,
    marginBottom: 12,
  },
  selectedTitle: {
    fontSize: 30,
    fontWeight: '900',
    color: '#fff',
    marginBottom: 20,
    textAlign: 'center',
  },
  winnerDot: {
    width: 96,
    height: 96,
    borderRadius: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  winnerInner: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'rgba(255,255,255,0.32)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  winnerNumber: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '900',
  },
  selectedSubtitle: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
  },
  questionType: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 14,
  },
  questionText: {
    fontSize: 20,
    color: '#fff',
    textAlign: 'center',
    lineHeight: 29,
    fontWeight: '700',
    marginBottom: 26,
  },
  completeEmoji: {
    fontSize: 58,
    marginBottom: 12,
  },
  completeTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#fff',
    marginBottom: 10,
    textAlign: 'center',
  },
  completeSubtitle: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 24,
    textAlign: 'center',
    lineHeight: 22,
  },
});
