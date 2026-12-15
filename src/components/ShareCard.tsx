import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import ViewShot from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { IntensityLevel } from '../types';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import {
  OpticMeshCard,
  SilkMeshBanner,
  getToneForLevel,
  OPTIC_TONES,
} from './ui/OpticSurface';
import { ModernIcon, ModernIconName } from './ui/ModernIcon';

interface ShareCardProps {
  title: string;
  subtitle?: string;
  emoji: string;
  stats?: {
    rounds?: number;
    level?: IntensityLevel;
    timesSelected?: number;
    completionRate?: number;
  };
  onShareSuccess?: () => void;
  onClose: () => void;
}

function getLevelIcon(level?: IntensityLevel): ModernIconName {
  switch (level) {
    case 'love':
      return 'heart';
    case 'mild':
      return 'sparkles';
    case 'spicy':
      return 'flame';
    case 'extreme':
      return 'zap';
    default:
      return 'sparkles';
  }
}

export default function ShareCard({
  title,
  subtitle,
  emoji,
  stats,
  onShareSuccess,
  onClose,
}: ShareCardProps) {
  const { theme } = useTheme();
  const { tr } = useLanguage();
  const viewShotRef = useRef<ViewShot>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const levelLabels: Record<IntensityLevel, string> = {
    love: tr('Enamorarse', 'Fall in Love'),
    mild: tr('Suave', 'Mild'),
    spicy: tr('Picante', 'Spicy'),
    extreme: tr('Extremo', 'Extreme'),
  };

  const tone = stats?.level ? getToneForLevel(stats.level) : 'extreme';
  const toneTokens = OPTIC_TONES[tone];

  const handleShare = async () => {
    const shareText = `${emoji ? `${emoji} ` : ''}${title}${subtitle ? `\n\n"${subtitle}"` : ''}${
      stats?.level ? `\n${tr('Nivel', 'Level')}: ${levelLabels[stats.level]}` : ''
    }`;

    if (Platform.OS === 'web') {
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
          await navigator.share({ title, text: shareText });
          setStatusMessage(tr('Compartido', 'Shared'));
          onShareSuccess?.();
          return;
        }
        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(shareText);
          setStatusMessage(tr('Copiado al portapapeles', 'Copied to clipboard'));
          onShareSuccess?.();
          return;
        }
        setStatusMessage(tr('Copia el texto manualmente', 'Copy text manually'));
      } catch {
        setStatusMessage(
          tr('No se pudo compartir en este navegador', 'Could not share in this browser')
        );
      }
      return;
    }

    try {
      if (!viewShotRef.current?.capture) return;
      const uri = await viewShotRef.current.capture();
      const isAvailable = await Sharing.isAvailableAsync();

      if (isAvailable) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: tr('¡Comparte tu momento!', 'Share your moment!'),
        });
        onShareSuccess?.();
      } else {
        setStatusMessage(
          tr('Compartir no disponible en este dispositivo', 'Sharing unavailable on this device')
        );
      }
    } catch {
      setStatusMessage(tr('No se pudo generar la imagen', 'Could not capture share image'));
    }
  };

  return (
    <View style={styles.overlay}>
      <ViewShot ref={viewShotRef} options={{ format: 'png', quality: 0.9 }}>
        <OpticMeshCard
          tone={tone}
          luminous
          borderColor={toneTokens.border}
          style={styles.cardWrap}
        >
          <SilkMeshBanner
            colors={[toneTokens.glow, toneTokens.secondaryGlow, '#07070B']}
            bloomColors={[toneTokens.glow, toneTokens.accent, toneTokens.secondaryGlow]}
            style={styles.silkHeader}
          >
            <ModernIcon
              name={getLevelIcon(stats?.level)}
              size={30}
              color="#FFFFFF"
              strokeWidth={1.7}
            />
            <Text style={styles.title}>{title.toUpperCase()}</Text>
          </SilkMeshBanner>

          <View style={styles.cardBody}>
            {subtitle && <Text style={styles.subtitle}>&ldquo;{subtitle}&rdquo;</Text>}

            {stats && (
              <View style={styles.statsContainer}>
                {stats.rounds !== undefined && (
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{stats.rounds}</Text>
                    <Text style={styles.statLabel}>{tr('Rondas', 'Rounds')}</Text>
                  </View>
                )}
                {stats.level && (
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: toneTokens.accent }]}>
                      {toneTokens.degree}
                    </Text>
                    <Text style={styles.statLabel}>{levelLabels[stats.level]}</Text>
                  </View>
                )}
                {stats.timesSelected !== undefined && (
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{stats.timesSelected}x</Text>
                    <Text style={styles.statLabel}>{tr('Elegido', 'Picked')}</Text>
                  </View>
                )}
                {stats.completionRate !== undefined && (
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{stats.completionRate}%</Text>
                    <Text style={styles.statLabel}>{tr('Completado', 'Done')}</Text>
                  </View>
                )}
              </View>
            )}

            <View style={styles.branding}>
              <Text style={styles.brandingText}>KINKY FINGER PICKER</Text>
            </View>
          </View>
        </OpticMeshCard>
      </ViewShot>

      {statusMessage && (
        <View style={styles.statusBanner}>
          <ModernIcon name="check" size={14} color="#34D399" strokeWidth={2.4} />
          <Text style={styles.statusBannerText}>{statusMessage}</Text>
        </View>
      )}

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.shareButton, { backgroundColor: theme.colors.primary }]}
          onPress={handleShare}
          activeOpacity={0.86}
        >
          <ModernIcon
            name={Platform.OS === 'web' ? 'copy' : 'share'}
            size={16}
            color="#FFFFFF"
            strokeWidth={2.1}
          />
          <Text style={styles.shareButtonText}>
            {Platform.OS === 'web'
              ? tr('Copiar / Compartir', 'Copy / Share')
              : tr('Compartir', 'Share')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.closeButton} onPress={onClose} activeOpacity={0.8}>
          <Text style={styles.closeButtonText}>{tr('Cerrar', 'Close')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    zIndex: 1000,
  },
  cardWrap: {
    width: 340,
  },
  silkHeader: {
    paddingVertical: 22,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  title: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.8,
    textAlign: 'center',
    color: '#FFFFFF',
  },
  cardBody: {
    padding: 26,
    alignItems: 'center',
  },
  subtitle: {
    fontSize: 19,
    lineHeight: 28,
    color: '#FFFFFF',
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 22,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 18,
    marginBottom: 18,
  },
  statItem: {
    alignItems: 'center',
    minWidth: 70,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 2,
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontSize: 10.5,
    color: '#A1A1AA',
    textTransform: 'uppercase',
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  branding: {
    marginTop: 8,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
    width: '100%',
    alignItems: 'center',
  },
  brandingText: {
    fontSize: 11,
    color: '#71717A',
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 14,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  statusBannerText: {
    color: '#34D399',
    fontSize: 13,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 22,
    borderRadius: 14,
  },
  shareButtonText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  closeButton: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingVertical: 13,
    paddingHorizontal: 22,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  closeButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#E4E4E7',
  },
});
