# Akıllı Staj Süreç Yönetim Sistemi (IIMS)

Yerel-öncelikli, denetlenebilir staj süreç yönetimi ve EK-1 belge doğrulama
sistemi (dönem ödevi). AI, komisyon kararına **destek** verir; resmi otorite
değildir. Bu depo küçük ve çalışan bir dikey dilimle başlar; aşamalı büyür.

- Kaynak gerçek: güncel kullanıcı görevi ve onaylı S1/S2 gereksinimleri → kök
  `AGENTS.md` + `docs/AGENT_BEHAVIOR_AND_ENGINEERING_STANDARDS.md` → `docs/00-08`.
- Durum: backend tarafında 18/18 deterministik (K) EK-1 kuralı, MOCK audit
  pipeline + thin audit API ve workflow komut API'si; frontend tarafında
  `frontend/` altında "Kampüs Rotası" arayüzü. **Audit okuma yolu artık gerçek
  backend'e baglıdır** (öğrenci özeti ve komisyon madde sonuçları canlı denetim
  ledger'ından gelir; Vite dev proxy `/api` → backend). Workflow gönderme,
  gerçek OCR/VLM (V/H modları), canlı PostgreSQL/worker, kimlik doğrulama ve
  gerçek belge yükleme **henüz yoktur** (bkz. `docs/IMPLEMENTATION-STATUS.md`).

## Depo yapısı (mevcut durum)

```
IIMS/
├── AGENTS.md                 # Agent giriş sözleşmesi (docs/STAJ-AGENTS-v2.md kopyası)
├── backend/                  # FastAPI uygulaması (bootstrap dilimi)
│   ├── app/main.py           # API composition root + GET /health
│   ├── app/core/config.py    # Merkezi ayarlar (tek env okuma noktası)
│   ├── tests/                # Smoke/unit testleri
│   └── pyproject.toml        # Bağımlılıklar + pytest/ruff/mypy yapılandırması
├── frontend/                 # React + TS + Vite SPA ("Kampüs Rotası", MOCK veri)
│   ├── src/styles/tokens.css # Design token'lar (docs/DESIGN.md §4/5/6/10)
│   ├── src/components/       # Ortak bileşen seti (§8)
│   ├── src/screens/          # Öğrenci / Komisyon / Yönetici ekranları (§7)
│   └── src/mock/             # Sentetik veri; backend audit DTO'sunun yansıması
├── scripts/gate.py           # Platformlar arası kalite kapısı
├── docs/                     # Spesifikasyonlar, ADR, uygulama durumu
│   └── DESIGN.md             # Kampüs Rotası tasarım sözleşmesi
├── .env.example              # Örnek env (secret yok)
└── .gitignore
```

Henüz oluşturulmayan alanlar ve sıradaki sorumlulukları:

- `backend/migrations/` - PostgreSQL + Alembic. Veri modeli (`docs/05`) ve
  worker tasarımı netleşince eklenir.
- `datasets/synthetic-fixtures/` - yalnızca sentetik, PII içermeyen test verisi
  (`docs/08`). Gerçek belge/etiket veri politikası onayına bağlıdır (Q-08).
- `backend/app/modules/` - 8 bounded context (`docs/02`, `docs/03`). TASK-002
  ile ilk gerçek dilim (typed Rule/Observation/Result + M1/M2/M4 validator'lar).

## Önkoşullar

- Python 3.11+ (geliştirmede 3.12 ile doğrulandı).
- Node.js 20.19+ / 22.12+ (frontend için; `frontend/README.md`).

## Kurulum

```bash
# Depo kökünden
python -m venv .venv
# Windows (PowerShell):
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

python -m pip install --upgrade pip
python -m pip install -e "backend[dev]"
```

> Not: Yukarıdaki araçlar (fastapi, httpx, pytest, ruff, mypy, uvicorn) bu
> ortamda zaten yüklüyse kurulum adımını atlayabilirsiniz; gate ve testler
> mevcut yorumlayıcıyla çalışır.

## Çalıştırma (yerel)

```bash
# API'yi başlat (otomatik yeniden yükleme ile)
cd backend
python -m uvicorn app.main:app --reload --port 8000
```

Sağlık kontrolü:

```bash
curl http://localhost:8000/health
# {"status":"ok","service":"IIMS Backend","version":"0.1.0","environment":"development"}
```

Etkileşimli API dokümanı: http://localhost:8000/docs

### Frontend (gerçek audit okuma yolu ile)

Frontend'in audit ekranları gerçek backend'e bağlıdır. İki süreci birlikte
çalıştırın; Vite dev sunucusu `/api` isteklerini backend'e yönlendirir (aynı
kaynak, CORS yok):

