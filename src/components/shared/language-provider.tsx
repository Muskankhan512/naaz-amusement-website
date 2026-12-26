"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname } from "next/navigation";

export type Lang = "en" | "hi";

export const LANG_STORAGE_KEY = "naaz-lang";

const NON_LOCALIZED_PREFIXES = [
  "/admin",
  "/counter",
  "/scan",
  "/terms",
  "/privacy",
  "/refund",
];

export function isNonLocalizedRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  return NON_LOCALIZED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

type LanguageContextValue = {
  lang: Lang;
  setLang: (next: Lang) => void;
  toggleLang: () => void;
  t: (en: string, hi: string) => string;
};

const LanguageContext = createContext<LanguageContextValue>({
  lang: "en",
  setLang: () => {},
  toggleLang: () => {},
  t: (en) => en,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [lang, setLangState] = useState<Lang>("en");
  const isNonLocalized = isNonLocalizedRoute(pathname);
  const effectiveLang: Lang = isNonLocalized ? "en" : lang;

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === "hi" || saved === "en") {
        setLangState(saved);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = effectiveLang;
    }
  }, [effectiveLang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors (private browsing / restricted storage)
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === "en" ? "hi" : "en");
  }, [lang, setLang]);

  const t = useCallback(
    (en: string, hi: string) => (effectiveLang === "hi" ? hi : en),
    [effectiveLang]
  );

  const value = useMemo(
    () => ({ lang: effectiveLang, setLang, toggleLang, t }),
    [effectiveLang, setLang, toggleLang, t]
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
