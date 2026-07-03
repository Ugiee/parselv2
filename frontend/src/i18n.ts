import { createContext, useContext } from "react";

export type Lang = "tr" | "en";

type Dict = Record<string, string>;

const tr: Dict = {
  "brand.tagline": "Stellar üzerinde kesirli gayrimenkul",
  "balance.title": "pUSD bakiyen",

  "wallet.connect": "Cüzdanı Bağla",
  "wallet.disconnect": "Çıkış",
  "faucet.label": "Faucet",
  "faucet.title": "Test için 1.000 pUSD al",
  "nav.help": "Nasıl çalışır?",

  "banner.notConfigured":
    "Kontrat kimlikleri ayarlanmamış. .env dosyasına VITE_MARKETPLACE_ID ve VITE_PUSD_ID ekle.",
  "banner.wrongNetwork":
    "Cüzdanın yanlış ağda. Lütfen Testnet'e geç.",

  "market.title": "Yatırıma açık mülkler",
  "market.subtitle":
    "Test pUSD ile kesirli hisse al, kira gelirinden pay kap.",
  "market.search": "Şehir ara…",
  "market.noResults": "Aramaya uygun mülk yok.",
  "market.empty":
    "Henüz listelenmiş mülk yok. Admin panelinden ilk mülkü ekle.",

  "card.price": "Hisse fiyatı",
  "card.remaining": "Kalan",
  "card.yield": "Hedef getiri",
  "card.shares": "Adet",
  "card.buy": "Al",
  "card.soldOut": "Tükendi",
  "card.max": "En fazla {n} hisse.",
  "card.buyCost": "{usd} • Al",

  "portfolio.title": "Portföyüm",
  "portfolio.empty":
    "Henüz hissen yok. Yukarıdan bir mülke yatırım yaparak başla.",
  "portfolio.sharesUnit": "hisse",
  "portfolio.pending": "Biriken gelir",
  "portfolio.claim": "Talep Et",
  "summary.invested": "Toplam yatırım",
  "summary.earned": "Biriken gelir",
  "summary.properties": "Mülk",

  "feed.title": "Canlı Aktivite",
  "feed.empty": "Henüz işlem yok — ilk yatırımı sen yap.",
  "feed.buy": "Alım",
  "feed.income": "Gelir",
  "feed.claim": "Talep",
  "feed.list": "Yeni Mülk",
  "feed.buyDesc": "{n} hisse · Mülk #{id}",
  "feed.listDesc": "Mülk #{id} listelendi",
  "feed.amtDesc": "{usd} · Mülk #{id}",

  "admin.title": "Yönetim paneli",
  "admin.add": "Yeni mülk ekle",
  "admin.name": "Mülk adı",
  "admin.price": "Hisse fiyatı (pUSD)",
  "admin.total": "Toplam hisse adedi",
  "admin.list": "Mülkü listele",
  "admin.income": "Kira geliri yatır",
  "admin.amount": "Tutar (pUSD)",
  "admin.distribute": "Geliri dağıt",

  "feedback.fab": "Geri bildirim",
  "feedback.title": "Parsel'i nasıl buldun?",
  "feedback.placeholder": "Ne beğendin, ne eksikti? (opsiyonel)",
  "feedback.email": "E-posta (opsiyonel)",
  "feedback.noEndpoint": "Not: Geri bildirim uç noktası henüz ayarlanmadı.",
  "feedback.error": "Gönderilemedi — tekrar dener misin?",
  "feedback.send": "Gönder",
  "feedback.sending": "Gönderiliyor…",
  "feedback.doneTitle": "Teşekkürler! 🙌",
  "feedback.doneBody": "Geri bildirimin bize ulaştı.",
  "common.close": "Kapat",

  "tx.simulating": "İşlem hazırlanıyor…",
  "tx.signing": "Cüzdanda imza bekleniyor…",
  "tx.submitting": "Ağa gönderiliyor…",
  "tx.confirming": "Zincirde onay bekleniyor…",
  "tx.success": "İşlem onaylandı ✓",
  "tx.processing": "İşleniyor…",

  "onb.title": "Parsel'e hoş geldin",
  "onb.subtitle": "3 adımda kesirli gayrimenkul yatırımcısı ol",
  "onb.step1Title": "Cüzdanını bağla",
  "onb.step1Body": "Freighter'ı Testnet'e ayarla ve bağlan.",
  "onb.step2Title": "Test pUSD al",
  "onb.step2Body": "Faucet'e tıkla, cüzdanına 1.000 pUSD gelsin.",
  "onb.step3Title": "Hisse al & gelir kazan",
  "onb.step3Body":
    "Bir mülkten hisse al, kira gelirinden payını topla.",
  "onb.cta": "Başla",

  "join.label": "Kayıt ol",
  "join.onb": "Kayıt ol & geri bildirim ver",
};

