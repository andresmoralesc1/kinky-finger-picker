/**
 * Visual Themes System
 * Provides multiple color schemes for customization
 */

export type ThemeName = 'default' | 'neon' | 'pastel' | 'dark' | 'ocean' | 'sunset';

export interface Theme {
  id: ThemeName;
  name: string;
  emoji: string;
  description: string;
  unlockRequirement: {
    type: 'level' | 'achievement' | 'rounds';
    value: number | string;
    label: string;
  };
  colors: {
    background: string;
    primary: string;
    secondary: string;
    accent: string;
    text: string;
    textSecondary: string;
    success: string;
    warning: string;
    danger: string;
    cardBackground: string;
    borderColor: string;
    playerColors: string[];
    gradients: {
      primary: readonly [string, string];
      secondary: readonly [string, string];
      accent: readonly [string, string];
    };
  };
}

export const THEMES: Record<ThemeName, Theme> = {
  default: {
    id: 'default',
    name: 'Clásico Carmesí',
    emoji: '💋',
    description: 'El estilo original rojo pasión y negro profundo.',
    unlockRequirement: {
      type: 'level',
      value: 1,
      label: 'Disponible desde el inicio',
    },
    colors: {
      background: '#050205',
      primary: '#E50914',
      secondary: '#9B0014',
      accent: '#FF4D5A',
      text: '#FFFFFF',
      textSecondary: '#B8B8C2',
      success: '#10B981',
      warning: '#F59E0B',
      danger: '#E50914',
      cardBackground: '#141118',
      borderColor: 'rgba(255, 255, 255, 0.16)',
      playerColors: [
        '#E50914',
        '#FF2A6D',
        '#8338EC',
        '#3A86FF',
        '#06FFA5',
        '#FFBE0B',
      ],
      gradients: {
        primary: ['#E50914', '#8B0010'],
        secondary: ['#B81D24', '#4A0E17'],
        accent: ['#FF2A3A', '#9B0014'],
      },
    },
  },

  neon: {
    id: 'neon',
    name: 'Noches Neón',
    emoji: '✨',
    description: 'Luces magenta y cian estilo club nocturno.',
    unlockRequirement: {
      type: 'level',
      value: 2,
      label: 'Alcanza el Nivel 2',
    },
    colors: {
      background: '#070612',
      primary: '#EC4899',
      secondary: '#06B6D4',
      accent: '#A855F7',
      text: '#FFFFFF',
      textSecondary: '#CBD5E1',
      success: '#22C55E',
      warning: '#FACC15',
      danger: '#F43F5E',
      cardBackground: '#131129',
      borderColor: 'rgba(236, 72, 153, 0.35)',
      playerColors: [
        '#EC4899',
        '#06B6D4',
        '#A855F7',
        '#22C55E',
        '#FACC15',
        '#FB7185',
      ],
      gradients: {
        primary: ['#EC4899', '#7C3AED'],
        secondary: ['#0891B2', '#4F46E5'],
        accent: ['#D946EF', '#EC4899'],
      },
    },
  },

  dark: {
    id: 'dark',
    name: 'Medianoche',
    emoji: '🌙',
    description: 'Elegante, sobrio y misterioso con reflejos zafiro.',
    unlockRequirement: {
      type: 'rounds',
      value: 5,
      label: 'Juega 5 rondas',
    },
    colors: {
      background: '#090D16',
      primary: '#3B82F6',
      secondary: '#1D4ED8',
      accent: '#60A5FA',
      text: '#F1F5F9',
      textSecondary: '#94A3B8',
      success: '#34D399',
      warning: '#FBBF24',
      danger: '#F87171',
      cardBackground: '#111827',
      borderColor: 'rgba(96, 165, 250, 0.25)',
      playerColors: [
        '#3B82F6',
        '#60A5FA',
        '#818CF8',
        '#34D399',
        '#F59E0B',
        '#F43F5E',
      ],
      gradients: {
        primary: ['#2563EB', '#1E3A8A'],
        secondary: ['#4F46E5', '#1E1B4B'],
        accent: ['#0EA5E9', '#1D4ED8'],
      },
    },
  },

  sunset: {
    id: 'sunset',
    name: 'Atardecer Urbano',
    emoji: '🌅',
    description: 'Tonos ámbar, coral y vino cálido para subir la temperatura.',
    unlockRequirement: {
      type: 'rounds',
      value: 15,
      label: 'Juega 15 rondas',
    },
    colors: {
      background: '#140914',
      primary: '#F97316',
      secondary: '#BE123C',
      accent: '#FBBF24',
      text: '#FFF7ED',
      textSecondary: '#FDBA74',
      success: '#34D399',
      warning: '#FBBF24',
      danger: '#EF4444',
      cardBackground: '#241222',
      borderColor: 'rgba(249, 115, 22, 0.35)',
      playerColors: [
        '#F97316',
        '#FB7185',
        '#FBBF24',
        '#EC4899',
        '#EF4444',
        '#A855F7',
      ],
      gradients: {
        primary: ['#EA580C', '#9F1239'],
        secondary: ['#D97706', '#9A3412'],
        accent: ['#F97316', '#BE123C'],
      },
    },
  },

  ocean: {
    id: 'ocean',
    name: 'Brisa Marina',
    emoji: '🌊',
    description: 'Turquesa profundo y reflejos aguamarina.',
    unlockRequirement: {
      type: 'level',
      value: 4,
      label: 'Alcanza el Nivel 4',
    },
    colors: {
      background: '#03131E',
      primary: '#06B6D4',
      secondary: '#0F766E',
      accent: '#2DD4BF',
      text: '#ECFEFF',
      textSecondary: '#99F6E4',
      success: '#10B981',
      warning: '#FBBF24',
      danger: '#FB7185',
      cardBackground: '#082534',
      borderColor: 'rgba(45, 212, 191, 0.3)',
      playerColors: [
        '#06B6D4',
        '#2DD4BF',
        '#38BDF8',
        '#34D399',
        '#A78BFA',
        '#FB7185',
      ],
      gradients: {
        primary: ['#0891B2', '#115E59'],
        secondary: ['#0284C7', '#0F766E'],
        accent: ['#14B8A6', '#0369A1'],
      },
    },
  },

  pastel: {
    id: 'pastel',
    name: 'Terciopelo Rosa',
    emoji: '🌸',
    description: 'Romántico en tonos ciruela y rosa eléctrico suave.',
    unlockRequirement: {
      type: 'achievement',
      value: 'first_blood',
      label: 'Desbloquea el logro Primera Sangre',
    },
    colors: {
      background: '#120814',
      primary: '#F472B6',
      secondary: '#A855F7',
      accent: '#FB7185',
      text: '#FDF2F8',
      textSecondary: '#FBCFE8',
      success: '#34D399',
      warning: '#FCD34D',
      danger: '#FB7185',
      cardBackground: '#221026',
      borderColor: 'rgba(244, 114, 182, 0.35)',
      playerColors: [
        '#F472B6',
        '#C084FC',
        '#FB7185',
        '#38BDF8',
        '#34D399',
        '#FBBF24',
      ],
      gradients: {
        primary: ['#DB2777', '#7E22CE'],
        secondary: ['#9333EA', '#BE185D'],
        accent: ['#EC4899', '#9333EA'],
      },
    },
  },
};

export const getTheme = (themeName: ThemeName): Theme => {
  return THEMES[themeName] || THEMES.default;
};

export const isThemeUnlocked = (
  theme: Theme,
  userProgress: { level: number; achievements: Array<{ id: string; unlocked: boolean }>; stats: { totalRounds: number } }
): boolean => {
  const { type, value } = theme.unlockRequirement;

  switch (type) {
    case 'level':
      return userProgress.level >= (value as number);
    case 'achievement':
      return userProgress.achievements.some(
        a => a.id === value && a.unlocked
      );
    case 'rounds':
      return userProgress.stats.totalRounds >= (value as number);
    default:
      return false;
  }
};

export const getUnlockedThemes = (
  userProgress: { level: number; achievements: Array<{ id: string; unlocked: boolean }>; stats: { totalRounds: number } }
): Theme[] => {
  return Object.values(THEMES).filter(theme =>
    isThemeUnlocked(theme, userProgress)
  );
};

export const getLockedThemes = (
  userProgress: { level: number; achievements: Array<{ id: string; unlocked: boolean }>; stats: { totalRounds: number } }
): Theme[] => {
  return Object.values(THEMES).filter(
    theme => !isThemeUnlocked(theme, userProgress)
  );
};
