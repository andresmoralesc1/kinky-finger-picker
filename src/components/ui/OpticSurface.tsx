import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  StyleProp,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { IntensityLevel } from '../../types';
import { ModernIcon } from './ModernIcon';

export type OpticTone =
  | 'obsidian'
  | 'love'
  | 'mild'
  | 'spicy'
  | 'extreme'
  | 'sapphire'
  | 'violet';

export interface OpticToneTokens {
  gradient: readonly [string, string, string];
  border: string;
  accent: string;
  glow: string;
  secondaryGlow: string;
  degree: string;
}

export const OPTIC_TONES: Record<OpticTone, OpticToneTokens> = {
  obsidian: {
    gradient: ['#111116', '#09090D', '#040406'],
    border: 'rgba(255, 255, 255, 0.11)',
    accent: '#FFFFFF',
    glow: '#E50914',
    secondaryGlow: '#52525B',
    degree: '—',
  },
  love: {
    gradient: ['#34061E', '#160410', '#070206'],
    border: 'rgba(244, 114, 182, 0.36)',
    accent: '#F472B6',
    glow: '#EC4899',
    secondaryGlow: '#A855F7',
    degree: '25°',
  },
  mild: {
    gradient: ['#052B25', '#041413', '#020708'],
    border: 'rgba(52, 211, 153, 0.34)',
    accent: '#34D399',
    glow: '#10B981',
    secondaryGlow: '#06B6D4',
    degree: '50°',
  },
  spicy: {
    gradient: ['#3A1407', '#180805', '#080303'],
    border: 'rgba(251, 146, 60, 0.36)',
    accent: '#FB923C',
    glow: '#F97316',
    secondaryGlow: '#EF4444',
    degree: '75°',
  },
  extreme: {
    gradient: ['#38050B', '#170306', '#070102'],
    border: 'rgba(229, 9, 20, 0.44)',
    accent: '#FF3B5C',
    glow: '#E50914',
    secondaryGlow: '#F43F5E',
    degree: '99°',
  },
  sapphire: {
    gradient: ['#091B3A', '#060D1E', '#03050B'],
    border: 'rgba(96, 165, 250, 0.34)',
    accent: '#60A5FA',
    glow: '#3B82F6',
    secondaryGlow: '#6366F1',
    degree: '—',
  },
  violet: {
    gradient: ['#1F0C38', '#0E061B', '#05020A'],
    border: 'rgba(167, 139, 250, 0.34)',
    accent: '#A78BFA',
    glow: '#8B5CF6',
    secondaryGlow: '#EC4899',
    degree: '—',
  },
};

export function getToneForLevel(level: IntensityLevel): OpticTone {
  return level;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) {
    return `rgba(229, 9, 20, ${alpha})`;
  }
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Subtle ambient optical glow along the top (and optional bottom) of pure #000000 OLED screens,
 * echoing the WarpCarousel lens glow so the entire application feels like one continuous optical stage.
 */
export function OpticAmbientGlow({
  color = '#E50914',
  intensity = 0.22,
  showBottom = false,
}: {
  color?: string;
  intensity?: number;
  showBottom?: boolean;
}) {
  const topStart = hexToRgba(color, intensity);
  const topMid = hexToRgba(color, intensity * 0.32);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient
        colors={[topStart, topMid, 'rgba(0,0,0,0)']}
        locations={[0, 0.45, 1]}
        style={styles.topGlow}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
      />
      {showBottom && (
        <LinearGradient
          colors={['rgba(0,0,0,0)', topMid, topStart]}
          locations={[0, 0.55, 1]}
          style={styles.bottomGlow}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
        />
      )}
    </View>
  );
}

