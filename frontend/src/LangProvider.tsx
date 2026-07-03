import { useEffect, useState, type ReactNode } from "react";
import { LangContext, readSaved, type Lang } from "./i18n";

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readSaved);

  const setLang = (l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem("parsel_lang", l);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return (
    <LangContext.Provider value={{ lang, setLang }}>
      {children}
    </LangContext.Provider>
  );
}
