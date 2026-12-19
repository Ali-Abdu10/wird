export type SupportedLanguage = "en" | "ar";

export const defaultLanguage: SupportedLanguage = "en";

export const directionByLanguage: Record<SupportedLanguage, "ltr" | "rtl"> = {
  en: "ltr",
  ar: "rtl",
};

export const messages = {
  en: {
    appName: "WIRD",
    tagline: "Your daily wird, with friends who help you stay consistent.",
  },
  ar: {
    appName: "وِرد",
    tagline: "وردك اليومي، ورفقة تعينك على الثبات.",
  },
} as const;

export function isRTL(language: SupportedLanguage) {
  return directionByLanguage[language] === "rtl";
}
