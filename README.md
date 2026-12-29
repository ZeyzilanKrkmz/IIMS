# Akıllı Staj Süreç Yönetim Sistemi (IIMS)

Yerel-öncelikli, denetlenebilir staj süreç yönetimi ve EK-1 belge doğrulama
sistemi (dönem ödevi). AI, komisyon kararına **destek** verir; resmi otorite
değildir. Bu depo küçük ve çalışan bir dikey dilimle başlar; aşamalı büyür.

- Kaynak gerçek: güncel kullanıcı görevi ve onaylı S1/S2 gereksinimleri → kök
  `AGENTS.md` + `docs/AGENT_BEHAVIOR_AND_ENGINEERING_STANDARDS.md` → `docs/00-08`.
- Durum: **TASK-001 (bootstrap)**. Yalnızca backend iskeleti ve bir liveness
  health endpoint'i çalışır durumdadır. Veritabanı, worker, OCR/VLM ve frontend
  henüz kapsam dışıdır (bkz. `docs/IMPLEMENTATION-STATUS.md`).

## Depo yapısı (mevcut durum)

```
IIMS/
├── AGENTS.md                 # Agent giriş sözleşmesi (docs/STAJ-AGENTS-v2.md kopyası)
├── backend/                  # FastAPI uygulaması (bootstrap dilimi)
│   ├── app/main.py           # API composition root + GET /health
│   ├── app/core/config.py    # Merkezi ayarlar (tek env okuma noktası)
│   ├── tests/                # Smoke/unit testleri
│   └── pyproject.toml        # Bağımlılıklar + pytest/ruff/mypy yapılandırması
├── scripts/gate.py           # Platformlar arası kalite kapısı
├── docs/                     # Spesifikasyonlar, ADR, uygulama durumu
├── .env.example              # Örnek env (secret yok)
└── .gitignore
```

Henüz oluşturulmayan alanlar ve sıradaki sorumlulukları:

- `frontend/` - React + TypeScript + Vite SPA. Rol bazlı portallar; API
  sözleşmeleri (`docs/03`) kesinleştikten sonra kurulur.
- `backend/migrations/` - PostgreSQL + Alembic. Veri modeli (`docs/05`) ve
  worker tasarımı netleşince eklenir.
- `datasets/synthetic-fixtures/` - yalnızca sentetik, PII içermeyen test verisi
  (`docs/08`). Gerçek belge/etiket veri politikası onayına bağlıdır (Q-08).
- `backend/app/modules/` - 8 bounded context (`docs/02`, `docs/03`). TASK-002
  ile ilk gerçek dilim (typed Rule/Observation/Result + M1/M2/M4 validator'lar).

## Önkoşullar

- Python 3.11+ (geliştirmede 3.12 ile doğrulandı).
- İsteğe bağlı: Node.js (frontend eklendiğinde).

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

## Test

```bash
cd backend
python -m pytest -q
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
