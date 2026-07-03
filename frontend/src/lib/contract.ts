import {
  Account,
  BASE_FEE,
  Keypair,
  Operation,
  TransactionBuilder,
  nativeToScVal,
  scValToNative,
  xdr,
} from "@stellar/stellar-sdk";
import { Api, Server } from "@stellar/stellar-sdk/rpc";
import { MARKETPLACE_ID, NETWORK_PASSPHRASE, PUSD_ID, RPC_URL } from "../config";
import { signXdr } from "./wallet";

const server = new Server(RPC_URL);

export type Property = {
  id: number;
  name: string;
  pricePerShare: bigint;
  totalShares: bigint;
  sharesSold: bigint;
  incomeDeposited: bigint;
};

export type Holding = {
  shares: bigint;
  claimable: bigint;
};

export type ActivityEvent = {
  id: string;
  kind: string;
  who: string;
  propertyId: number;
  amount: bigint;
  ledger: number;
  txHash: string;
};

export type TxPhase =
  | "idle"
  | "simulating"
  | "signing"
  | "submitting"
  | "confirming"
  | "success"
  | "error";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const addressArg = (v: string) => nativeToScVal(v, { type: "address" });
const u32Arg = (v: number) => nativeToScVal(v, { type: "u32" });
const i128Arg = (v: bigint) => nativeToScVal(v, { type: "i128" });
const stringArg = (v: string) => nativeToScVal(v, { type: "string" });

// ---------------------------------------------------------------------------
// reads (simulation only)
// ---------------------------------------------------------------------------

