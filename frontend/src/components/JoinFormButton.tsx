import { GOOGLE_FORM_URL } from "../config";
import { useT } from "../i18n";

export function JoinFormButton() {
  const t = useT();
  if (!GOOGLE_FORM_URL) return null;
  return (
    <a
      className="btn btn-ghost btn-sm"
      href={GOOGLE_FORM_URL}
      target="_blank"
      rel="noreferrer"
    >
      {t("join.label")}
    </a>
  );
}
