import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';

interface Props {
  x: number;
  y: number;
  color: string;
  size?: number;
  onComplete?: () => void;
}

export default function RippleEffect({ x, y, color, size = 140, onComplete }: Props) {
  const scaleAnim = useRef(new Animated.Value(0.35)).current;
  const opacityAnim = useRef(new Animated.Value(0.85)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 1.35,
        duration: 520,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 520,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onComplete?.();
    });
  }, [scaleAnim, opacityAnim, onComplete]);

  const half = size / 2;

  return (
    <Animated.View
      style={[
        styles.ripple,
        {
          left: x - half,
          top: y - half,
          width: size,
          height: size,
          borderRadius: half,
          borderColor: color,
          transform: [{ scale: scaleAnim }],
          opacity: opacityAnim,
        },
      ]}
      pointerEvents="none"
    />
  );
}

const styles = StyleSheet.create({
  ripple: {
    position: 'absolute',
    borderWidth: 2.5,
    backgroundColor: 'transparent',
  },
});