```bash
# 1. terminal: backend (yukarıdaki gibi, port 8000)
cd backend && python -m uvicorn app.main:app --reload --port 8000

# 2. terminal: frontend
cd frontend
npm install           # ilk sefer
npm run dev           # http://localhost:5173
```

Backend kapalıyken ekranlar **sahte veri göstermez**: açık bir "sunucuya
bağlanılamadı" durumu gösterilir. Backend başka bir adreste ise
`frontend/.env.example` içindeki `VITE_BACKEND_ORIGIN` / `VITE_API_BASE_URL`
değişkenleriyle değiştirin.

### SSS asistanı (isteğe bağlı, ADR-0007)

Öğrenci ekranındaki "Asistan" paneli, resmî staj kurallarından ve form metinlerinden
**atıflı** cevap verir; kaynak bulamazsa reddeder, başvuruya özel soruları kapsam dışı sayar.
Üretici şimdilik **MOCK** (ekstraktif) ve yanıtlar resmî karar değildir. Korpus repoda
YOKTUR; yerelde üretilir:

```bash
cd backend
# S1: hocanın denetim_kurallari.html dosyasının yolu; formlar docs/chatbot/ altındadır (git'e girmez)
python -m app.modules.assistant.corpus.build --source "<yol>/denetim_kurallari.html"
# Çıktı: private-data/assistant-corpus/s1-v1.json (git'e girmez). Sonra:
export IIMS_ASSISTANT_CORPUS_PATH=../private-data/assistant-corpus/s1-v1.json   # PowerShell: $env:...
```

Değişken tanımlı değilse uç `503 corpus_unavailable` döner; tanımlı ama bozuk bir dosya
açılışı durdurur (sessiz düşüş yok). `docs/chatbot/` izin listesindeki yedi form dışında
`.md` içeriyorsa komut hata verir.

## Test

```bash
cd backend
python -m pytest -q
```

Uçtan uca (E2E) smoke (Playwright): backend + Vite'ı kendisi başlatır.

```bash
cd frontend
npx playwright install chromium   # ilk sefer (tarayıcı binary'si)
npm run test:e2e
```

## Kalite kapısı (gate)

Kanonik komut:

```bash
python scripts/gate.py --quick     # hızlı yerel kontroller
python scripts/gate.py             # tam kapı (henüz kurulmayan kontroller dahil)
```

Gate her kontrolün **gerçek** sonucunu gösterir: `PASS`, `FAIL`, `NOT_RUN`,
`NOT_CONFIGURED`, `SKIPPED`. Henüz kurulmamış bileşenler (frontend, DB
migration) açıkça `NOT_CONFIGURED` olarak işaretlenir ve sahte yeşil sonuç
üretilmez. Çıkış kodu yalnızca bir `FAIL` varsa 1 olur.

## Güvenlik ve veri sınırları

- Gerçek öğrenci verisi, PDF, imza, kimlik, secret veya komisyon etiketi bu
  depoya girmez. Geliştirme yalnızca sentetik/placeholder veriyle yapılır.
- Gerçek inference yereldir; bulut fallback yoktur (`docs/03 §11`).
- `.worklogs/` ve gerçek `.env` dosyaları git tarafından takip edilmez.

## Bilinen kısıtlar (bu dilim)

- Health endpoint yalnızca **liveness**'tir; readiness (DB + bağımlılıklar)
  sonraki görevde eklenecektir.
- Hiçbir AI/model, kural motoru veya kalıcı depolama henüz uygulanmamıştır.
- Ayrıntılı durum ve açık kararlar için `docs/IMPLEMENTATION-STATUS.md`.
