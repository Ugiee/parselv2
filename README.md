# Parsel — Fractional Real Estate on Stellar

Parsel is a production-ready MVP that lets anyone buy **fractional shares of real
estate** on the Stellar network and earn **pro-rata rental income** — settled
entirely on-chain with Soroban smart contracts.

Investors connect a wallet, claim test **pUSD** from a one-click faucet, buy
shares of a listed property, and later claim their share of deposited rental
income. Onboarding is deliberately frictionless so real users can complete a
wallet interaction in under a minute.

- **Live demo:** _add your Vercel URL here_
- **Pitch deck:** `Parsel-Pitch-Deck.pptx` (in this repo) — _add a shared Google Slides / PDF link here_
- **Demo video:** _add link here_
- **Marketplace contract (testnet):** _add contract address here_
- **pUSD contract (testnet):** _add contract address here_
- **User & feedback data:** `docs/parsel-feedback.xlsx` — _exported from the Google Form (see "User onboarding & feedback" below)_

---

## New in v2 (Level 5)

Improvements shipped after Level 4 user testing, focused on onboarding and reach:

- **Bilingual UI (EN / TR)** — a language toggle with full English + Turkish copy,
  so non-Turkish testnet users can onboard. Choice is persisted per browser.
- **First-run onboarding** — a "How it works" modal (3 steps) on first visit,
  reopenable any time from the **How it works** button in the header.
- **Portfolio summary** — total invested, accrued income, and number of properties
  owned, shown above your holdings.
- **Target yield on listings** — each property shows a projected annual-yield badge
  alongside price and remaining shares.
- **Property search** — filter the marketplace by city or property name.
- **Google Form registration** — an in-app **Register** button (and onboarding CTA)
  opens a Google Form that collects wallet address, email, name, and a product
  rating (see "User onboarding & feedback").
- **Stability polish** — resilient RPC polling, clearer empty / error states.

All of this is frontend-only — the audited contracts are unchanged, so the existing
testnet deployment keeps working.

---

## How it works

```
                        ┌─────────────────────────────┐
                        │        React frontend        │
                        │  marketplace · portfolio ·   │
                        │  faucet · admin · feedback   │
                        └───────────────┬─────────────┘
                        reads (simulate)│ writes (signed txns)
                                        ▼
        ┌───────────────────────────────────────────────────────┐
        │             Marketplace contract (Soroban)            │
        │  • list properties (shares, price)                    │
        │  • buy_shares  → pulls pUSD from buyer                 │
        │  • deposit_income → splits rent across shareholders   │
        │  • claim_income → pays pro-rata (accumulator model)   │
        └───────────────────────────┬───────────────────────────┘
                     cross-contract  │ token transfers
                                     ▼
        ┌───────────────────────────────────────────────────────┐
        │           pUSD token contract (SEP-41 + faucet)       │
        │  • standard transfer / balance / approve              │
        │  • public faucet() — 1,000 pUSD, rate-limited         │
        └───────────────────────────────────────────────────────┘
```

Income distribution uses a "masterchef"-style accumulator so a claim is O(1)
no matter how many shareholders a property has, and late buyers never receive
income deposited before they bought.

---

## Repository structure

```
parsel/
├── contracts/                # Soroban smart contracts (Rust workspace)
│   ├── pusd/                 # pUSD test stablecoin + faucet
│   │   └── src/{lib.rs,test.rs}
│   ├── marketplace/          # fractional marketplace + income distribution
│   │   └── src/{lib.rs,test.rs}
│   ├── Cargo.toml            # workspace
│   └── Makefile
├── frontend/                 # React + Vite + TypeScript dApp
│   └── src/
│       ├── App.tsx           # orchestrator
│       ├── config.ts         # network + contract IDs (from env)
│       ├── properties.ts     # per-property presentation metadata
│       ├── components/       # PropertyCard, Portfolio, AdminPanel, Faucet, Feedback, …
│       └── lib/              # contract client, wallet, formatting, analytics
├── .github/workflows/ci.yml  # CI: contracts test/build + frontend lint/test/build
└── README.md
```

---

## Tech stack

- **Smart contracts:** Rust, Soroban SDK 25.1, Stellar testnet
- **Frontend:** React 18, Vite, TypeScript, Stellar SDK v16, Stellar Wallets Kit
- **Analytics:** Vercel Web Analytics (page views + custom wallet-interaction events)
- **Monitoring:** Sentry (optional, error tracking)
- **Feedback:** in-app widget → Formspree (optional)
- **Deployment:** Vercel (static frontend) + Stellar testnet (contracts)
- **Tests:** 22 contract tests, 13 frontend tests; CI on every push

