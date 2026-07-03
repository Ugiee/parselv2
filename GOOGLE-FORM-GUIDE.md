# Google Form Rehberi — Kullanıcı Kaydı & Geri Bildirim

Bu rehber, Level 5 için gereken **Google Form**'u nasıl kuracağını, uygulamaya
nasıl bağlayacağını, yanıtları nasıl **Excel'e** aktaracağını ve repoya nasıl
ekleyeceğini adım adım anlatır.

Formda toplanacak veriler (istenen alanlar): **cüzdan adresi, e-posta, isim ve
ürün puanı**.

---

## 1. Formu oluştur

1. [forms.google.com](https://forms.google.com) → **Boş form** (Blank).
2. Form başlığı: **Parsel — Register & Feedback**
3. Açıklama (isteğe bağlı):
   *"Thanks for trying Parsel! Fill this in after you connect your wallet and buy
   your first shares. Takes ~30 seconds."*

Aşağıdaki **5 soruyu** ekle. Her soru için sağdaki tipi seç ve gerekli olanları
**Required** (zorunlu) yap:

| # | Soru | Tip | Zorunlu | Ayar |
| - | --- | --- | --- | --- |
| 1 | Your name | Short answer | ✅ | — |
| 2 | Email | Short answer | ✅ | ⋮ → **Response validation → Email** |
| 3 | Your Stellar wallet address (starts with `G…`) | Short answer | ✅ | ⋮ → Response validation → Regular expression → **Contains** → `^G[A-Z2-7]{55}$` (opsiyonel ama önerilir) |
| 4 | Rate Parsel (1 = poor, 5 = great) | Linear scale | ✅ | Aralık **1 – 5** |
| 5 | What did you like, or what's missing? | Paragraph | ⬜ | — |

> **İpucu:** Soru 3'teki regex, geçerli bir Stellar public key formatını zorunlu
> kılar. Kullanıcıları korkutmamak için istersen bu validasyonu kaldırıp sadece
> "starts with G" açıklaması bırakabilirsin.

### Form ayarları (⚙️ Settings)

- **Collect email addresses:** Kapalı bırak (zaten Soru 2 ile e-posta topluyoruz;
  ayrıca test kullanıcılarının çoğu Google hesabıyla girmeyebilir).
- **Limit to 1 response:** Kapalı (giriş zorunluluğu istemiyoruz).
- **Responses → Accepting responses:** Açık olmalı.

---

## 2. Paylaşım linkini al ve uygulamaya bağla

1. Sağ üstte **Send** → link ikonu (🔗) → **Shorten URL** işaretle → **Copy**.
2. Bu link `https://forms.gle/...` şeklinde olacak.
3. Vercel proj(Parsel) → **Settings → Environment Variables**:
   - Key: `VITE_GOOGLE_FORM_URL`
   - Value: kopyaladığın `https://forms.gle/...` linki
4. **Redeploy** et.

Artık uygulamadaki **Register** butonu ve onboarding ekranındaki
**"Register & give feedback"** CTA'sı bu formu açar. (Link boşsa bu butonlar
otomatik gizlenir.)

---

## 3. Yanıtları Excel'e aktar

1. Formda **Responses** sekmesine geç.
2. Yeşil **Sheets** ikonuna tıkla → **Create new spreadsheet** → yanıtlar bir
   Google E-Tablo'ya bağlanır.
3. Açılan e-tabloda: **File → Download → Microsoft Excel (.xlsx)**.
4. İnen dosyanın adını **`parsel-feedback.xlsx`** yap.

---

## 4. Excel'i repoya ekle ve README'ye linkle

1. Repo kökünde `docs/` klasörü yoksa oluştur.
2. `parsel-feedback.xlsx` dosyasını **`docs/parsel-feedback.xlsx`** olarak koy.
3. Commit'le:
   ```bash
   git add docs/parsel-feedback.xlsx
   git commit -m "data: add exported user feedback (parsel-feedback.xlsx)"
   git push
   ```
4. README'nin başındaki **"User & feedback data"** satırı zaten
   `docs/parsel-feedback.xlsx` dosyasına işaret ediyor — ekstra bir şey yapmana
   gerek yok.

---

## 5. Geri bildirimden sonra: "Next-phase iteration" bölümünü doldur

Level 5, toplanan geri bildirime göre **bir sonraki fazın nasıl geliştirileceğini**
README'de yazmanı ve **bir git commit linki** eklemeni istiyor.

1. README'deki **"Next-phase iteration"** tablosunu gerçek geri bildirim
   temalarıyla doldur (ör. "kullanıcılar hisse satmak istedi" → "İkincil pazar").
2. Bu iyileştirmelerden birini (ya da başlangıcını) uygulayan bir commit yap ve
   o commit'in linkini tabloya ekle:
   `https://github.com/<kullanıcı-adın>/parsel/commit/<hash>`

> Bu commit linki **zorunlu** — inceleme ekibi bunu arıyor.

---

## Özet checklist

- [ ] Form 5 soruyla kuruldu (isim, e-posta, cüzdan, puan 1–5, geri bildirim)
- [ ] `VITE_GOOGLE_FORM_URL` Vercel'e eklendi + redeploy
- [ ] Uygulamada **Register** butonu formu açıyor
- [ ] 50+ yanıt toplandı
- [ ] Yanıtlar `docs/parsel-feedback.xlsx` olarak export + commit edildi
- [ ] README "Next-phase iteration" tablosu dolduruldu + **commit linki** eklendi
