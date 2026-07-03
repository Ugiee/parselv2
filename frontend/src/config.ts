// Network + contract configuration. IDs come from the environment so one build
// can target any deployment (see .env.example).

export const NETWORK_PASSPHRASE = "Test SDF Network ; September 2015";
export const RPC_URL = "https://soroban-testnet.stellar.org";
export const EXPLORER = "https://stellar.expert/explorer/testnet";

// pUSD is configured with 7 decimals in the token's initialize call.
export const DECIMALS = 7;

export const MARKETPLACE_ID = import.meta.env.VITE_MARKETPLACE_ID ?? "";
export const PUSD_ID = import.meta.env.VITE_PUSD_ID ?? "";

// Optional integrations — the app runs fine without them.
export const SENTRY_DSN = import.meta.env.VITE_SENTRY_DSN ?? "";
export const FEEDBACK_ENDPOINT = import.meta.env.VITE_FEEDBACK_ENDPOINT ?? "";

// Optional: Google Form URL for user registration + feedback collection.
export const GOOGLE_FORM_URL = import.meta.env.VITE_GOOGLE_FORM_URL ?? "";

export const isConfigured = (): boolean =>
  MARKETPLACE_ID.length > 0 && PUSD_ID.length > 0;

export const explorerTx = (hash: string): string => `${EXPLORER}/tx/${hash}`;
export const explorerContract = (id: string): string =>
  `${EXPLORER}/contract/${id}`;
