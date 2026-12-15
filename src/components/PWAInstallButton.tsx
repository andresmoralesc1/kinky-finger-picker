import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, Platform } from 'react-native';
import { usePWAInstall, useOnlineStatus } from '../hooks/usePWAInstall';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { OpticMeshCard } from './ui/OpticSurface';
import { ModernIcon } from './ui/ModernIcon';

interface InstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: InstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { theme } = useTheme();
  const { tr } = useLanguage();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (Platform.OS !== 'web' || isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <TouchableOpacity
        style={[styles.installBtn, compact && styles.installBtnCompact]}
        onPress={install}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={tr('Instalar aplicación', 'Install app')}
      >
        <ModernIcon name="download" size={16} color="#E4E4E7" strokeWidth={2} />
        <Text style={styles.installBtnText}>
          {compact
            ? tr('Instalar', 'Install')
            : tr('Instalar App (Modo Offline)', 'Install App (Offline Mode)')}
        </Text>
      </TouchableOpacity>
    );
  }

  if (isIOS) {
    return (
      <>
        <TouchableOpacity
          style={[styles.installBtn, compact && styles.installBtnCompact]}
          onPress={() => setShowIOSGuide(true)}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={tr('Instalar en iPhone o iPad', 'Install on iPhone or iPad')}
        >
          <ModernIcon name="download" size={16} color="#E4E4E7" strokeWidth={2} />
          <Text style={styles.installBtnText}>{tr('Instalar en iOS', 'Install on iOS')}</Text>
        </TouchableOpacity>

        <Modal
          visible={showIOSGuide}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowIOSGuide(false)}
        >
          <View style={styles.modalOverlay}>
            <OpticMeshCard
              tone="sapphire"
              luminous
              style={styles.modalCardWrap}
              contentStyle={styles.modalCardInner}
            >
              <View style={styles.modalHeaderRow}>
                <Text style={styles.modalTitle}>
                  {tr('Instalar en iPhone / iPad', 'Install on iPhone / iPad')}
                </Text>
                <TouchableOpacity
                  style={styles.modalCloseBtn}
                  onPress={() => setShowIOSGuide(false)}
                >
                  <ModernIcon name="x" size={19} color="#A1A1AA" strokeWidth={2} />
                </TouchableOpacity>
              </View>
              <Text style={styles.modalBody}>
                {tr('1. Toca el botón de ', '1. Tap the ')}
                <Text style={styles.bold}>{tr('Compartir', 'Share')}</Text>
                {tr(' en la barra de Safari.\n', ' button in Safari.\n')}
                {tr('2. Desliza hacia abajo y elige ', '2. Scroll down and pick ')}
                <Text style={styles.bold}>
                  {tr('Agregar a pantalla de inicio', 'Add to Home Screen')}
                </Text>
                {'.\n'}
                {tr(
                  '3. ¡Listo! Podrás jugar a pantalla completa incluso sin señal.',
                  '3. Done! Play full-screen even offline.'
                )}
              </Text>
              <TouchableOpacity
                style={[styles.closeBtn, { backgroundColor: theme.colors.primary }]}
                onPress={() => setShowIOSGuide(false)}
              >
                <Text style={styles.closeBtnText}>{tr('Entendido', 'Got it')}</Text>
              </TouchableOpacity>
            </OpticMeshCard>
          </View>
        </Modal>
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  const { tr } = useLanguage();
  if (Platform.OS !== 'web' || isOnline) return null;

  return (
    <View style={styles.offlineBanner} pointerEvents="none">
      <View style={styles.offlineDot} />
      <Text style={styles.offlineText}>
        {tr(
          'Modo sin conexión — Jugando desde caché local',
          'Offline mode — Playing from local cache'
        )}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  installBtn: {
    width: '100%',
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.04)',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
  },
  installBtnCompact: {
    width: 'auto',
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  installBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCardWrap: {
    width: '100%',
    maxWidth: 400,
  },
  modalCardInner: {
    padding: 22,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  modalCloseBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  modalBody: {
    color: '#A1A1AA',
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 20,
  },
  bold: {
    fontWeight: '800',
    color: '#FFFFFF',
  },
  closeBtn: {
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  closeBtnText: {
    color: '#FFFFFF',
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
    backgroundColor: '#0B0B0E',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.5)',
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  offlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#F59E0B',
  },
  offlineText: {
    color: '#FDE68A',
    fontSize: 12,
    fontWeight: '700',
  },
});
