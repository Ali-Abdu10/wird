import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { I18nManager, Platform, View } from "react-native";

import {
  defaultLanguage,
  directionByLanguage,
  messages,
  type SupportedLanguage,
} from "@/config/localization";

type LocalizationContextValue = {
  language: SupportedLanguage;
  direction: "ltr" | "rtl";
  isRTL: boolean;
  setLanguage: (language: SupportedLanguage) => void;
  t: (key: keyof (typeof messages)["en"]) => string;
};

const STORAGE_KEY = "wird.language";
const LocalizationContext = createContext<LocalizationContextValue | null>(null);

export function LocalizationProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<SupportedLanguage>(defaultLanguage);

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (active && (stored === "en" || stored === "ar")) {
          setLanguageState(stored);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const direction = directionByLanguage[language];
  const isRTL = direction === "rtl";

  useEffect(() => {
    if (Platform.OS !== "web") {
      I18nManager.allowRTL(true);
    }
    if (typeof document !== "undefined") {
      document.documentElement.dir = direction;
      document.documentElement.lang = language;
    }
  }, [direction, language]);

  const setLanguage = useCallback((nextLanguage: SupportedLanguage) => {
    setLanguageState(nextLanguage);
    void AsyncStorage.setItem(STORAGE_KEY, nextLanguage);
  }, []);

  const value = useMemo<LocalizationContextValue>(
    () => ({
      language,
      direction,
      isRTL,
      setLanguage,
      t: (key) => messages[language][key],
    }),
    [direction, isRTL, language, setLanguage],
  );

  return (
    <LocalizationContext.Provider value={value}>
      <View style={{ flex: 1, direction }}>{children}</View>
    </LocalizationContext.Provider>
  );
}

export function useLocalization() {
  const context = useContext(LocalizationContext);
  if (!context) throw new Error("useLocalization must be used within LocalizationProvider");
  return context;
}
