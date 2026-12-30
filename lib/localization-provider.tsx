import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { I18nManager, Platform } from "react-native";

import {
  directionByLanguage,
  translate,
  type MessageKey,
  type SupportedLanguage,
} from "@/config/localization";

type LocalizationContextValue = {
  language: SupportedLanguage;
  isRTL: boolean;
  needsRestart: boolean;
  setLanguage: (language: SupportedLanguage) => void;
  t: (key: MessageKey, params?: Record<string, string | number>) => string;
};

const STORAGE_KEY = "wird.language";
const LocalizationContext = createContext<LocalizationContextValue | null>(null);

export function LocalizationProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<SupportedLanguage>("en");
  const [needsRestart, setNeedsRestart] = useState(false);

  useEffect(() => {
    void AsyncStorage.getItem(STORAGE_KEY).then((stored) => {
      if (stored === "en" || stored === "ar") {
        setLanguageState(stored);
        if (Platform.OS !== "web") {
          I18nManager.allowRTL(true);
          const wantRTL = directionByLanguage[stored] === "rtl";
          if (I18nManager.isRTL !== wantRTL) {
            I18nManager.forceRTL(wantRTL);
            setNeedsRestart(true);
          }
        }
      }
    });
  }, []);

  const setLanguage = useCallback((nextLanguage: SupportedLanguage) => {
    setLanguageState(nextLanguage);
    void AsyncStorage.setItem(STORAGE_KEY, nextLanguage);
    if (Platform.OS !== "web") {
      I18nManager.allowRTL(true);
      const wantRTL = directionByLanguage[nextLanguage] === "rtl";
      if (I18nManager.isRTL !== wantRTL) {
        I18nManager.forceRTL(wantRTL);
        setNeedsRestart(true);
      } else {
        setNeedsRestart(false);
      }
    }
  }, []);

  const value = useMemo<LocalizationContextValue>(() => {
    const direction = directionByLanguage[language];
    return {
      language,
      isRTL: direction === "rtl",
      needsRestart,
      setLanguage,
      t: (key, params) => translate(language, key, params),
    };
  }, [language, needsRestart, setLanguage]);

  return <LocalizationContext.Provider value={value}>{children}</LocalizationContext.Provider>;
}

export function useLocalization() {
  const context = useContext(LocalizationContext);
  if (!context) throw new Error("useLocalization must be used within LocalizationProvider");
  return context;
}
