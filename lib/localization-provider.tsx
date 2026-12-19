import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { I18nManager, Platform } from "react-native";

import { directionByLanguage, messages, type SupportedLanguage } from "@/config/localization";

type LocalizationContextValue = {
  language: SupportedLanguage;
  isRTL: boolean;
  setLanguage: (language: SupportedLanguage) => void;
  t: (key: keyof (typeof messages)["en"]) => string;
};

const STORAGE_KEY = "wird.language";
const LocalizationContext = createContext<LocalizationContextValue | null>(null);

export function LocalizationProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<SupportedLanguage>("en");

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((stored) => {
      if (stored === "en" || stored === "ar") setLanguageState(stored);
    });
  }, []);

  const setLanguage = useCallback((nextLanguage: SupportedLanguage) => {
    setLanguageState(nextLanguage);
    void AsyncStorage.setItem(STORAGE_KEY, nextLanguage);
    if (Platform.OS !== "web") I18nManager.allowRTL(true);
  }, []);

  const value = useMemo<LocalizationContextValue>(() => {
    const direction = directionByLanguage[language];
    return {
      language,
      isRTL: direction === "rtl",
      setLanguage,
      t: (key) => messages[language][key],
    };
  }, [language, setLanguage]);

  return <LocalizationContext.Provider value={value}>{children}</LocalizationContext.Provider>;
}

export function useLocalization() {
  const context = useContext(LocalizationContext);
  if (!context) throw new Error("useLocalization must be used within LocalizationProvider");
  return context;
}
