import React from 'react';
import { View, Text, StyleSheet, Platform, useWindowDimensions } from 'react-native';

interface Props {
  title?: string;
  subtitle?: string;
  tagline?: string;
  align?: 'left' | 'center';
}

export default function RainbowHeroTitle({
  title = 'Kinky Finger Picker',
  subtitle,
  tagline = 'Pon tus dedos en la pantalla y rompe el hielo',
  align = 'left',
}: Props) {
  const { width } = useWindowDimensions();
  const isNarrow = width <= 480;
  const isCentered = align === 'center';

  return (
    <View style={[styles.container, isCentered && styles.containerCenter]}>
      <Text
        style={[
          styles.title,
          isNarrow ? styles.titleMobile : styles.titleDesktop,
          isCentered && styles.textCenter,
        ]}
      >
        {title}
      </Text>

      {subtitle ? (
        <Text style={[styles.subtitleText, isCentered && styles.textCenter]}>{subtitle}</Text>
      ) : null}

      {tagline ? (
        <Text style={[styles.taglineText, isCentered && styles.textCenter]}>{tagline}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'flex-start',
    justifyContent: 'center',
    width: '100%',
  },
  containerCenter: {
    alignItems: 'center',
  },
  title: {
    fontFamily: Platform.OS === 'web' ? "'Plus Jakarta Sans', -apple-system, sans-serif" : undefined,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -1.1,
  },
  titleDesktop: {
    fontSize: 34,
    lineHeight: 38,
    marginBottom: 6,
  },
  titleMobile: {
    fontSize: 25,
    lineHeight: 30,
    marginBottom: 4,
  },
  textCenter: {
    textAlign: 'center',
  },
  subtitleText: {
    color: '#A1A1AA',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  taglineText: {
    color: '#A1A1AA',
    fontSize: 14,
    lineHeight: 20,
    maxWidth: 480,
    fontWeight: '400',
  },
});