const en: Dict = {
  "brand.tagline": "Fractional real estate on Stellar",
  "balance.title": "Your pUSD balance",

  "wallet.connect": "Connect Wallet",
  "wallet.disconnect": "Disconnect",
  "faucet.label": "Faucet",
  "faucet.title": "Get 1,000 test pUSD",
  "nav.help": "How it works",

  "banner.notConfigured":
    "Contract IDs are not set. Add VITE_MARKETPLACE_ID and VITE_PUSD_ID to your .env file.",
  "banner.wrongNetwork":
    "Your wallet is on the wrong network. Please switch to Testnet.",

  "market.title": "Properties open for investment",
  "market.subtitle":
    "Buy fractional shares with test pUSD and earn a share of rental income.",
  "market.search": "Search by city…",
  "market.noResults": "No properties match your search.",
  "market.empty":
    "No properties listed yet. Add the first one from the admin panel.",

  "card.price": "Price / share",
  "card.remaining": "Remaining",
  "card.yield": "Target yield",
  "card.shares": "Shares",
  "card.buy": "Buy",
  "card.soldOut": "Sold out",
  "card.max": "Max {n} shares.",
  "card.buyCost": "{usd} • Buy",

  "portfolio.title": "My Portfolio",
  "portfolio.empty":
    "You don't own any shares yet. Start by investing in a property above.",
  "portfolio.sharesUnit": "shares",
  "portfolio.pending": "Accrued income",
  "portfolio.claim": "Claim",
  "summary.invested": "Total invested",
  "summary.earned": "Accrued income",
  "summary.properties": "Properties",

  "feed.title": "Live Activity",
  "feed.empty": "No activity yet — be the first to invest.",
  "feed.buy": "Buy",
  "feed.income": "Income",
  "feed.claim": "Claim",
  "feed.list": "New Property",
  "feed.buyDesc": "{n} shares · Property #{id}",
  "feed.listDesc": "Property #{id} listed",
  "feed.amtDesc": "{usd} · Property #{id}",

  "admin.title": "Admin panel",
  "admin.add": "Add new property",
  "admin.name": "Property name",
  "admin.price": "Price per share (pUSD)",
  "admin.total": "Total shares",
  "admin.list": "List property",
  "admin.income": "Deposit rental income",
  "admin.amount": "Amount (pUSD)",
  "admin.distribute": "Distribute income",

  "feedback.fab": "Feedback",
  "feedback.title": "How was Parsel?",
  "feedback.placeholder": "What did you like or miss? (optional)",
  "feedback.email": "Email (optional)",
  "feedback.noEndpoint": "Note: feedback endpoint is not configured yet.",
  "feedback.error": "Couldn't send — try again?",
  "feedback.send": "Send",
  "feedback.sending": "Sending…",
  "feedback.doneTitle": "Thank you! 🙌",
  "feedback.doneBody": "Your feedback reached us.",
  "common.close": "Close",

  "tx.simulating": "Preparing transaction…",
  "tx.signing": "Waiting for signature…",
  "tx.submitting": "Submitting to network…",
  "tx.confirming": "Waiting for confirmation…",
  "tx.success": "Transaction confirmed ✓",
  "tx.processing": "Processing…",

  "onb.title": "Welcome to Parsel",
  "onb.subtitle": "Become a fractional real-estate investor in 3 steps",
  "onb.step1Title": "Connect your wallet",
  "onb.step1Body": "Set Freighter to Testnet and connect.",
  "onb.step2Title": "Get test pUSD",
  "onb.step2Body": "Tap Faucet to receive 1,000 pUSD.",
  "onb.step3Title": "Buy shares & earn income",
  "onb.step3Body":
    "Buy shares of a property and claim your share of rental income.",
  "onb.cta": "Get started",

  "join.label": "Register",
  "join.onb": "Register & give feedback",
};

const DICTS: Record<Lang, Dict> = { tr, en };

export const LangContext = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({
  lang: "tr",
  setLang: () => {},
});

export function readSaved(): Lang {
  try {
    const saved = localStorage.getItem("parsel_lang");
    if (saved === "en" || saved === "tr") return saved;
  } catch {
    /* ignore */
  }
  return "tr";
}

export function useLang() {
  return useContext(LangContext);
}

export function useT() {
  const { lang } = useLang();
  return (key: string, params?: Record<string, string | number>): string => {
    let s = DICTS[lang][key] ?? DICTS.tr[key] ?? key;
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        s = s.replace(`{${k}}`, String(v));
      }
    }
    return s;
  };
}