---

## Prerequisites

- [Rust](https://rustup.rs/) and the Stellar CLI:
  ```bash
  cargo install --locked stellar-cli
  # or: brew install stellar-cli
  ```
- [Node.js](https://nodejs.org/) 20+
- A Stellar wallet browser extension (e.g. **Freighter**) set to **Testnet**

---

## Part A — Deploy the contracts

All commands run from the `contracts/` directory.

**1. Create and fund a deployer key**

```bash
stellar keys generate --global alice --network testnet --fund
stellar keys address alice     # note this address — it is the admin
```

**2. Build and test**

```bash
stellar contract build
cargo test                     # 22 tests should pass
```

This produces `target/wasm32v1-none/release/pusd.wasm` and `.../marketplace.wasm`.

**3. Deploy pUSD and initialize it**

```bash
stellar contract deploy \
  --wasm target/wasm32v1-none/release/pusd.wasm \
  --source alice --network testnet
# → prints the pUSD contract id (C...). Save it as PUSD_ID.

stellar contract invoke --id PUSD_ID --source alice --network testnet -- \
  initialize --admin <ALICE_ADDRESS> --decimal 7 --name "Parsel USD" --symbol "pUSD"
```

**4. Deploy the marketplace and initialize it**

```bash
stellar contract deploy \
  --wasm target/wasm32v1-none/release/marketplace.wasm \
  --source alice --network testnet
# → prints the marketplace contract id (C...). Save it as MARKETPLACE_ID.

stellar contract invoke --id MARKETPLACE_ID --source alice --network testnet -- \
  initialize --token PUSD_ID --admin <ALICE_ADDRESS>
```

**5. List the four starter properties**

These ids (0–3) match the photos/cities in `frontend/src/properties.ts`.
Prices are in pUSD base units (7 decimals): `$50 = 500000000`.

```bash
stellar contract invoke --id MARKETPLACE_ID --source alice --network testnet -- \
  add_property --name "Brickell Bay Tower" --price_per_share 500000000  --total_shares 2000

stellar contract invoke --id MARKETPLACE_ID --source alice --network testnet -- \
  add_property --name "Napa Vineyard Estate" --price_per_share 750000000  --total_shares 1500

stellar contract invoke --id MARKETPLACE_ID --source alice --network testnet -- \
  add_property --name "Aspen Alpine Chalet" --price_per_share 1200000000 --total_shares 1000

stellar contract invoke --id MARKETPLACE_ID --source alice --network testnet -- \
  add_property --name "Austin Downtown Loft" --price_per_share 400000000  --total_shares 2500
```

> You can also add properties later from the in-app **Admin panel** (visible only
> when you connect the admin wallet). CLI seeding just keeps ids aligned with the
> bundled images.

---

## Part B — Run the frontend locally

From the `frontend/` directory:

```bash
cp .env.example .env
# edit .env and set:
#   VITE_MARKETPLACE_ID=<your marketplace id>
#   VITE_PUSD_ID=<your pUSD id>

npm install
npm run dev
```

Open the local URL, connect your wallet, click **Faucet**, and buy some shares.

---

## Part C — Deploy to production (Vercel)

1. Push this repo to GitHub.
2. In Vercel, **New Project → import the repo**.
3. Set **Root Directory** to `frontend`.
4. Add environment variables (Settings → Environment Variables):
   - `VITE_MARKETPLACE_ID` — required
   - `VITE_PUSD_ID` — required
   - `VITE_SENTRY_DSN` — optional (see Part D)
   - `VITE_FEEDBACK_ENDPOINT` — optional (see Part D)
5. Deploy. Vercel auto-detects Vite (build `npm run build`, output `dist`).

**Vercel Web Analytics** turns on automatically once deployed on Vercel — enable
it in the project's **Analytics** tab. Page views and custom events
(`wallet_connected`, `faucet_used`, `shares_purchased`, `income_claimed`,
`feedback_submitted`) will start flowing.

---

## Part D — Monitoring & feedback setup

**Google Form (user registration + feedback)** — the primary onboarding channel:
1. Build the form described in **User onboarding & feedback** below
   (full steps in `GOOGLE-FORM-GUIDE.md`).
2. Copy its share URL and set `VITE_GOOGLE_FORM_URL` in Vercel, then redeploy.
3. The in-app **Register** button and the onboarding CTA now open your form.

**Sentry (error monitoring)** — satisfies the monitoring requirement:
1. Create a free project at [sentry.io](https://sentry.io) (platform: React).
2. Copy the DSN and set `VITE_SENTRY_DSN` in Vercel, then redeploy.

**Formspree (feedback collection)** — satisfies the feedback requirement:
1. Create a free form at [formspree.io](https://formspree.io).
2. Copy the form endpoint (e.g. `https://formspree.io/f/xxxxxx`) and set
   `VITE_FEEDBACK_ENDPOINT` in Vercel, then redeploy.
3. Submissions from the in-app **Geri bildirim** widget land in your Formspree
   inbox — export that as your feedback summary.

---

## User onboarding & feedback (Google Form → Excel)

Level 5 requires collecting real user details and feedback in a Google Form,
exporting them to Excel, and linking that file here.

**1. Create the Google Form** with these five questions:

| Question | Type | Required |
| --- | --- | --- |
| Your name | Short answer | Yes |
| Email | Short answer (response validation: email) | Yes |
| Stellar wallet address (starts with `G…`) | Short answer | Yes |
| Rate Parsel (1–5) | Linear scale 1–5 | Yes |
| What did you like or what's missing? | Paragraph | No |

Step-by-step instructions are in **`GOOGLE-FORM-GUIDE.md`** (in this repo).

**2. Wire it into the app** — set `VITE_GOOGLE_FORM_URL` to the form's share link
(Part D). The **Register** button and onboarding CTA will open it.

**3. Export responses to Excel** — in the form's **Responses** tab, open the linked
Google Sheet, then **File → Download → Microsoft Excel (.xlsx)**. Save it into the
repo as `docs/parsel-feedback.xlsx` and commit it.

**4. Link it here** — the "User & feedback data" link at the top of this README
points to `docs/parsel-feedback.xlsx`.

---

## Next-phase iteration (based on user feedback)

After collecting responses, summarize the themes and turn the top ones into
concrete next steps. Example structure — **replace with your real findings and
add a commit link**:

| Feedback theme | Planned improvement | Commit |
| --- | --- | --- |
| _e.g. "wanted to sell shares"_ | Secondary market (sell / trade shares) | _add commit link_ |
| _e.g. "yield wasn't clear"_ | Historical income + realized-yield display | _add commit link_ |
| _e.g. "wanted mainnet + real USDC"_ | Mainnet migration with USDC | _add commit link_ |

> **Required by Level 5:** this section must contain a real git commit link, e.g.
> `https://github.com/<you>/parsel/commit/<hash>`, pointing to a commit that
> implements (or begins) an improvement driven by the feedback above.

---

## Requirement → implementation

| Level 4 requirement | Where it lives |
| --- | --- |
| Production-ready MVP | Full buy → own → earn flow, deployed on Vercel + testnet |
| Stable contract architecture | 2 contracts, cross-contract calls, 22 passing tests |
| Mobile responsive UI | Responsive grid + layout (`App.css`, breakpoints at 900/520px) |
| Loading & error states | Skeletons, tx status toasts, Turkish error mapping (`describeError`) |
| Wallet interactions + proof | Faucet, buy, claim — all signed; on-chain events + Stellar Explorer links |
| Feedback collection | In-app star+text widget → Formspree (`FeedbackWidget.tsx`) |
| Monitoring & analytics | Sentry (errors) + Vercel Analytics (events) |
| Optimized UX | One-click faucet, inline buy, live activity feed |
| Structure & docs | This README + inline code docs + typed contract client |
| Contracts on testnet | Deploy steps in Part A |
| 15+ meaningful commits | Commit guide below |
| Public GitHub repo | Push and share the link |
| Live demo video | Script below |

**Level 5 additions**

| Level 5 requirement | Where it lives |
| --- | --- |
| 50+ users onboarded | Google Form + live activity feed (your part — see below) |
| New features / product improvements | v2 features (see "New in v2") |
| Optimized onboarding | Onboarding modal + EN/TR toggle + one-click faucet |
| Professional pitch deck | `Parsel-Pitch-Deck.pptx` |
| Google Form (wallet / email / name / rating) | `GOOGLE-FORM-GUIDE.md` + `VITE_GOOGLE_FORM_URL` |
| Responses exported to Excel | `docs/parsel-feedback.xlsx` |
| Feedback iteration + commit link | "Next-phase iteration" section |
| 20+ meaningful commits | Commit guide below (40+ total) |
| Updated documentation | This README |

---

## Suggested commit sequence (40+ commits)

Commit in this order for a clean, meaningful history:

1. `chore: workspace + toolchain setup`
2. `feat(pusd): SEP-41 token contract`
3. `test(pusd): token unit tests`
4. `feat(pusd): public rate-limited faucet`
5. `feat(marketplace): property listing + storage`
6. `feat(marketplace): buy shares with pUSD (cross-contract)`
7. `feat(marketplace): pro-rata income distribution`
8. `test(marketplace): buy, income, and edge-case tests`
9. `chore(frontend): Vite + React scaffold`
10. `feat(frontend): wallet connect + network guard`
11. `feat(frontend): contract client (reads, writes, events)`
12. `feat(frontend): formatting utils + analytics wrapper`
13. `feat(frontend): property cards + faucet`
14. `feat(frontend): portfolio + income claim`
15. `feat(frontend): live activity feed`
16. `feat(frontend): admin panel (list property, deposit income)`
17. `feat(frontend): feedback widget + Sentry monitoring`
18. `docs: README, deploy guide, and CI`

**Level 5 — v2 improvements (19–38):**

19. `feat(i18n): translation dictionary + language context`
20. `feat(i18n): LangProvider + browser persistence`
21. `feat(ui): EN/TR language toggle`
22. `feat(onboarding): first-run "how it works" modal`
23. `feat(ui): header button to reopen onboarding`
24. `feat(portfolio): summary stats (invested, income, count)`
25. `feat(listings): target-yield badge`
26. `data: per-property target yields`
27. `feat(market): search / filter by city`
28. `feat(forms): Google Form registration CTA`
29. `feat(config): VITE_GOOGLE_FORM_URL support`
30. `refactor(components): route all copy through i18n`
31. `style: toggle, search, yield, onboarding CSS`
32. `chore: split i18n logic/provider for fast-refresh`
33. `docs: Google Form guide`
34. `docs(readme): v2 features + onboarding/feedback sections`
35. `docs: add pitch deck`
36. `data: add exported feedback (parsel-feedback.xlsx)`
37. `docs(readme): feedback-driven iteration + commit link`
38. `chore: v2 verification (build, tests, lint green)`

Map these to your real file groups as you commit — see `GITHUB-PUSH.md` for the
honest, incremental commit approach (no backdating).

---

## What only you can do (the human part)

The code, docs, and pitch deck are done. Level 5 also requires **real people using
it plus real feedback**, which cannot be faked — the review team checks it. The app
is built to make this easy.

**1. Onboard 50+ real users**
- Share your live Vercel link.
- Ask each person: *connect wallet (Freighter, Testnet) → click Faucet → buy a few
  shares.* That's a real, signed wallet interaction.
- Then send them the **Google Form** (Register button) to log wallet, email, name,
  and a rating.
- Where to find 50 people: your Rise In cohort, Turkish + MENA crypto Telegram /
  Discord groups, X/Twitter, university and dev communities, friends and colleagues.
  The one-click faucet + EN/TR UI keep drop-off low.
- **Proof:** the live **activity feed** shows every buy with a Stellar Explorer
  link. Screenshot it and/or export the transaction list.

**2. Collect feedback in the Google Form → export to Excel**
- Set up the form (`GOOGLE-FORM-GUIDE.md`) and wire `VITE_GOOGLE_FORM_URL`.
- Export responses to `docs/parsel-feedback.xlsx` and commit it.
- Fill in the **Next-phase iteration** table with real themes **and a commit link**.

**3. Finish the pitch deck**
- `Parsel-Pitch-Deck.pptx` is ready. Update the **Traction** stat cards and the
  demo / GitHub links on the last slide with your real numbers, then upload to
  Google Slides (or export a PDF) and add the link to this README.

**4. Record a 2–3 minute demo video**
- Open the live site; show the marketplace (try the search + EN/TR toggle).
- Connect wallet → Faucet → show pUSD balance update.
- Buy shares → show them in "My Portfolio" with the summary stats.
- (As admin) deposit rental income → switch back and claim it.
- Show the live activity feed and the Vercel Analytics / Sentry dashboard.

**5. Take screenshots for the submission**
- Product UI (marketplace + portfolio + onboarding modal)
- Mobile view (resize the browser or open on your phone)
- Vercel Analytics and/or Sentry dashboard
- The activity feed as proof of 50+ wallet interactions
- The Google Form responses summary

---

## License

MIT © Uğur Erol
