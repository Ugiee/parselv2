import { useLang } from "../i18n";

export function LanguageToggle() {
  const { lang, setLang } = useLang();
  return (
    <div className="lang-toggle" role="group" aria-label="language">
      <button className={lang === "tr" ? "on" : ""} onClick={() => setLang("tr")}>
        TR
      </button>
      <button className={lang === "en" ? "on" : ""} onClick={() => setLang("en")}>
        EN
      </button>
    </div>
  );
}
