/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_MARKETPLACE_ID?: string;
  readonly VITE_PUSD_ID?: string;
  readonly VITE_SENTRY_DSN?: string;
  readonly VITE_FEEDBACK_ENDPOINT?: string;
  readonly VITE_GOOGLE_FORM_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
