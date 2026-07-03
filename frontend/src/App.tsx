import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./App.css";
import { Analytics } from "@vercel/analytics/react";
import { ActivityFeed } from "./components/ActivityFeed";
import { AdminPanel } from "./components/AdminPanel";
import { FaucetButton } from "./components/FaucetButton";
import { FeedbackWidget } from "./components/FeedbackWidget";
import { JoinFormButton } from "./components/JoinFormButton";
import { LanguageToggle } from "./components/LanguageToggle";
import { OnboardingModal } from "./components/OnboardingModal";
import { Portfolio, type PortfolioItem } from "./components/Portfolio";
import { PropertyCard } from "./components/PropertyCard";
import { TxStatusView } from "./components/TxStatusView";
import { WalletBar } from "./components/WalletBar";
import { NETWORK_PASSPHRASE, PUSD_ID, explorerContract, isConfigured } from "./config";
import {
  addProperty,
  buyShares,
  claimIncome,
  depositIncome,
  faucet,
  fetchEvents,
  getAdmin,
  getHolding,
  getPending,
  getPusdBalance,
  listProperties,
  type ActivityEvent,
  type Property,
} from "./lib/contract";
import { track } from "./lib/analytics";
import { useTxAction } from "./lib/useTxAction";
import {
  connectWallet,
  disconnectWallet,
  getWalletNetwork,
  initWallet,
  onWalletState,
} from "./lib/wallet";
import { formatUsd } from "./lib/format";
import { useT } from "./i18n";
import { metaFor } from "./properties";

const configured = isConfigured();
const POLL_MS = 8000;
const ONB_KEY = "parsel_onboarded";

async function buildPosition(address: string, props: Property[]) {
  const items: PortfolioItem[] = await Promise.all(
    props.map(async (property) => {
      const [holding, pending] = await Promise.all([
        getHolding(property.id, address),
        getPending(property.id, address),
      ]);
      return { property, holding, pending };
    }),
  );
  const balance = await getPusdBalance(address);
  return { items, balance };
}