async function simulateRead(
  contractId: string,
  fn: string,
  args: xdr.ScVal[],
): Promise<unknown> {
  const source = new Account(Keypair.random().publicKey(), "0");
  const tx = new TransactionBuilder(source, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(
      Operation.invokeContractFunction({ contract: contractId, function: fn, args }),
    )
    .setTimeout(30)
    .build();

  const sim = await server.simulateTransaction(tx);
  if (Api.isSimulationError(sim)) {
    throw new Error(sim.error);
  }
  const retval = sim.result?.retval;
  return retval ? scValToNative(retval) : null;
}

function toProperty(raw: Record<string, unknown>): Property {
  return {
    id: Number(raw.id),
    name: String(raw.name),
    pricePerShare: BigInt(raw.price_per_share as bigint),
    totalShares: BigInt(raw.total_shares as bigint),
    sharesSold: BigInt(raw.shares_sold as bigint),
    incomeDeposited: BigInt(raw.income_deposited as bigint),
  };
}

export async function getPropertyCount(): Promise<number> {
  const raw = await simulateRead(MARKETPLACE_ID, "property_count", []);
  return Number(raw ?? 0);
}

export async function getProperty(id: number): Promise<Property> {
  const raw = (await simulateRead(MARKETPLACE_ID, "get_property", [
    u32Arg(id),
  ])) as Record<string, unknown>;
  return toProperty(raw);
}

export async function listProperties(): Promise<Property[]> {
  const count = await getPropertyCount();
  if (count === 0) return [];
  const ids = Array.from({ length: count }, (_, i) => i);
  return Promise.all(ids.map((id) => getProperty(id)));
}

export async function getHolding(id: number, address: string): Promise<Holding> {
  const raw = (await simulateRead(MARKETPLACE_ID, "get_holding", [
    u32Arg(id),
    addressArg(address),
  ])) as Record<string, unknown>;
  return {
    shares: BigInt(raw.shares as bigint),
    claimable: BigInt(raw.claimable as bigint),
  };
}

export async function getPending(id: number, address: string): Promise<bigint> {
  const raw = await simulateRead(MARKETPLACE_ID, "pending_income", [
    u32Arg(id),
    addressArg(address),
  ]);
  return BigInt((raw as bigint) ?? 0n);
}

export async function getPusdBalance(address: string): Promise<bigint> {
  const raw = await simulateRead(PUSD_ID, "balance", [addressArg(address)]);
  return BigInt((raw as bigint) ?? 0n);
}

export async function getAdmin(): Promise<string | null> {
  try {
    const raw = (await simulateRead(MARKETPLACE_ID, "get_config", [])) as Record<
      string,
      unknown
    >;
    return String(raw.admin);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// writes
// ---------------------------------------------------------------------------

type InvokeOpts = {
  contractId: string;
  fn: string;
  args: xdr.ScVal[];
  publicKey: string;
  onStatus?: (phase: TxPhase) => void;
};

async function invoke({
  contractId,
  fn,
  args,
  publicKey,
  onStatus,
}: InvokeOpts): Promise<string> {
  onStatus?.("simulating");
  const account = await server.getAccount(publicKey);
  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(
      Operation.invokeContractFunction({ contract: contractId, function: fn, args }),
    )
    .setTimeout(60)
    .build();

  const prepared = await server.prepareTransaction(tx);

  onStatus?.("signing");
  const signedXdr = await signXdr(prepared.toXDR(), publicKey, NETWORK_PASSPHRASE);

  onStatus?.("submitting");
  const signedTx = TransactionBuilder.fromXDR(signedXdr, NETWORK_PASSPHRASE);
  const sent = await server.sendTransaction(signedTx);
  if (sent.status === "ERROR") {
    throw new Error(
      sent.errorResult ? sent.errorResult.toString() : "İşlem gönderilemedi.",
    );
  }

  onStatus?.("confirming");
  await waitForTx(sent.hash);
  onStatus?.("success");
  return sent.hash;
}

async function waitForTx(hash: string): Promise<void> {
  for (let i = 0; i < 30; i++) {
    await sleep(1500);
    const res = await server.getTransaction(hash);
    if (res.status === Api.GetTransactionStatus.SUCCESS) return;
    if (res.status === Api.GetTransactionStatus.FAILED) {
      throw new Error("İşlem zincirde başarısız oldu.");
    }
  }
  throw new Error("İşlem zaman aşımına uğradı.");
}

export function faucet(
  publicKey: string,
  onStatus?: (p: TxPhase) => void,
): Promise<string> {
  return invoke({
    contractId: PUSD_ID,
    fn: "faucet",
    args: [addressArg(publicKey)],
    publicKey,
    onStatus,
  });
}

export function buyShares(
  publicKey: string,
  propertyId: number,
  shares: bigint,
  onStatus?: (p: TxPhase) => void,
): Promise<string> {
  return invoke({
    contractId: MARKETPLACE_ID,
    fn: "buy_shares",
    args: [addressArg(publicKey), u32Arg(propertyId), i128Arg(shares)],
    publicKey,
    onStatus,
  });
}

export function claimIncome(
  publicKey: string,
  propertyId: number,
  onStatus?: (p: TxPhase) => void,
): Promise<string> {
  return invoke({
    contractId: MARKETPLACE_ID,
    fn: "claim_income",
    args: [addressArg(publicKey), u32Arg(propertyId)],
    publicKey,
    onStatus,
  });
}

export function depositIncome(
  publicKey: string,
  propertyId: number,
  amount: bigint,
  onStatus?: (p: TxPhase) => void,
): Promise<string> {
  return invoke({
    contractId: MARKETPLACE_ID,
    fn: "deposit_income",
    args: [addressArg(publicKey), u32Arg(propertyId), i128Arg(amount)],
    publicKey,
    onStatus,
  });
}

export function addProperty(
  publicKey: string,
  name: string,
  pricePerShare: bigint,
  totalShares: bigint,
  onStatus?: (p: TxPhase) => void,
): Promise<string> {
  return invoke({
    contractId: MARKETPLACE_ID,
    fn: "add_property",
    args: [stringArg(name), i128Arg(pricePerShare), i128Arg(totalShares)],
    publicKey,
    onStatus,
  });
}

// ---------------------------------------------------------------------------
// events
// ---------------------------------------------------------------------------

function decodeEvent(ev: {
  id: string;
  topic?: xdr.ScVal[];
  value?: xdr.ScVal;
  ledger: number;
  txHash: string;
}): ActivityEvent | null {
  try {
    const topics = ev.topic ?? [];
    if (topics.length === 0) return null;
    const kind = String(scValToNative(topics[0]));

    if (kind === "list") {
      const propertyId = Number(scValToNative(topics[1]));
      const total = ev.value ? scValToNative(ev.value) : 0;
      return {
        id: ev.id,
        kind,
        who: "",
        propertyId,
        amount: BigInt(total as bigint),
        ledger: ev.ledger,
        txHash: ev.txHash,
      };
    }

    const who = topics.length > 1 ? String(scValToNative(topics[1])) : "";
    const value = ev.value ? scValToNative(ev.value) : [0, 0];
    let propertyId = 0;
    let amount = 0n;
    if (Array.isArray(value)) {
      propertyId = Number(value[0]);
      amount = BigInt(value[1] as bigint);
    }
    return { id: ev.id, kind, who, propertyId, amount, ledger: ev.ledger, txHash: ev.txHash };
  } catch {
    return null;
  }
}

export async function fetchEvents(limit = 15): Promise<ActivityEvent[]> {
  const latest = (await server.getLatestLedger()).sequence;
  const startLedger = Math.max(latest - 17_280, 1);
  const resp = await server.getEvents({
    startLedger,
    filters: [{ type: "contract", contractIds: [MARKETPLACE_ID] }],
    limit,
  });

  const decoded: ActivityEvent[] = [];
  for (const ev of resp.events ?? []) {
    const item = decodeEvent(ev as never);
    if (item) decoded.push(item);
  }
  return decoded.reverse();
}
