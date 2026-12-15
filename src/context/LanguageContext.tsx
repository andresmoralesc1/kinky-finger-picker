import React, { createContext, useContext, useMemo } from 'react';
import { Language } from '../types';

interface LanguageContextValue {
  lang: Language;
  isEn: boolean;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  tr: (es: string, en: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'es',
  isEn: false,
  setLang: () => {},
  toggleLang: () => {},
  tr: (es) => es,
});

interface LanguageProviderProps {
  language?: Language;
  onChangeLanguage?: (lang: Language) => void;
  children: React.ReactNode;
}

export function LanguageProvider({
  language = 'es',
  onChangeLanguage,
  children,
}: LanguageProviderProps) {
  const value = useMemo<LanguageContextValue>(() => {
    const lang: Language = language === 'en' ? 'en' : 'es';
    const isEn = lang === 'en';
    return {
      lang,
      isEn,
      setLang: (next: Language) => onChangeLanguage?.(next),
      toggleLang: () => onChangeLanguage?.(isEn ? 'es' : 'en'),
      tr: (es: string, en: string) => (isEn ? en : es),
    };
  }, [language, onChangeLanguage]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
