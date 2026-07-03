import {
  StellarWalletsKit,
  Networks as KitNetworks,
  KitEventType,
} from "@creit.tech/stellar-wallets-kit";
import { defaultModules } from "@creit.tech/stellar-wallets-kit/modules/utils";
import { FREIGHTER_ID } from "@creit.tech/stellar-wallets-kit/modules/freighter";

let started = false;

/** Idempotent kit setup. Safe to call from multiple places. */
export function initWallet(): void {
  if (started) return;
  StellarWalletsKit.init({
    network: KitNetworks.TESTNET,
    selectedWalletId: FREIGHTER_ID,
    modules: defaultModules(),
  });
  started = true;
}

/** Open the wallet picker and return the chosen public key. */
export async function connectWallet(): Promise<string> {
  initWallet();
  const { address } = await StellarWalletsKit.authModal();
  return address;
}

export async function disconnectWallet(): Promise<void> {
  try {
    await StellarWalletsKit.disconnect();
  } catch {
    // ignore — disconnecting an already-disconnected wallet is fine
  }
}

export async function signXdr(
  xdr: string,
  address: string,
  networkPassphrase: string,
): Promise<string> {
  const { signedTxXdr } = await StellarWalletsKit.signTransaction(xdr, {
    address,
    networkPassphrase,
  });
  return signedTxXdr;
}

/** The network the connected wallet is currently pointed at, if known. */
export async function getWalletNetwork(): Promise<string | null> {
  try {
    const { networkPassphrase } = await StellarWalletsKit.getNetwork();
    return networkPassphrase ?? null;
  } catch {
    return null;
  }
}

/**
 * Subscribe to wallet state changes (also fires once on launch with the
 * restored session). Returns an unsubscribe function.
 */
export function onWalletState(
  callback: (address: string | null) => void,
): () => void {
  initWallet();
  return StellarWalletsKit.on(KitEventType.STATE_UPDATED, (event) => {
    callback(event.payload.address ?? null);
  });
}
