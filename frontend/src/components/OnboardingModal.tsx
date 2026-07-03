import { GOOGLE_FORM_URL } from "../config";
import { useT } from "../i18n";

export function OnboardingModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const t = useT();
  if (!open) return null;

  const steps = [
    { n: 1, title: t("onb.step1Title"), body: t("onb.step1Body") },
    { n: 2, title: t("onb.step2Title"), body: t("onb.step2Body") },
    { n: 3, title: t("onb.step3Title"), body: t("onb.step3Body") },
  ];

  return (
    <div className="onb-overlay" onClick={onClose}>
      <div className="onb-modal" onClick={(e) => e.stopPropagation()}>
        <button className="feedback-close" onClick={onClose} aria-label={t("common.close")}>
          ×
        </button>
        <h2>{t("onb.title")}</h2>
        <p className="muted">{t("onb.subtitle")}</p>

        <ol className="onb-steps">
          {steps.map((s) => (
            <li key={s.n}>
              <span className="onb-num">{s.n}</span>
              <div>
                <strong>{s.title}</strong>
                <p>{s.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="onb-actions">
          <button className="btn btn-primary" onClick={onClose}>
            {t("onb.cta")}
          </button>
          {GOOGLE_FORM_URL && (
            <a
              className="btn btn-ghost"
              href={GOOGLE_FORM_URL}
              target="_blank"
              rel="noreferrer"
              onClick={onClose}
            >
              {t("join.onb")}
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
