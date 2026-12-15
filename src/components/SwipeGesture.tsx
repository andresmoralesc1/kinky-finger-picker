import React, { ReactNode, useRef, useEffect } from 'react';
import { View, StyleSheet, Dimensions, Animated } from 'react-native';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';

const getSwipeThreshold = () => Math.min(130, Dimensions.get('window').width * 0.24);
const getScreenWidth = () => Dimensions.get('window').width;

export interface SwipeGestureProps {
  children: ReactNode;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
  enabled?: boolean;
  enableLeftSwipe?: boolean;
  enableRightSwipe?: boolean;
  enableUpSwipe?: boolean;
  enableDownSwipe?: boolean;
}

/**
 * Scroll-friendly swipe gesture wrapper.
 * Activates only on clear horizontal intent (activeOffsetX) and yields cleanly
 * to vertical scrolling (failOffsetY) when vertical swipes are disabled.
 */
export const SwipeGesture: React.FC<SwipeGestureProps> = ({
  children,
  onSwipeLeft,
  onSwipeRight,
  onSwipeUp,
  onSwipeDown,
  enabled = true,
  enableLeftSwipe = true,
  enableRightSwipe = true,
  enableUpSwipe = false,
  enableDownSwipe = false,
}) => {
  const translateX = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  const swipeThresholdRef = useRef(getSwipeThreshold());
  const screenWidthRef = useRef(getScreenWidth());

  useEffect(() => {
    const updateDimensions = () => {
      swipeThresholdRef.current = getSwipeThreshold();
      screenWidthRef.current = getScreenWidth();
    };

    const subscription = Dimensions.addEventListener('change', updateDimensions);
    return () => subscription?.remove();
  }, []);

  const horizontalOnly = !enableUpSwipe && !enableDownSwipe;

  let panGesture = Gesture.Pan().enabled(enabled);

  if (horizontalOnly) {
    panGesture = panGesture.activeOffsetX([-24, 24]).failOffsetY([-18, 18]);
  }

  panGesture = panGesture
    .onStart(() => {
      Animated.timing(opacity, {
        toValue: 0.92,
        duration: 120,
        useNativeDriver: true,
      }).start();
    })
    .onUpdate((event) => {
      if (horizontalOnly) {
        const clampedX =
          event.translationX > 0 && !enableRightSwipe
            ? event.translationX * 0.15
            : event.translationX < 0 && !enableLeftSwipe
            ? event.translationX * 0.15
            : event.translationX;
        translateX.setValue(clampedX);
      } else {
        translateX.setValue(event.translationX);
        translateY.setValue(event.translationY);
      }
    })
    .onEnd((event) => {
      const { translationX, translationY, velocityX } = event;
      const swipeThreshold = swipeThresholdRef.current;
      const screenWidth = screenWidthRef.current;

      Animated.timing(opacity, {
        toValue: 1,
        duration: 140,
        useNativeDriver: true,
      }).start();

      if (horizontalOnly || Math.abs(translationX) > Math.abs(translationY)) {
        const fastRight = velocityX > 750 && translationX > 45;
        const fastLeft = velocityX < -750 && translationX < -45;

        if ((translationX > swipeThreshold || fastRight) && enableRightSwipe && onSwipeRight) {
          onSwipeRight();
          Animated.timing(translateX, {
            toValue: screenWidth,
            duration: 180,
            useNativeDriver: true,
          }).start(() => translateX.setValue(0));
        } else if ((translationX < -swipeThreshold || fastLeft) && enableLeftSwipe && onSwipeLeft) {
          onSwipeLeft();
          Animated.timing(translateX, {
            toValue: -screenWidth,
            duration: 180,
            useNativeDriver: true,
          }).start(() => translateX.setValue(0));
        } else {
          Animated.spring(translateX, {
            toValue: 0,
            tension: 110,
            friction: 11,
            useNativeDriver: true,
          }).start();
        }
      } else {
        if (translationY > swipeThreshold && enableDownSwipe && onSwipeDown) {
          onSwipeDown();
          Animated.timing(translateY, {
            toValue: screenWidth,
            duration: 180,
            useNativeDriver: true,
          }).start(() => translateY.setValue(0));
        } else if (translationY < -swipeThreshold && enableUpSwipe && onSwipeUp) {
          onSwipeUp();
          Animated.timing(translateY, {
            toValue: -screenWidth,
            duration: 180,
            useNativeDriver: true,
          }).start(() => translateY.setValue(0));
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            tension: 110,
            friction: 11,
            useNativeDriver: true,
          }).start();
        }
      }
    });

  const rotate = translateX.interpolate({
    inputRange: [-220, 0, 220],
    outputRange: ['-4deg', '0deg', '4deg'],
    extrapolate: 'clamp',
  });

  const animatedStyle = {
    transform: [{ translateX }, { translateY }, { rotate }],
    opacity,
  };

  return (
    <View style={styles.container}>
      <GestureDetector gesture={panGesture}>
        <Animated.View style={[styles.content, animatedStyle]}>
          {children}
        </Animated.View>
      </GestureDetector>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
});

export interface SwipeableScreenProps {
  children: ReactNode;
  onBack?: () => void;
  onNext?: () => void;
  canGoBack?: boolean;
  canGoNext?: boolean;
}

export const SwipeableScreen: React.FC<SwipeableScreenProps> = ({
  children,
  onBack,
  onNext,
  canGoBack = true,
  canGoNext = false,
}) => {
  return (
    <SwipeGesture
      onSwipeRight={canGoBack ? onBack : undefined}
      onSwipeLeft={canGoNext ? onNext : undefined}
      enableRightSwipe={canGoBack}
      enableLeftSwipe={canGoNext}
    >
      {children}
    </SwipeGesture>
  );
};
