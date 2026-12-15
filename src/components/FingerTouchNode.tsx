import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, StyleSheet, Platform } from 'react-native';
import { Player } from '../types';

interface FingerTouchNodeProps {
  player: Player;
  index: number;
  ringSize: number;
  isCountingDown: boolean;
  countdownValue: number | null;
  isDimmed?: boolean;
  arenaHeight: number;
  label?: string;
}

const isJest = Boolean(
  typeof process !== 'undefined' &&
    process.env &&
    (process.env.JEST_WORKER_ID || process.env.NODE_ENV === 'test')
);

/**
 * Tactile multi-touch finger ring built to stay clearly visible around real human fingertips.
 * Features spring pop-in, breathing outer aura, radial countdown lock-on arc, and
 * edge-aware floating player label positioned outside the fingertip occlusion zone.
 */
export default function FingerTouchNode({
  player,
  index,
  ringSize,
  isCountingDown,
  countdownValue,
  isDimmed = false,
  arenaHeight,
  label,
}: FingerTouchNodeProps) {
  const appearScale = useRef(new Animated.Value(0.45)).current;
  const appearOpacity = useRef(new Animated.Value(0)).current;
  const breatheAnim = useRef(new Animated.Value(0)).current;
  const tickScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(appearScale, {
        toValue: 1,
        tension: 120,
        friction: 9,
        useNativeDriver: true,
      }),
      Animated.timing(appearOpacity, {
        toValue: 1,
        duration: 160,
        useNativeDriver: true,
      }),
    ]).start();
  }, [appearScale, appearOpacity]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breatheAnim, {
          toValue: 1,
          duration: isCountingDown ? 520 : 1200,
          useNativeDriver: true,
        }),
        Animated.timing(breatheAnim, {
          toValue: 0,
          duration: isCountingDown ? 520 : 1200,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [breatheAnim, isCountingDown]);

  // Tactile pulse on each countdown tick (3 -> 2 -> 1)
  useEffect(() => {
    if (countdownValue === null) return;
    Animated.sequence([
      Animated.timing(tickScale, {
        toValue: 1.14,
        duration: 110,
        useNativeDriver: true,
      }),
      Animated.spring(tickScale, {
        toValue: 1,
        tension: 90,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, [countdownValue, tickScale]);

  const half = ringSize / 2;
  const haloSize = ringSize + 40;
  const haloOffset = (haloSize - ringSize) / 2;

  const isVirtualKey = typeof player.id === 'number' && player.id >= 1001 && player.id <= 1010;
  const keyChar = isVirtualKey ? (player.id === 1010 ? '0' : String(player.id - 1000)) : null;

  const badgeText =
    label ||
    (keyChar
      ? `#${keyChar}`
      : player.gender === 'female'
      ? '♀'
      : player.gender === 'male'
      ? '♂'
      : `P${index + 1}`);

  // Place tag above the fingertip normally; flip below if near the top header
  const flipTagBelow = player.y < 130 && arenaHeight > 300;

  // Radial countdown lock progress (3 => 33%, 2 => 67%, 1 => 100%)
  const progressRatio =
    isCountingDown && countdownValue !== null
      ? Math.min(1, Math.max(0.15, (4 - countdownValue) / 3))
      : 0;

  const svgSize = ringSize + 18;
  const svgCenter = svgSize / 2;
  const svgRadius = ringSize / 2 + 4;
  const circumference = 2 * Math.PI * svgRadius;
  const dashOffset = circumference * (1 - progressRatio);

  const haloScale = breatheAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.96, isCountingDown ? 1.24 : 1.16],
  });

  const haloOpacity = breatheAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [isCountingDown ? 0.34 : 0.22, isCountingDown ? 0.14 : 0.08],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.wrapper,
        {
          left: player.x - half,
          top: player.y - half,
          width: ringSize,
          height: ringSize,
          opacity: isDimmed ? 0.28 : appearOpacity,
          transform: [{ scale: Animated.multiply(appearScale, tickScale) }],
        },
      ]}
    >
      {/* Breathing outer aura clearly visible outside fingertip */}
      <Animated.View
        style={[
          styles.halo,
          {
            width: haloSize,
            height: haloSize,
            borderRadius: haloSize / 2,
            left: -haloOffset,
            top: -haloOffset,
            backgroundColor: player.color,
            opacity: haloOpacity,
            transform: [{ scale: haloScale }],
          },
        ]}
      />

      {/* SVG Radial Lock-On Ring on Web */}
      {Platform.OS === 'web' && !isJest && (
        <div
          style={{
            position: 'absolute',
            left: -9,
            top: -9,
            width: svgSize,
            height: svgSize,
            pointerEvents: 'none',
          }}
        >
          <svg
            width={svgSize}
            height={svgSize}
            viewBox={`0 0 ${svgSize} ${svgSize}`}
            style={{ display: 'block', overflow: 'visible' }}
          >
            {/* Subtle track */}
            <circle
              cx={svgCenter}
              cy={svgCenter}
              r={svgRadius}
              fill="none"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth={isCountingDown ? 3 : 1.5}
              strokeDasharray={isCountingDown ? undefined : '5 6'}
            />
            {/* Active lock-on progress arc */}
            {isCountingDown && (
              <circle
                cx={svgCenter}
                cy={svgCenter}
                r={svgRadius}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth={3.5}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                transform={`rotate(-90 ${svgCenter} ${svgCenter})`}
                style={{
                  transition: 'stroke-dashoffset 0.85s cubic-bezier(0.22, 1, 0.36, 1)',
                  filter: `drop-shadow(0 0 8px ${player.color})`,
                }}
              />
            )}
          </svg>
        </div>
      )}

      {/* Main luminous ring */}
      <View
        style={[
          styles.outerRing,
          {
            width: ringSize,
            height: ringSize,
            borderRadius: half,
            borderColor: isCountingDown ? '#FFFFFF' : player.color,
            backgroundColor: `${player.color}2E`,
            shadowColor: player.color,
          },
        ]}
      >
        <View
          style={[
            styles.innerCore,
            {
              width: Math.round(ringSize * 0.54),
              height: Math.round(ringSize * 0.54),
              borderRadius: Math.round(ringSize * 0.27),
              backgroundColor: player.color,
            },
          ]}
        >
          <Text style={styles.coreGlyph}>
            {keyChar
              ? keyChar
              : player.gender === 'female'
              ? '♀'
              : player.gender === 'male'
              ? '♂'
              : `${index + 1}`}
          </Text>
        </View>
      </View>

      {/* Edge-aware floating label outside fingertip */}
      <View
        style={[
          styles.floatingTag,
          flipTagBelow ? styles.floatingTagBelow : styles.floatingTagAbove,
        ]}
      >
        <Text style={[styles.floatingTagText, { color: '#FFFFFF' }]} numberOfLines={1}>
          {badgeText}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 15,
  },
  halo: {
    position: 'absolute',
  },
  outerRing: {
    borderWidth: 3.5,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.75,
    shadowRadius: 18,
    elevation: 10,
  },
  innerCore: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.65)',
  },
  coreGlyph: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  floatingTag: {
    position: 'absolute',
    alignSelf: 'center',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
  },
  floatingTagAbove: {
    top: -26,
  },
  floatingTagBelow: {
    bottom: -26,
  },
  floatingTagText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
    fontVariant: ['tabular-nums'],
  },
});
