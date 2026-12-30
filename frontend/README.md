# Kampüs Rotası — IIMS arayüzü

Akıllı Staj Süreç Yönetim Sistemi'nin kullanıcı arayüzü. Tasarım sözleşmesi:
[`docs/DESIGN.md`](../docs/DESIGN.md) ("Kampüs Rotası Tasarım Sistemi").

## Ne durumda?

Bu **ilk dilimdir** ve bilinçli olarak eksiktir. Dürüst kapsam:

| Var | Yok |
|---|---|
| Design token'lar (DESIGN §4/5/6/10) | Gerçek backend bağlantısı |
| Ortak bileşen seti (§8) | Kimlik doğrulama / yetkilendirme (**dev-only**) |
| Üç temsilî ekran (§7.1/7.2/7.3) | Gerçek PDF yükleme, render ve kanıt kırpması |
| 25 EK-1 maddesinin mock ledger'ı | V/H maddeleri için görsel model çıkarımı |
| Klavye erişimi, reduced-motion, boş/hata durumları | Resmi komisyon karar geçişi ve arşivleme |
| Self-hosted font (CDN bağımlılığı yok) | Doğrulanmış WCAG AA kontrast raporu |

**Tüm veriler sentetiktir.** Gerçek öğrenci, firma, PDF, imza veya komisyon
kararı yoktur ve hiçbir ekranda üretilmez. Rol seçimi yalnızca bir *görünüm*
tercihidir; yetki sınırı değildir.

## Çalıştırma

```bash
npm install
```

```bash
npm run dev
```

Sonra `http://localhost:5173/student` adresini açın.

## Doğrulama

```bash
npm run lint
```

```bash
npm test
```

```bash
npm run build
```

Bu üçü repo kalite kapısının tam modunda da koşar:

```bash
python scripts/gate.py
```

## Mimari notlar

- **Stack:** React 19 + TypeScript + Vite 7, React Router 7, TanStack Query 5,
  Motion (`motion/react`). `docs/03-SYSTEM-ARCHITECTURE.md` §5 kararına uyar.
- **Stil:** CSS Modules + `src/styles/tokens.css`. Marka renkleri ile
  semantik (success/error/warning/info/neutral) renkler **ayrı** token'lardır;
  durum hiçbir yerde yalnızca renkle anlatılmaz — metin + ikon + renk birlikte.
- **Font:** Manrope (display) + IBM Plex Sans (arayüz), `@fontsource` ile
  yerel sunulur. `latin-ext` alt kümesi Türkçe `Ç Ğ İ Ö Ş Ü ı` karakterlerini
  kapsar. Her ikisi de SIL Open Font License altındadır.
- **Mock veri:** `src/mock/audit.ts` backend audit DTO'sunu
  (`backend/app/api/v1/audits.py`) birebir yansıtır: 25 aktif madde,
  18 K / 4 V / 3 H, kanonik manifest sırası, V/H satırları `NOT_EVALUATED`.
- **Şematik belge:** `src/mock/schematic.ts` gerçek bir PDF değildir; yalnızca
  seçili maddenin formda hangi alana denk geldiğini gösteren teknik çizimdir.

## Korunan invariantlar

`src/__tests__/audit-contract.test.ts` bunları test eder:

- Binary karar **yalnızca** `disposition === "DECIDED"` iken vardır (INV-11).
- `NOT_EVALUATED` / `NEEDS_REVIEW` asla "uygun" olarak sunulmaz; eksik kanıt
  PASS'e çevrilmez.
- M23 ve M24 hiçbir satırda görünmez; sıra 0–22, 25, 26'dır.
- V/H değerlendirilmediği için çalıştırma durumu `PARTIAL` kalır.

`src/__tests__/screens.test.tsx` ise ekran davranışını test eder: denetim kaydı
olmayan revizyon **başka** bir revizyonun sonucunu göstermez; gönderme kontrolü
backend yokken sahte başarı göstermez; yetkisiz yönetim işlemleri devre dışıdır.

## Açık işler

- Gerçek audit API'sine bağlama (TanStack Query şu an boşta duruyor).
- Kritik renk çiftleri için ölçülmüş kontrast raporu (DESIGN §13).
- Tarayıcı tabanlı E2E (Playwright) ve düşük kapasiteli cihazda motion bütçesi.
- Yönetici grafiğinin gerçek raporlama sözleşmesine bağlanması (sözleşme henüz
  tanımlı değil).
