import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, Platform } from 'react-native';
import { usePWAInstall, useOnlineStatus } from '../hooks/usePWAInstall';
import { useTheme } from '../context/ThemeContext';

interface InstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: InstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { theme } = useTheme();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (Platform.OS !== 'web' || isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <TouchableOpacity
        style={[
          styles.installBtn,
          compact && styles.installBtnCompact,
          { borderColor: theme.colors.primary, backgroundColor: 'rgba(255,255,255,0.08)' },
        ]}
        onPress={install}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Instalar aplicación"
      >
        <Text style={styles.installBtnText}>📲 {compact ? 'Instalar' : 'Instalar App (Modo Offline)'}</Text>
      </TouchableOpacity>
    );
  }

  if (isIOS) {
    return (
      <>
        <TouchableOpacity
          style={[
            styles.installBtn,
            compact && styles.installBtnCompact,
            { borderColor: theme.colors.primary, backgroundColor: 'rgba(255,255,255,0.08)' },
          ]}
          onPress={() => setShowIOSGuide(true)}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Instalar en iPhone o iPad"
        >
          <Text style={styles.installBtnText}>📲 Instalar en iOS</Text>
        </TouchableOpacity>

        <Modal
          visible={showIOSGuide}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowIOSGuide(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>📲 Instalar en iPhone / iPad</Text>
              <Text style={styles.modalBody}>
                1. Toca el botón de <Text style={styles.bold}>Compartir</Text> en la barra de Safari.{'\n'}
                2. Desliza hacia abajo y elige <Text style={styles.bold}>Agregar a pantalla de inicio</Text>.{'\n'}
                3. ¡Listo! Podrás jugar a pantalla completa incluso sin señal.
              </Text>
              <TouchableOpacity
                style={[styles.closeBtn, { backgroundColor: theme.colors.primary }]}
                onPress={() => setShowIOSGuide(false)}
              >
                <Text style={styles.closeBtnText}>Entendido</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (Platform.OS !== 'web' || isOnline) return null;

  return (
    <View style={styles.offlineBanner} pointerEvents="none">
      <View style={styles.offlineDot} />
      <Text style={styles.offlineText}>Modo sin conexión — Jugando desde caché local</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  installBtn: {
    width: '100%',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    marginTop: 4,
  },
  installBtnCompact: {
    width: 'auto',
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginTop: 0,
  },
  installBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.82)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#141118',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  modalTitle: {
    color: '#fff',
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 12,
    textAlign: 'center',
  },
  modalBody: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 20,
  },
  bold: {
    fontWeight: '800',
    color: '#fff',
  },
  closeBtn: {
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  closeBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
  },
  offlineBanner: {
    position: 'absolute',
    bottom: 14,
    left: 14,
    right: 14,
    zIndex: 9999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(217, 119, 6, 0.94)',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  offlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#fff',
  },
  offlineText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
});
