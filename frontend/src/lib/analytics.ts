import { track as vercelTrack } from "@vercel/analytics";

/**
 * Thin analytics wrapper. Events double as lightweight product telemetry and
 * as evidence of real wallet interactions (wallet_connected, shares_purchased,
 * income_claimed, faucet_used). No-ops safely if analytics isn't available.
 */
export function track(
  event: string,
  props?: Record<string, string | number | boolean>,
): void {
  try {
    vercelTrack(event, props);
  } catch {
    // analytics is best-effort; never let it break a user action
  }
}