export default function App() {
  const t = useT();
  const [address, setAddress] = useState<string | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [pusdBalance, setPusdBalance] = useState<bigint>(0n);
  const [admin, setAdmin] = useState<string | null>(null);
  const [wrongNetwork, setWrongNetwork] = useState(false);
  const [loadingMarket, setLoadingMarket] = useState(true);
  const [query, setQuery] = useState("");
  const [showOnb, setShowOnb] = useState(false);

  const tx = useTxAction();
  const busy = tx.busy;
  const addressRef = useRef<string | null>(null);
  addressRef.current = address;

  // First-visit onboarding.
  useEffect(() => {
    try {
      if (!localStorage.getItem(ONB_KEY)) setShowOnb(true);
    } catch {
      /* ignore */
    }
  }, []);

  const closeOnb = useCallback(() => {
    setShowOnb(false);
    try {
      localStorage.setItem(ONB_KEY, "1");
    } catch {
      /* ignore */
    }
  }, []);

  // Wallet bootstrap + reconnect subscription.
  useEffect(() => {
    initWallet();
    const unsub = onWalletState((next) => setAddress(next ?? null));
    return unsub;
  }, []);

  // Admin address (once).
  useEffect(() => {
    if (!configured) return;
    getAdmin().then(setAdmin).catch(() => setAdmin(null));
  }, []);

  // Network guard.
  useEffect(() => {
    if (!address) {
      setWrongNetwork(false);
      return;
    }
    getWalletNetwork()
      .then((p) => setWrongNetwork(!!p && p !== NETWORK_PASSPHRASE))
      .catch(() => setWrongNetwork(false));
  }, [address]);

  // Market + position polling.
  useEffect(() => {
    if (!configured) {
      setLoadingMarket(false);
      return;
    }
    let alive = true;

    const tick = async () => {
      try {
        const props = await listProperties();
        if (!alive) return;
        setProperties(props);

        const evs = await fetchEvents().catch(() => []);
        if (!alive) return;
        setEvents(evs);

        const addr = addressRef.current;
        if (addr) {
          const { items, balance } = await buildPosition(addr, props);
          if (!alive) return;
          setPortfolio(items);
          setPusdBalance(balance);
        } else {
          setPortfolio([]);
          setPusdBalance(0n);
        }
      } catch {
        // transient RPC hiccup; next tick retries
      } finally {
        if (alive) setLoadingMarket(false);
      }
    };

    tick();
    const iv = setInterval(tick, POLL_MS);
    return () => {
      alive = false;
      clearInterval(iv);
    };
  }, [address]);

  const refresh = useCallback(async () => {
    if (!configured) return;
    const props = await listProperties().catch(() => properties);
    setProperties(props);
    setEvents(await fetchEvents().catch(() => events));
    const addr = addressRef.current;
    if (addr) {
      const { items, balance } = await buildPosition(addr, props);
      setPortfolio(items);
      setPusdBalance(balance);
    }
  }, [properties, events]);

  const doConnect = useCallback(async () => {
    try {
      const addr = await connectWallet();
      setAddress(addr);
      track("wallet_connected");
    } catch {
      /* user dismissed the modal */
    }
  }, []);

  const doDisconnect = useCallback(async () => {
    await disconnectWallet();
    setAddress(null);
  }, []);

  const doFaucet = useCallback(async () => {
    if (!address) return;
    const hash = await tx.run((s) => faucet(address, s));
    if (hash) {
      track("faucet_used");
      refresh();
    }
  }, [address, tx, refresh]);

  const doBuy = useCallback(
    async (propertyId: number, shares: bigint) => {
      if (!address) return;
      const hash = await tx.run((s) => buyShares(address, propertyId, shares, s));
      if (hash) {
        track("shares_purchased", { propertyId, shares: Number(shares) });
        refresh();
      }
    },
    [address, tx, refresh],
  );

  const doClaim = useCallback(
    async (propertyId: number) => {
      if (!address) return;
      const hash = await tx.run((s) => claimIncome(address, propertyId, s));
      if (hash) {
        track("income_claimed", { propertyId });
        refresh();
      }
    },
    [address, tx, refresh],
  );

  const doAddProperty = useCallback(
    async (name: string, pricePerShare: bigint, totalShares: bigint) => {
      if (!address) return;
      const hash = await tx.run((s) =>
        addProperty(address, name, pricePerShare, totalShares, s),
      );
      if (hash) refresh();
    },
    [address, tx, refresh],
  );

  const doDepositIncome = useCallback(
    async (propertyId: number, amount: bigint) => {
      if (!address) return;
      const hash = await tx.run((s) => depositIncome(address, propertyId, amount, s));
      if (hash) refresh();
    },
    [address, tx, refresh],
  );

  const connected = !!address;
  const isAdmin = connected && admin !== null && address === admin;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return properties;
    return properties.filter((p) => {
      const meta = metaFor(p.id);
      return (
        p.name.toLowerCase().includes(q) ||
        meta.city.toLowerCase().includes(q)
      );
    });
  }, [properties, query]);

  return (
    <div className="app">
      <div className="aurora" aria-hidden>
        <span className="a a1" />
        <span className="a a2" />
        <span className="a a3" />
      </div>

      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">◈</span>
          <div>
            <h1>Parsel</h1>
            <p>{t("brand.tagline")}</p>
          </div>
        </div>
        <div className="topbar-actions">
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setShowOnb(true)}
          >
            {t("nav.help")}
          </button>
          <JoinFormButton />
          {connected && (
            <span className="balance-chip" title={t("balance.title")}>
              {formatUsd(pusdBalance)}
            </span>
          )}
          <FaucetButton connected={connected} busy={busy} onFaucet={doFaucet} />
          <WalletBar
            address={address}
            busy={busy}
            onConnect={doConnect}
            onDisconnect={doDisconnect}
          />
          <LanguageToggle />
        </div>
      </header>

      {!configured && <div className="banner warn">{t("banner.notConfigured")}</div>}
      {wrongNetwork && <div className="banner warn">{t("banner.wrongNetwork")}</div>}

      <main className="content">
        <section className="market">
          <div className="section-head">
            <div>
              <h2>{t("market.title")}</h2>
              <p className="muted">{t("market.subtitle")}</p>
            </div>
            <input
              className="search"
              placeholder={t("market.search")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          {loadingMarket ? (
            <div className="grid">
              <div className="card skeleton-card" />
              <div className="card skeleton-card" />
              <div className="card skeleton-card" />
            </div>
          ) : properties.length === 0 ? (
            <div className="card empty">{t("market.empty")}</div>
          ) : filtered.length === 0 ? (
            <div className="card empty">{t("market.noResults")}</div>
          ) : (
            <div className="grid">
              {filtered.map((p) => (
                <PropertyCard
                  key={p.id}
                  property={p}
                  meta={metaFor(p.id)}
                  connected={connected}
                  busy={busy}
                  onBuy={(shares) => doBuy(p.id, shares)}
                />
              ))}
            </div>
          )}
        </section>

        <div className="side">
          {connected && (
            <Portfolio items={portfolio} busy={busy} onClaim={doClaim} />
          )}
          {isAdmin && (
            <AdminPanel
              properties={properties}
              busy={busy}
              onAddProperty={doAddProperty}
              onDepositIncome={doDepositIncome}
            />
          )}
          <ActivityFeed events={events} loading={loadingMarket} />
        </div>
      </main>

      <footer className="footer">
        <span>Parsel · Stellar Testnet</span>
        {PUSD_ID && (
          <a href={explorerContract(PUSD_ID)} target="_blank" rel="noreferrer">
            pUSD ↗
          </a>
        )}
      </footer>

      <TxStatusView state={tx.state} onDismiss={tx.reset} />
      <FeedbackWidget />
      <OnboardingModal open={showOnb} onClose={closeOnb} />
      <Analytics />
    </div>
  );
}