interface SilkMeshBannerProps {
  colors: readonly [string, string, ...string[]];
  bloomColors?: readonly string[];
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

/**
 * Luminous silk-mesh gradient banner that echoes the Home WarpCarousel fluid mesh folds
 * using lightweight layered radial blooms on web and crisp gradients everywhere.
 */
export function SilkMeshBanner({
  colors,
  bloomColors,
  style,
  children,
}: SilkMeshBannerProps) {
  const c0 = bloomColors?.[0] || colors[0] || '#E50914';
  const c1 = bloomColors?.[1] || colors[1] || c0;
  const c2 = bloomColors?.[2] || colors[colors.length - 1] || c1;

  const webMeshStyle =
    Platform.OS === 'web'
      ? ({
          backgroundImage: [
            `radial-gradient(125% 95% at 14% 12%, ${hexToRgba(c0, 0.72)} 0%, rgba(0,0,0,0) 62%)`,
            `radial-gradient(110% 90% at 88% 18%, ${hexToRgba(c1, 0.62)} 0%, rgba(0,0,0,0) 64%)`,
            `radial-gradient(120% 90% at 54% 96%, ${hexToRgba(c2, 0.56)} 0%, rgba(0,0,0,0) 66%)`,
            `linear-gradient(135deg, ${hexToRgba(c0, 0.36)} 0%, #09090D 54%, ${hexToRgba(c1, 0.32)} 100%)`,
          ].join(', '),
        } as unknown as ViewStyle)
      : undefined;

  return (
    <View style={[styles.silkBannerOuter, style]}>
      <LinearGradient
        colors={colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFill, styles.silkBannerBase]}
      />
      {Platform.OS === 'web' && (
        <View style={[StyleSheet.absoluteFill, webMeshStyle]} pointerEvents="none" />
      )}
      <LinearGradient
        colors={['rgba(255,255,255,0.14)', 'rgba(0,0,0,0.06)', 'rgba(0,0,0,0.62)']}
        locations={[0, 0.4, 1]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <View style={styles.specularSheen} pointerEvents="none" />
      {children}
    </View>
  );
}

interface OpticMeshCardProps {
  tone?: OpticTone;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  borderColor?: string;
  accentGlow?: string;
  secondaryGlow?: string;
  luminous?: boolean;
}

/**
 * Unified luminous mesh-glass card sharing the exact deep gradient, fluid silk bloom,
 * 1px hairline rim, and specular top sheen aesthetic of WarpCarousel across every screen in the app.
 */
export function OpticMeshCard({
  tone = 'obsidian',
  children,
  style,
  contentStyle,
  borderColor,
  accentGlow,
  secondaryGlow,
  luminous = false,
}: OpticMeshCardProps) {
  const tokens = OPTIC_TONES[tone] || OPTIC_TONES.obsidian;
  const primaryBloom = accentGlow || tokens.glow;
  const altBloom = secondaryGlow || tokens.secondaryGlow;
  const showSilkBloom = luminous || tone !== 'obsidian' || Boolean(accentGlow);

  const webSilkOverlay =
    Platform.OS === 'web' && showSilkBloom
      ? ({
          backgroundImage: [
            `radial-gradient(95% 80% at 8% 0%, ${hexToRgba(primaryBloom, luminous ? 0.34 : 0.2)} 0%, rgba(0,0,0,0) 64%)`,
            `radial-gradient(85% 75% at 94% 100%, ${hexToRgba(altBloom, luminous ? 0.24 : 0.14)} 0%, rgba(0,0,0,0) 66%)`,
          ].join(', '),
        } as unknown as ViewStyle)
      : undefined;

  return (
    <View
      style={[
        styles.meshOuter,
        { borderColor: borderColor || tokens.border },
        style,
      ]}
    >
      <LinearGradient
        colors={tokens.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.meshInner, contentStyle]}
      >
        {webSilkOverlay && (
          <View style={[StyleSheet.absoluteFill, webSilkOverlay]} pointerEvents="none" />
        )}
        <View style={styles.specularSheen} pointerEvents="none" />
        {children}
      </LinearGradient>
    </View>
  );
}

interface OpticHeaderProps {
  title: string;
  backLabel: string;
  onBack: () => void;
  rightSlot?: React.ReactNode;
}

/**
 * Uniform OLED navigation header with consistent spacing, crisp typography, and hairline divider.
 */
export function OpticHeader({ title, backLabel, onBack, rightSlot }: OpticHeaderProps) {
  const cleanLabel = backLabel.replace(/^←\s*/, '').trim();
  return (
    <View style={styles.header}>
      <TouchableOpacity
        style={styles.backBtn}
        onPress={onBack}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel={cleanLabel}
      >
        <ModernIcon name="arrow-left" size={18} color="#E4E4E7" strokeWidth={1.85} />
        <Text style={styles.backText}>{cleanLabel}</Text>
      </TouchableOpacity>
      <Text style={styles.headerTitle} numberOfLines={1}>
        {title}
      </Text>
      <View style={styles.rightSlot}>{rightSlot}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  topGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 220,
  },
  bottomGlow: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 180,
  },
  silkBannerOuter: {
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#07070B',
  },
  silkBannerBase: {
    opacity: 0.72,
  },
  meshOuter: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    backgroundColor: '#060609',
  },
  meshInner: {
    width: '100%',
    position: 'relative',
  },
  specularSheen: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'web' ? 22 : 48,
    paddingBottom: 14,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: 'rgba(0, 0, 0, 0.76)',
    zIndex: 10,
  },
  backBtn: {
    minWidth: 82,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  backText: {
    color: '#E4E4E7',
    fontSize: 14.5,
    fontWeight: '600',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  rightSlot: {
    minWidth: 82,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
  },
});
