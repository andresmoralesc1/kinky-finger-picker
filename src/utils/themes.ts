/**
 * Visual Themes System — True-Black OLED Luxury Edition
 * Every theme uses pure #000000 OLED canvas with refined obsidian surfaces and hairline borders.
 */

export type ThemeName = 'default' | 'neon' | 'pastel' | 'dark' | 'ocean' | 'sunset';

export interface Theme {
  id: ThemeName;
  name: string;
  nameEn?: string;
  emoji: string;
  description: string;
  descriptionEn?: string;
  unlockRequirement: {
    type: 'level' | 'achievement' | 'rounds';
    value: number | string;
    label: string;
    labelEn?: string;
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
    name: 'OLED Carmesí',
    nameEn: 'OLED Crimson',
    emoji: '🖤',
    description: 'Negro puro OLED con acentos carmesí de lujo.',
    descriptionEn: 'Pure OLED black paired with luxury crimson accents.',
    unlockRequirement: {
      type: 'level',
      value: 1,
      label: 'Disponible desde el inicio',
      labelEn: 'Available from the start',
    },
    colors: {
      background: '#000000',
      primary: '#E50914',
      secondary: '#A60612',
      accent: '#FF3B5C',
      text: '#FFFFFF',
      textSecondary: '#A1A1AA',
      success: '#10B981',
      warning: '#F59E0B',
      danger: '#E50914',
      cardBackground: '#0B0B0E',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      playerColors: [
        '#E50914',
        '#FF2E63',
        '#8B5CF6',
        '#3B82F6',
        '#10B981',
        '#F59E0B',
      ],
      gradients: {
        primary: ['#E50914', '#9E050E'],
        secondary: ['#220B12', '#0D070A'],
        accent: ['#FF2E54', '#A60612'],
      },
    },
  },

  neon: {
    id: 'neon',
    name: 'Noches Neón',
    nameEn: 'Neon Nights',
    emoji: '✨',
    description: 'Negro OLED con destellos magenta y cian.',
    descriptionEn: 'OLED black with crisp magenta and cyan highlights.',
    unlockRequirement: {
      type: 'level',
      value: 2,
      label: 'Alcanza el Nivel 2',
      labelEn: 'Reach Level 2',
    },
    colors: {
      background: '#000000',
      primary: '#EC4899',
      secondary: '#06B6D4',
      accent: '#A855F7',
      text: '#FFFFFF',
      textSecondary: '#A1A1AA',
      success: '#22C55E',
      warning: '#FACC15',
      danger: '#F43F5E',
      cardBackground: '#0B0A10',
      borderColor: 'rgba(236, 72, 153, 0.24)',
      playerColors: [
        '#EC4899',
        '#06B6D4',
        '#A855F7',
        '#22C55E',
        '#FACC15',
        '#FB7185',
      ],
      gradients: {
        primary: ['#EC4899', '#9333EA'],
        secondary: ['#0E7490', '#4338CA'],
        accent: ['#D946EF', '#DB2777'],
      },
    },
  },

  dark: {
    id: 'dark',
    name: 'Zafiro OLED',
    nameEn: 'OLED Sapphire',
    emoji: '🌙',
    description: 'Minimalismo nocturno en negro puro y azul zafiro.',
    descriptionEn: 'Minimal nocturnal aesthetic in pure black and sapphire.',
    unlockRequirement: {
      type: 'rounds',
      value: 5,
      label: 'Juega 5 rondas',
      labelEn: 'Play 5 rounds',
    },
    colors: {
      background: '#000000',
      primary: '#3B82F6',
      secondary: '#1D4ED8',
      accent: '#60A5FA',
      text: '#F8FAFC',
      textSecondary: '#94A3B8',
      success: '#34D399',
      warning: '#FBBF24',
      danger: '#F87171',
      cardBackground: '#0A0D12',
      borderColor: 'rgba(96, 165, 250, 0.2)',
      playerColors: [
        '#3B82F6',
        '#60A5FA',
        '#818CF8',
        '#34D399',
        '#F59E0B',
        '#F43F5E',
      ],
      gradients: {
        primary: ['#2563EB', '#1D4ED8'],
        secondary: ['#3730A3', '#1E1B4B'],
        accent: ['#0284C7', '#1D4ED8'],
      },
    },
  },

  sunset: {
    id: 'sunset',
    name: 'Ámbar Nocturno',
    nameEn: 'Nocturnal Amber',
    emoji: '🌅',
    description: 'Obsidiana profunda con reflejos cálidos de ámbar y vino.',
    descriptionEn: 'Deep obsidian with warm amber and wine reflections.',
    unlockRequirement: {
      type: 'rounds',
      value: 15,
      label: 'Juega 15 rondas',
      labelEn: 'Play 15 rounds',
    },
    colors: {
      background: '#000000',
      primary: '#F97316',
      secondary: '#BE123C',
      accent: '#FB923C',
      text: '#FFF7ED',
      textSecondary: '#D6B4A1',
      success: '#34D399',
      warning: '#FBBF24',
      danger: '#EF4444',
      cardBackground: '#0D090B',
      borderColor: 'rgba(249, 115, 22, 0.24)',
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
        secondary: ['#B45309', '#7C2D12'],
        accent: ['#F97316', '#BE123C'],
      },
    },
  },

  ocean: {
    id: 'ocean',
    name: 'Abismo Esmeralda',
    nameEn: 'Emerald Abyss',
    emoji: '🌊',
    description: 'Negro OLED con acentos turquesa y aguamarina.',
    descriptionEn: 'OLED black with crisp turquoise and teal accents.',
    unlockRequirement: {
      type: 'level',
      value: 4,
      label: 'Alcanza el Nivel 4',
      labelEn: 'Reach Level 4',
    },
    colors: {
      background: '#000000',
      primary: '#06B6D4',
      secondary: '#0F766E',
      accent: '#2DD4BF',
      text: '#ECFEFF',
      textSecondary: '#94A3B8',
      success: '#10B981',
      warning: '#FBBF24',
      danger: '#FB7185',
      cardBackground: '#070D10',
      borderColor: 'rgba(45, 212, 191, 0.22)',
      playerColors: [
        '#06B6D4',
        '#2DD4BF',
        '#38BDF8',
        '#34D399',
        '#A78BFA',
        '#FB7185',
      ],
      gradients: {
        primary: ['#0891B2', '#0F766E'],
        secondary: ['#0284C7', '#115E59'],
        accent: ['#14B8A6', '#0369A1'],
      },
    },
  },

  pastel: {
    id: 'pastel',
    name: 'Terciopelo Rosa',
    nameEn: 'Velvet Rose',
    emoji: '🌸',
    description: 'Negro absoluto con matices rosados y ciruela sutil.',
    descriptionEn: 'Pure black accented with soft velvet rose and plum.',
    unlockRequirement: {
      type: 'achievement',
      value: 'first_blood',
      label: 'Desbloquea el logro Primera Sangre',
      labelEn: 'Unlock the First Blood achievement',
    },
    colors: {
      background: '#000000',
      primary: '#F472B6',
      secondary: '#A855F7',
      accent: '#FB7185',
      text: '#FDF2F8',
      textSecondary: '#C4A5B9',
      success: '#34D399',
      warning: '#FCD34D',
      danger: '#FB7185',
      cardBackground: '#0D080E',
      borderColor: 'rgba(244, 114, 182, 0.24)',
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
