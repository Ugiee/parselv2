import "./polyfills";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import * as Sentry from "@sentry/react";
import "./index.css";
import App from "./App";
import { LangProvider } from "./LangProvider";
import { SENTRY_DSN } from "./config";

// Error monitoring is opt-in: set VITE_SENTRY_DSN to enable it in production.
if (SENTRY_DSN) {
  Sentry.init({
    dsn: SENTRY_DSN,
    tracesSampleRate: 0.2,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 1.0,
  });
}

const fallback = (
  <div className="app">
    <div className="banner warn" style={{ margin: "40px auto", maxWidth: 480 }}>
      Something went wrong. Please refresh the page.
    </div>
  </div>
);

const tree = SENTRY_DSN ? (
  <Sentry.ErrorBoundary fallback={fallback}>
    <App />
  </Sentry.ErrorBoundary>
) : (
  <App />
);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LangProvider>{tree}</LangProvider>
  </StrictMode>,
);
