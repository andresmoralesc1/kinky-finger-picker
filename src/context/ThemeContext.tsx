import React, { createContext, useContext } from 'react';
import { Theme, ThemeName, getTheme, THEMES } from '../utils/themes';

interface ThemeContextValue {
  theme: Theme;
  themeName: ThemeName;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: THEMES.default,
  themeName: 'default',
});

export function ThemeProvider({
  themeName,
  children,
}: {
  themeName: ThemeName;
  children: React.ReactNode;
}) {
  const theme = getTheme(themeName);
  return (
    <ThemeContext.Provider value={{ theme, themeName }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
