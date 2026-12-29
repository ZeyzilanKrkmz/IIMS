# Akıllı Staj Süreç Yönetim Sistemi — System Architecture

| Alan | Değer |
|---|---|
| Kimlik | ARCH-001 |
| Sürüm | 0.1.0 |
| Tarih | 26.12.2026 |
| Durum | PROPOSED — kullanıcı incelemesi / benchmark bekleniyor |
| Önceki kaynaklar | 00-PROJECT-CHARTER.md; 01-SCOPE-AND-REQUIREMENTS.md; 02-DOMAIN-MODEL.md |
| Sonraki çıktılar | 04-INTERNSHIP-WORKFLOW.md; 05-DATABASE-DESIGN.md; 06-AI-ENGINE-ARCHITECTURE.md; 07-DOCUMENT-RULE-ENGINE.md |

## 1. Mimari hedefler ve kararların dayanağı

Bu tasarım SRS'deki 27 FR, 14 NFR ve 25 EK-1 maddesini, domain modelindeki sekiz bounded context'i ve 22 invariant'ı gerçekleştirebilecek teknik altyapıyı tanımlar. S1 = hocanın EK-1 kural dokümanı, S2 = kullanıcı kapsam kararları, S3 = tasarım önerisi. C = CONFIRMED, P = PROPOSED, T = PENDING. Bu doküman uygulama veya benchmark yapılmış olduğunu iddia etmez.

| Sürücü | Statü | Mimari sonucu |
|---|---|---|
| Tüm staj süreçleri, EK-1A ve diğer zorunlu belgeler | C/S2 | Domain modülleri ve genişleyebilir belge/kural kayıtları; şablon ve resmi workflow kuralları T. |
| 25 EK-1 kuralı, 18 K / 4 V / 3 H | C/S1 | Deterministik validator + VLM + PDF forensic pipeline; her madde gerekçeli karar. |
| Belge ve kişisel veri kurum dışına çıkmaz | C/S1 | Yerel model, private network, offline runtime, egress restriction. |
| Tek bilgisayarda demo; CPU/GPU sunucu ihtimali | C/S2 | Aynı backend/worker kodu ve storage/inference adapter'ları; model/donanım performansı T. |
| Ortak komisyon referans kararı | C/S2 | İnsan ürünü kararı ve research label ayrı; inclusion belirsizliği açık. |
| Yeni kurallar her an eklenebilir | C/S2 | Versioned rule packs/templates/calendar/process policy; rollback ve eski sonuçlar korunur. |
| Veri işleme yöntemi (A/B/C/D) | T/Q-08 | Gerçek belge işleme kapalı başlar; geliştirme sentetik; erişim/retention kararına bağlı. |
| Hedef makine, performans eşikleri, süre, ekip | T/Q-05,Q-09 | Nicel kapasite garantisi yok; önce spike/benchmark. |

## 2. Önerilen teknoloji kararları (henüz agent'lara kilitli zorunluluk değil)

| Katman | Başlangıç tercihi | Alternatif | Neden / yeniden değerlendirme |
|---|---|---|---|
| Frontend | React + TypeScript + Vite, React Router, TanStack Query, erişilebilir sade CSS/design tokens | Next.js, Vue | İç portal SPA; SSR/SEO zorunlu değil. Kurumsal UI/UX ve ekip tercihi 11'de netleşir. |
| Backend | Python + FastAPI, Pydantic, Uvicorn | Django REST Framework, Node/NestJS | AI/PDF Python ekosistemiyle aynı dil, typed DTO/OpenAPI; Django admin avantajlıysa tekrar bakılır. |
| Domain | Modular monolith; domain/application/adapters/infra katmanları | Microservices veya klasik tek paket | Tek deployment ve düşük operasyon maliyeti; context sahipliği korunur; bağımsız release/ölçekleme ölçülürse ayrıştır. |
| DB | PostgreSQL (tek instance, ayrı modül sahipliği), SQLAlchemy + Alembic | SQLite, MariaDB | Transaction, concurrency, ilişkiler, JSON metadata; SQLite düşük kaynaklı spike alternatifi ama canonical DB değil. |
| Job scheduling | PostgreSQL tabanlı durable job tablosu + ayrı Python worker | Celery + Redis/RabbitMQ | MVP'de ekstra servis gerektirmez; yüksek throughput/karmaşık routing istenirse broker. API in-process background task ağır AI için tercih edilmez [R1,R2]. |
| Belge deposu | Yerel private file vault, storage adapter | S3-compatible on-prem object storage | Küçük tek bilgisayar; dosya DB dışında. Çok worker/host olursa ortak, yetkili object store. |
| PDF | pypdf (text/structure) + pypdfium2 (render) | PyMuPDF, başka parser | Farklı görevler; pypdf görsel nesne çıkarımı, pypdfium2 rendering [R3,R4]. Lisans/SBOM her sabit sürüm için incelenecek. |
| OCR | Tesseract tur+eng baseline, gerektiğinde Pillow/OpenCV preprocessing | PaddleOCR, VLM-only | Yerel hafif aday; Türkçe language data mevcut [R5]. El yazısında benchmark şart; VLM extraction requirement korunur. |
| VLM | Local inference port; llama.cpp/libmtmd aday runtime; Qwen3-VL 2B/4B Instruct, Qwen2.5-VL 3B/7B adayları | Transformers/PyTorch, başka multimodal runtime | CPU/GPU ve quantized profile ölçülecek [R6–R10]. Model/runtime/checkpoint uyumu ayrıca sınanır; seçilmiş model yok. |
| Auth | Same-origin server-side session + güvenli cookie, Argon2id parola hash, CSRF koruması (demo) | Kurumsal OIDC/SSO, JWT access/refresh | Internal browser portal; kurumsal kimlik sağlayıcısı bilinmiyor. SSO adaptasyonu sonra. |
| Deployment | Docker Compose, inference native/host seçeneği | Native all-in-one dev, daha sonra servis orchestrator | Reproducible dependency; GPU/WSL/driver durumuna göre native inference. |
| Test | pytest, httpx, Playwright (browser E2E), Vitest, versioned fixtures | Diğer test araçları | Validator, API, UI ve integration ayrı. |
| CI/observability | GitHub Actions (veya kurum runner), structured logs, health/readiness, job metrics | Prometheus/Grafana ekosistemi | İlk faz minimal; gerçek PII ve belge dışarı çıkmaz. CI yalnız sentetik test. |

Karar: Python ve TypeScript iki ürün dili; inference/worker Python ağırlıklı. Exact sürümler, lockfile, container digest, model checksum ve işletim sistemi uyumu implementation spike'ında sabitlenecek. En yeni sürüm olduğu iddia edilen hiçbir model/SDK varsayılmadı. Bilinen kütüphane yetenekleri resmi kaynaklarla doğrulandı; kendi verimizde doğruluk/latency ölçülmedi.

### ADR özeti (Architecture Decision Records)

| ADR | Önerilen karar | Reddedilen / ertelenen seçenek | Güven | Revisit trigger |
|---|---|---|---|---|
| ADR-001 | Modular monolith + worker | Mikroservis baştan | HIGH tasarım | Ekip/deployment bağımsızlığı, ölçülen ayrı ölçek ihtiyacı |
| ADR-002 | Python FastAPI + React/Vite | Birleştirilmiş SSR fullstack | MEDIUM | Ekip teknik tercihi/kurum UI kısıtı |
| ADR-003 | PostgreSQL canonical | SQLite-prod | MEDIUM-HIGH | Hedef makine Postgres+worker için yetersiz, ölçüm |
| ADR-004 | DB durable queue, ayrı worker | FastAPI BackgroundTasks ile ağır inference; broker baştan | HIGH | Queue lag, fairness, DB contention veya cross-host iş yükü |
| ADR-005 | Private filesystem + storage port | Public URL, DB blob, object store baştan | MEDIUM | Çok host, shared storage, restore gereksinimi |
| ADR-006 | Hybrid OCR/PDF/VLM + deterministic rules | Tek LLM ile tüm karar | HIGH | S1/SRS kural yöntemi değişirse |
| ADR-007 | Local inference port; model seçimi benchmark gate | Cloud LLM / sabit model adı | HIGH yaklaşım, BLOCKED model | RAM/VRAM, doğruluk, lisans, offline smoke test |
| ADR-008 | Versioned rules/template/calendar/process policy + immutable run snapshot | Kullanıcı konfigürasyonu ile arbitrary code / overwrite | HIGH | Resmi yeni şablon, validator migration |
| ADR-009 | Same-origin session/RBAC/CSRF | Kurumsal SSO zorunlu varsayımı | MEDIUM | Kurum auth contract sağlanırsa |
| ADR-010 | Synthetic-first + restricted real-data gate | Gerçek belgeyi repo/CI/model API'ye göndermek | HIGH | Q-08: onaylı veri stratejisi ve erişim politikası |
| ADR-011 | Compose local + offline/private runtime ve CPU/GPU profile | Kubernetes başlangıç | MEDIUM | Sunucu donanımı ve ayrı host gereksinimi |
| ADR-012 | İnsan kararı, AI sonucu ve research label ayrı; dataset split | Tek decision tablosu, holdout tuning | HIGH | Akademik protokol değişikliği |
| ADR-013 | Polling başlangıç; isteğe bağlı SSE | WebSocket zorunlu | HIGH | Ölçülen polling yükü/gerçek zamanlı UX |
| ADR-014 | Lockfile + immutable artifact identity, alembic migration | floating latest, destructive migration | HIGH | Sürüm güvenlik açığı veya uyumsuzluk |

Güven seviyesi tasarım dayanağını gösterir, doğrulanmış benchmark anlamına gelmez. Kullanıcı bu stack'i onaylarsa ADR'ler ACCEPTED olur; model ve Q-08 kararı ayrıca bekler.

## 3. C4 — System context ve container görünümü

### Context

```mermaid
flowchart LR
  ST["Öğrenci"]
  CO["Komisyon"]
  AD["Yetkili yönetici / idari görevli (rol PENDING)"]
  RE["Yetkili araştırmacı"]
  SYS["Akıllı Staj Süreç Yönetim Sistemi"]
  REF["Resmi belge ve takvim / ortak etiket kaynakları"]
  ST --> SYS
  CO --> SYS
  AD --> SYS
  RE --> SYS
  REF -->|yetkili içe aktarma| SYS
```

Harici öğrenci bilgi sistemi, sigorta, kurum SSO ve resmi e-imza servisleri henüz entegrasyon olarak tasarlanmaz; yalnız future adapter. Hoca referans belgeleri versiyonlu kaynak olarak eklenir, runtime'da otomatik web araştırması veya cloud fallback yoktur.

### Container (tek bilgisayar)

```mermaid
flowchart TD
  B["Browser / Student, Commission, Admin portals"]
  G["Same-origin web entry / static SPA + API route"]
  A["FastAPI modular backend"]
  D[("PostgreSQL: business data, rule config, jobs")]
  F[("Private document vault: PDF & evidence")]
  W["Background Python worker"]
  P["Isolated PDF/OCR processing"]
  M["Local VLM runtime: CPU or GPU"]
  B -->|localhost / authenticated HTTP(S)| G
  G --> A
  A --> D
  A --> F
  W -->|claim / lease / persist| D
  W --> F
  W --> P
  P -->|observations / structure| W
  W -->|local vision requests| M
  M -->|untrusted structured response| W
```

- API model inference yapmaz; job kaydı ve status döner. Worker aynı repo ve domain/application servislerini kullanabilir, ayrı process çalışır.
- Runtime yalnız loopback veya private bridge/circuit içinde dinler. Host native GPU kullanılıyorsa localhost/private binding ve kaynak kısıtı doğrulanır; port internete açılmaz.
- PDF parse/render/OCR; bounded memory, CPU, page count, timeout, no network ile işlenir. DB ya da model process'ine raw untrusted PDF gömülmez.
- UI yalnız API ile konuşur; DB, dosya deposu, worker ve model doğrudan public istemciye açılmaz.
- Kurumsal sunucu profilinde HTTPS reverse proxy, private database/storage ve private worker/model endpoints gerekir. Egress deny; yönetim/metrics endpoints ayrı yetkili.

## 4. Backend modül yapısı ve bağımlılık yönü

Domain modelindeki BC'ler tek uygulama içindeki package sınırlarıdır. Uygulama servisleri komutları orkestre eder, aggregate'in kuralları korumasını sağlar. Her modülün gerekli kadar katmanı olur; küçük modüle boş abstractions zorla eklenmez.

```mermaid
flowchart TD
  API["Presentation / REST endpoint"]
  APP["Application / use cases, commands, query services"]
  DOM["Domain / aggregates, value objects, policies"]
  PORT["Ports / repository, inference, storage, job"]
  ADP["Adapters / SQLAlchemy, PDF, OCR, local model, file vault"]
  API --> APP
  APP --> DOM
  APP --> PORT
  ADP --> PORT
```

Domain saf iş kuralı: framework ORM modelleri, HTTP request, DB session, GPU runtime ve environment okumaz. SRS'deki bazı validator'lar saf fonksiyon olabilir. Cross-context doğrudan tablo yazımı yok. Query/read model için kontrollü join/projection mümkün; write ownership ihlal edilmez. Tek DB içi transaction ortak tutarlılık gerektiğinde mümkündür ancak command/transaction sorumlusu net olmalı; uzun inference sırasında transaction tutulmaz.

### Önerilen repository yapısı (mevcut repository incelenmemiştir; önerilen yerleşim)

```text
project-root/
├── docs/                                 # Kullanıcının oluşturduğu mevcut dosyalar
├── backend/
│   ├── pyproject.toml
│   ├── app/
│   │   ├── main.py                        # API composition root
│   │   ├── worker_main.py                 # Algorithm/worker composition root
│   │   ├── modules/
│   │   │   ├── identity/                  # BC-01
│   │   │   ├── registry/                  # BC-02
│   │   │   ├── internship/                # BC-03
│   │   │   ├── documents/                 # BC-04
│   │   │   ├── intelligence/              # BC-05
│   │   │   │   ├── extraction/
│   │   │   │   ├── rules/
│   │   │   │   ├── forensics/
│   │   │   │   └── inference/
│   │   │   ├── commission/                # BC-06
│   │   │   ├── evaluation/                # BC-07
│   │   │   └── operations/                # BC-08
│   │   ├── shared/                        # Sınırlı ortak id/clock/error contract
│   │   └── infrastructure/                # DB, file vault, job, logging, config
│   ├── migrations/
│   └── tests/                             # domain, integration, security, smoke
├── frontend/
│   ├── src/
│   │   ├── app/                           # router, providers, app shell
│   │   ├── features/                      # student, commission, admin, evaluation
│   │   ├── shared/                        # accessible components, design tokens
│   │   └── api/                           # typed API client
│   ├── package.json
│   └── tests/
├── config/
│   ├── rule-packs/                        # validated declarative source; no PII
│   ├── document-templates/                # authorized schema metadata; no specimens
│   └── calendars/                         # approved source versions
├── datasets/
│   └── synthetic-fixtures/                 # no real PII; authorized test samples only
├── scripts/                               # seed, bootstrap, benchmark, backup/restore
├── deploy/                                # Compose base + CPU/GPU/host profiles
├── .github/workflows/                      # synthetic CI only
├── .env.example                           # no secrets
├── .gitignore
└── README.md
```

Gerçek belgeler, real dataset manifest'lerinin PII içeren bölümleri, model ağırlıkları, DB dump, private evidence, logs, secrets ve generated outputs git dışında yetkili volume altında durur. Config'de pII örnekleri yer almaz. Bu dizinler henüz oluşturulmuş değildir; 14. doküman ve mevcut repo denetimi sonrası implementasyon.

## 5. Frontend mimarisi

- Tek React SPA; rol bazlı route ve layout: /student, /commission, /admin, /evaluation (önerilen). Yetki API tarafında zorunlu; route guard UX'tir.
- Vite development proxy ve production same-origin static hosting; cookie credentials konfigürasyonu. UI görsel sisteminin ayrıntıları 11-UI-UX-SPECIFICATION.md.
- REST API typed client; API response DTO ve error schema OpenAPI contract'tan generate edilebilir; TypeScript type'ı runtime auth/validation yerine geçmez.
- TanStack Query ile query cache, invalidation, polling; durumlar server source of truth. Lokal React state form input ve transient UI için. Redux ihtiyacı henüz yok.
- Document viewer server-authorized file stream/sanitized raster; untrusted PDF active content, signed URL ve cross-origin sızıntı riskleri security tasarımında ele alınır.
- Yükleme/durum/denetim ilerlemesi; karar, gerekçe, kanıt, rule version ve revision görünür. UI PASS/FAIL'i başvuru durumu gibi göstermez. PARTIAL/NEEDS_REVIEW/ERROR da görünür.
- Stale review'da UI güncel belgeyi yeniden yükler, API optimistic concurrency ile reddeder. Hata akışında kullanıcı eski kararı tekrar gönderemez.
- Türkçe, klavye kullanımı, erişilebilir status labels (sadece renkle anlam verme), responsive portal. Gerçek kurum entegrasyonları/auth iş akışları beklenir.

## 6. Veri ve transaction mimarisi

PostgreSQL tek canonical DB; metadata ve ilişkiler, state history, manifests, jobs/leases, reference labels ve rule results. Belge binary DB'de değil, private file store'da. JSONB, opaque extraction payload/parametre gibi gerçekten değişken metadata için sınırlı kullanılabilir; öğrenci ve başvuru ilişkileri typed relational.

### Transaction sınırları

| Operasyon | Atomic sınır ve recovery |
|---|---|
| Başvuru komutu | application aggregate version compare-and-set + state history + gerekirse outbox/job aynı DB transaction. |
| Upload | API stream'i temp file'a alır (boyut/hash), güvenli parser kontrolü; final private key'e atomic rename aynı filesystem üzerinde, ardından revision metadata AVAILABLE transaction. DB commit olmazsa dosya orphan olarak temizlenebilir; DB ile filesystem tek ACID işlem değildir. Temp/receipt durumu ve reconciliation kullan. |
| Audit request | Immutable revision ve pack/takvim/model config snapshot + AuditRun + Job aynı transaction. Idempotency unique constraint. |
| Job claim | Kısa transaction; satırı lock/claim, attempt/fencing token/lease; DB lock inference süresince tutulmaz. |
| Audit finalization | Result satırları ve run terminal status; beklenen lease/fencing token ve run version kontrolü. Duplicate retry aynı nihai sonucu ikinci kez yazamaz. |
| Review + decision | Yetkili review oluşturulup application version/latest revision snapshot doğrulanır; karar ve status history birlikte (aynı DB command transaction veya doğrulanmış idempotent command). |
| Evaluation | Immutable dataset/label set/run refs pin edilir; metrikler ayrı, operational state'e yazmaz. |

Dosya private key örneği `documents/{opaque_document_id}/{opaque_revision_id}/original.pdf`; kullanıcı filename path olarak kullanılmaz. Dosya adı sanitize; no public path; file_ref yalnız autorizasyon sonrası service tarafından çözülür. PDF/Evidence hash veya ID authentication değildir. Silme/retention kararı Q-08; referans bütünlüğü için gerekiyorsa metadata tombstone, içerik imha politikasıyla birlikte. Backup DB + file vault tutarlı snapshot/manifest; restore doğrulaması ve orphan reconciliation gerekir.

## 7. Asenkron işleme — durable job contract

API request içinde VLM/OCR çalıştırılmaz. Job durumları audit run statüsünden ayrıdır. Başlangıçta DB job tablosu ek RabbitMQ/Redis ops maliyetini önler. PostgreSQL SKIP LOCKED queue pattern için uygun bir olanak sağlar [R2]; general-purpose read consistency için kullanılmaz. Worker'lar claim lease'i edinir, heartbeat ile yeniler. CPU profilde concurrency=1 başlangıç hipotezi; GPU profilde benchmark.

Önerilen job alanları:
```text
job_id, job_type, audit_run_id, request_key, state,
priority, available_at, attempt, max_attempts,
lease_owner, lease_until, fencing_token,
last_error_code, created_at, updated_at
```
State: QUEUED → RUNNING → SUCCEEDED | RETRY_SCHEDULED | DEAD | CANCELLED. Retry yalnız transient hata (timeout, geçici local runtime erişimi), bounded exponential backoff + jitter; malformed PDF/şema mismatch ve izin reddi için sonsuz retry yok. max_attempts ve timeout config; benchmark/ops kapısı T. Dead jobs yetkili operatöre görünür; manual re-audit yeni RunId ve açık kullanıcı niyetiyle.

```mermaid
sequenceDiagram
  participant U as Browser
  participant A as API
  participant D as DB
  participant W as Worker
  participant M as Local VLM
  U->>A: Request audit (idempotency key)
  A->>D: transaction: AuditRun + Job
  A-->>U: HTTP 202 + run_id / status resource
  W->>D: claim job + fencing token (short tx)
  W->>W: parse / render / OCR / rules
  W->>M: scoped visual extraction/evaluation
  M-->>W: untrusted structured output
  W->>W: schema + semantic validation
  W->>D: conditional finalize + results (short tx)
  U->>A: GET run status / results
  A-->>U: audited revision + disposition + reasons
```

Idempotence: client request key tüm payload kapsamı/revision/pack/config için eşleşmeli, farklı girdiyle aynı anahtar conflict. Worker retry aynı audit run + rule version için unique result, lease fencing stale writer'ı engeller. Exactly-once network execution iddia edilmez; at-least-once processing + idempotent effects. Heartbeat veya runtime crash lease expiry sonrası yeniden claim; run durumunun tamamlanamaması explicit PARTIAL/FAILED. İptal safety: terminal state + fencing; eski worker yeni sonucu finalize edemez. Ölçümler iş kuyruğu bekleme ve işleme süresini ayrı tutar.

## 8. AI Document Intelligence mimarisi (06/07'ye giriş)

```mermaid
flowchart TD
  F["Authorized immutable PDF revision"]
  S["Safety checks + PDF structural inspect"]
  X["PDF text / form fields + raster rendering"]
  R["Document type & template evidence"]
  Q{"Compatible rule pack?"}
  E["Field extraction: visual VLM + PDF/OCR evidence"]
  N["Normalize observations / schema & semantic validation"]
  K["18 K: deterministic validators"]
  V["4 V: local VLM evaluation"]
  H["3 H: VLM + PDF forensics"]
  G["Aggregate rule results / evidence / dispositions"]
  O["Review pending / authorized report"]
  F --> S --> X --> R --> Q
  Q -->|no / conflict| O
  Q -->|yes| E --> N
  N --> K --> G
  N --> V --> G
  N --> H --> G
  G --> O
```

Diyagram bir EK-1 normal akışı. M0 tip tespiti 4 V grubundadır; ayrı type gate kararı olarak çalıştırılıp aynı BR-EK1-000 sonucu reuse edilir, ikinci kez sayılmaz. Tutarlı EK-1A yaz benchmark dışı; çelişen EK-1/Dönem İçi ibaresi M0 FAIL ve kalan maddelerin çalıştırılması Q-06. Bilinmeyen tip/eksik pack manuel inceleme (SRS FR-027).

### Extraction ve karar ayrımı

1. Ön işleme: orijinal PDF hash'i korunur; text layer, form field, page geometry, object structure, renderer output alınır. Raster resize/deskew/ROI türetilmiş artifact; orijinali overwrite etme.
2. Belge türü/şablon tespiti: source evidence, declared vs observed; metadata uyuşmama SRS M0/M25.
3. Alan çıkarımı: S1 "model alandaki değeri okur" koşulu için yerel VLM extraction benchmark'ta kullanılmalı; PDF metni ve OCR destekleyici tercihtir. OCR-only baseline karşılaştırma yöntemi olabilir ama S1 hedef yöntemi yerine sessiz geçiş yapmaz.
4. Gözlem: raw/protected value ref + normalized value + PRESENT/MISSING/UNREADABLE/CONFLICT + evidence. Boş alan, okunamayan alan, çelişen OCR ve VLM ayrılır. Model boş alanı tahminle dolduramaz; profile/DB'deki değer form içeriği gibi kullanılamaz.
5. Rule runner: kural sürümü, dependency resolution, input availability. Deterministic validators saf fonksiyon ve fixture; VLM prompt scoped field/ROI; hybrid rule visual signal + structural signal + yetkili corpus duplicate check. Signature authenticity mutlak kanıt değildir.
6. Output: DECIDED PASS/FAIL + gerekçe/kanıt; NOT_APPLICABLE/NEEDS_REVIEW/ERROR/NOT_EVALUATED ayrı. Schema validation, semantic rules, evidence region/correlation doğrulaması; eksik kanıta otomatik PASS yok. Modelin beyan ettiği confidence kalibre edilmiş olasılık sanılmaz.
7. Persist: Run snapshot document hash, upload/eval date, calendar/pack/template + model/runtime/prompt/extraction/preprocessing config, seed/sampling, asset checksums, duration/error. Deterministik veriler için tekrar üretim; probabilistic inference bit düzeyinde determinism garanti değil.

Model çalıştırma sırasında internet, tool calling, agent autonomy, dosya sistemi taraması, arbitrary shell/SQL, tool plugins/MCP yok. PDF içindeki talimatlar untrusted content; sistem prompt/kural politikasını değiştiremez. Model yalnız strukturize aday alan/kanıt ve kural kararı üretir; uygulama kararlarını yazmaz.

### PDF forensic karar sınırları
- PDF image/XObject, inline image, annotation ve sayfa içerik dönüşümleri incelenir; image varlığı tek başına sahte kaşe değildir. Tarama PDF'si tüm sayfayı tek embedded image olarak içerebilir.
- Form bölgesindeki ayrı image placement, görüntü sınır/resolution/background göstergeleri ve exact duplicate hash kontrollü kanıtlardır. Benzer logo/standart kaşe formu false positive doğurabilir. Dönüşüm/crop/hash eşleşmeme tek başına “yapıştırılmamış” kanıtı değildir.
- Duplicate tarama yalnız yetkili corpus içinde; corpus sürümü ve coverage kaydı. Corpus yokluğu/izin yokluğu “hiç tekrar yok” iddiasına dönüşmez.
- Görsel ıslaklık göstergeleri fiziksel ink/pressure kesinliği sağlamaz; kanıt yetersizse human review. Kimlik checksum gerçek kişi doğrulaması değildir.

### Kural kayıt sistemi (versioned config + tested validators)
Repository config rule packs manifest + approved DB revision yayımlama akışı. Declarative parameters (student no, date policy, thresholds, template ref, dependency names) whitelist edilmiş validator_key ile bağlanır. Admin yeni M gizlice arbitrary executable Python/script/prompt ekleyemez. Yeni domain rule tipi kod, fixture, review ve package release gerektirir; koşul parametresi doğrulaması ayrı. M23 iptal ve M24 birleşmiş; M0–22/25/26 active pack v1. Rule id ve version ayrı, effective policy per application/document; historical audit immutable, explicit re-audit. Q-02/06 çözülene kadar effective-date migration policy öneri. Yeni paketin testleri fail olursa active pointer değişmez. Rollback önceki approved pack'e yönlendirir, eski/yeni run sonuçlarını silmez.

## 9. Local AI runtime ve hardware spike

### Aday model tablosu (öneri; 26.12.2026 erişimindeki resmi model kartları)

| Aday | Kullanım hipotezi | Bilinen/ölçülecek |
|---|---|---|
| Qwen3-VL-2B-Instruct | CPU/az RAM ile başlangıç aday | Resmi 2B multimodal model [R7]; exact quantization, projector, Türkçe metin/el yazısı, latency ölç. |
| Qwen3-VL-4B-Instruct | CPU güçlü veya GPU ile doğruluk karşılaştırması | Resmi 4B multimodal model [R8]; size/quality trade-off. |
| Qwen2.5-VL-3B-Instruct | Farklı nesil, extraction baseline | Model kartında görsel metin/layout görevleri [R9]; kapalı veri corpus'ta performans bilinmiyor. |
| Qwen2.5-VL-7B-Instruct | GPU/kuvvetli CPU doğruluk karşılaştırması | Resmi model kartı [R10]; daha büyük parametre bütçesi, maliyet/latency test. |
| OCR-only (Tesseract tur+eng) | Kontrollü ablation/baseline ve destek | Yerel Türkçe veri [R5]; imza/kaşe/semantik karar için tek başına yeterli kabul edilmez. |

Bu adaylar son çıkan veya en iyi model olarak sunulmaz. Qwen3-VL 2B/4B model kartları Apache-2.0 etiketi taşır; kullanılan quantized checkpoint, runtime ve projector artefaktlarının lisans/dağıtım koşulları ayrıca kontrol edilir. llama.cpp multimodal runtime ve yerel server arayüzü belgelenmiştir [R6]; her model ve quantization için exact backend support/fidelity fixture testi zorunlu. Transformers alternatifi, özellikle GPU veya GGUF uyumsuzluk halinde. Model runtime seçimi hardware spike gate, ön koşul OS/ISA/driver. Uzak model API'ye failover yasak; local fallback ayrı profil ve audit provenance.

### Ağırlık hesabı — kapasite garantisi değil

Yaklaşık ideal 4-bit ağırlık teorisi: params × 4/8 byte. Örneğin 2B ≈ 1 GB, 4B ≈ 2 GB, 7B ≈ 3.5 GB salt ideal ağırlık; vision encoder/projector, quant metadata, KV cache, prefill/image resolution, model runtime, OCR/DB/OS, temporary buffers ve concurrency **dahil değildir**. Gerçek RAM/VRAM çok daha yüksek olabilir. Ölçüm yapılmadan modelin 8/16 GB RAM içinde çalışacağını garanti etmiyoruz.

| Deployment profili | Önerilen hedef/donanım hipotezi | İlk davranış |
|---|---|---|
| dev-test | Düşük kaynaklı laptop veya CI | Synthetic fixtures, model stub açıkça MOCK; deterministik validator/API/UI geliştirme. Ödev AI kabulü değildir. |
| local-cpu | Hedef öğrenci bilgisayarı, ör. 16 GB RAM sınıfı *hipotez* | 2B/3B quantized aday; model concurrency 1; image ROI kontrollü; deadline yoksa benchmark. |
| local-gpu | GPU destekli makine | 2B/4B/7B adaylar uygun VRAM/driver ile; concurrency benchmark. |
| campus-server | CPU/GPU kurumsal sunucu | Private API/DB/worker/storage, kapasiteye göre worker replica; egress deny. |

Nihai hedef bilgisayarda CPU modeli kullanılamıyorsa demo profiler'ın daha büyük model/GPUya aktarımı kullanıcı/hoca onayıyla planlanır. Stub ile geçer demo diye sunulmaz. İşlem süresi ve bellek eşikleri Q-05/Q-09, benchmark sonuçları ve kabul kriterleriyle belirlenir.

### Ölçüm planı (geliştirme gate'i, eşikler onay bekler)

- Donanım/OS/kernel/runtime/driver, model hash/quantization/multimodal adapter, package lock, render DPI/crop/size limit, prompts, config, seed, context sınırı ve job concurrency kaydedilir.
- 3 kategori: clean born-digital, scanned, el yazısı/düşük kalite (izinli veya synthetic). M19–22 için ayrı zor örnekler. VLM ve OCR field extraction exact/normalized accuracy; 25 madde için class metrics.
- 1 warmup belge, ardından sabit benchmark manifest'i; cold start ve warm p50/p95, peak RAM/VRAM, wall time, OCR/render/extraction/evaluation per-stage, jobs/hour, coverage, timeout/error, CPU load. Küçük örneklemde p95 yalnız açıklayıcı; N raporlanır.
- S1 + S2 protocol: FAIL pozitif, reference eligibility ve coverage; ortak etikette inclusion bilinmiyorsa tam consensus filter iddiası yok. Synthetic/real ayrı, near-duplicate group split; holdout üzerinde prompt tune yok.
- Kabul: hedef makinede real local inference ile en az bir complete denetim, bütün 25 aktif maddenin yöntem/coverage kanıtı, kontrollü hata ve recovery; resmi final precision/recall/latency eşiği hoca ile belirlenir.
- Model/runtime değişikliği: aynı manifest version/regression, riskli false negative ve kural bazında farklar, resource budget; sonuç geçmiyorsa önceki pinned profile. Veri politikası izin vermeden gerçek corpus benchmark yok.

## 10. API yaklaşımı ve güvenli veri kontratları

REST + JSON + OpenAPI. /api/v1 namespace öneri; final endpoint/DTO 09-API-CONTRACTS.md. Upload multipart stream; file download auth check; idempotency ve aggregate concurrency için If-Match/version veya explicit field. HTTP 202 queue accepted, işin başarı/uygunluk garantisi değil. HTTP 409 stale/idempotency conflict, 403 scope, 422 validasyon, 413 boyut limiti, 429 throttling; hata response güvenli reason_code/correlation_id, raw exception/PDF/PII yok.

Örnek resource outline (isimler P):
```text
POST /api/v1/applications
POST /api/v1/applications/{id}/submit
POST /api/v1/applications/{id}/documents
POST /api/v1/document-revisions/{id}/audits
GET  /api/v1/audits/{run_id}
GET  /api/v1/audits/{run_id}/results
POST /api/v1/applications/{id}/reviews
POST /api/v1/applications/{id}/reviews/{review_id}/apply
POST /api/v1/label-sets
POST /api/v1/evaluations
```
Her domain komutunda server authorization; role ve resource scope, revision/run access; R/W audit kayıtları; frontend route veya local ağ güvenliği tek yetki kontrolü değildir. API status ve SSE/polling arasında aynı source of truth. Auth: local account/session cookie HttpOnly/SameSite ve production HTTPS Secure; local plain localhost dev yalnız sentetik, gerçek veri policy kararıyla TLS/protected runtime. CSRF token/origin kontrolü ve session rotation/invalidation, rate limits; default admin password repo'da yok. Kimlik sağlayıcı/role matrisi Q-02 (kurumda SSO gerekirse entegrasyon kararı).

## 11. Trust boundary, PII ve güvenlik tasarımı

| Sınır | Tehdit | Kontrol / doğrulama |
|---|---|---|
| Browser → API | Broken access control, CSRF, XSS | Server role + resource scope; anti-CSRF, sanitize output, CSP, negative tests |
| API → Private storage | Path traversal, ID enumeration, public blobs | Opaque file keys, authorization every read, bounded size, safe filename, no public URL |
| Private PDF → parser | malformed PDF, embedded JS, zip/image bomb, malicious resources | Subprocess/container isolation, no execution/network, resource limit, timeout, quarantine, dependency updates |
| Worker → VLM | Prompt injection, unsupported/hallucinated output | No tools/network, bounded prompt/context, schema/semantic validation, evidence checks, abstain |
| Config → rule runner | Arbitrary code injection, unauthorized rule changes | Whitelist keys, version/publish privilege, tests + change audit |
| Dataset ↔ research | PII leakage, split contamination | Data classification/provenance, isolated dataset permissions, synthetic-only CI, group split; unknown consent blocked |
| DB/file vault → backup | PII exposure or partial backup | Encryption/access control decision, protected snapshots, restore tests, retention policy |
| Process → telemetry | Raw PII and document leakage | Redaction, allowlisted fields, no raw prompt/images/identity in standard logs |
| Server → outside network | Unauthorized model/data upload | Runtime egress deny + explicit network test; local model weights staged separately; no cloud fallbacks/download during inference |

Eğitim/ödev geliştirme sentetik; gerçek PDF verilirse seçilmiş erişim/anonimleştirme/izole yaklaşım, kurumsal onay ve kişisel veri politikası olmadan ingest edilmez. S1 yerellik şartı hukuki uygunluğun tek başına kanıtı değildir. Q-08 çözülecek; gerçek veri policy ve saklama/yetki incelemesi gerekli. Şifreleme at rest/volume ve key management ortam bazlı tasarlanacak; local demo disk encryption otomatik varmış gibi kabul edilmez.

Home/research developer ortamında gerçek body, screenshot, corpus, gerçek log, dump veya erişim anahtarı GitHub, dış CI, AI coding assistant veya harici servislerle paylaşılmaz. Model artefaktları internetten kontrollü aşamada alınır; gerçek belgeyle inference sırasında ağ kapalı. Gereksiz analytics/CDN/fonts dışarıdan çağrılmaz.

## 12. Deployment ve operasyonel hazırlık

### Local CPU / ödev profili
- Compose base: postgres, backend api, worker, frontend/static entry; VLM runtime container veya host process (tek model instance).
- CPU-only profile override; tek worker concurrency ve thread budget; API/DB ayrı memory budget, ölçümle tuning. Model weights mount read-only. Host loopback erişim açıkça güvenli yapılandırılır; default public bind yok.
- Dev-only mock profile açıkça etiketli; production/demo gerçek inference gate mock'u başarısız sayar.
- PostgreSQL seed: yalnız synthetic demo account/test documents; migration idempotent tek process. Power-off sonrası jobs/volumes korunur; queued lease recovery.
- Offline kurulum: dependencies/images/model staged beforehand, lock/checksum manifests; same-origin build assetleri local; no runtime downloads.

### Campus server profili
- Aynı API/worker image ve domain schema; reverse proxy TLS, private DB, internal auth, backup. GPU worker ayrı hosta taşınırsa private endpoint, erişim kontrolü ve ortak vault adapter (on-prem object store / güvenli shared volume). Yerel disk path'i ağ üzerinden rastgele paylaşılmaz.
- Scale sırası: optimize crop/context/thread → uygun model/gpu → ölçülen concurrency/worker replica → storage/queue ayrıştırma. GPU başına resident model/capacity; VRAM contention benchmark; worker resource limit ve backpressure.
- Kubernetes, Kafka, Redis, vector DB, agent orchestration ilk kurulumda gerekmez. Ölçüm ve operasyon ihtiyacı kanıtlanırsa ADR ile ekle.
- Backup/restore: DB, file manifest, rule/template/calendar versions, model artifact identity, audit config; real PII için secure storage. RPO/RTO/expiry Q-08/09.
- Migrations: expand/contract; schema version compatibility; DB backup + rehearsal; rollback eski application image ve approved pack; destructive downgrade veri kaybettiriyorsa restore plan/onay. Pending job payload ve rule snapshot backward compatibility.

Örnek komut isimleri **henüz dosya uygulanmadı**:
```bash
# illustrative interface, exact compose files implemented later
docker compose -f deploy/compose.yml --profile cpu up -d
docker compose -f deploy/compose.yml --profile gpu up -d
```
Gerçek compose dosyaları, start/stop, model bootstrap, local runtime test, health checks, offline demo ve hardware detection 13-DEPLOYMENT-ARCHITECTURE.md ve implementation sırasında hazırlanacak.

## 13. Observability ve failure mode

| Metrik/iz | Neyi gösterir |
|---|---|
| API request count/latency/error, correlation_id | UI/API performans ve hata |
| jobs depth, oldest age, lease expiry, retry/dead | Kuyruk yükü ve recovery |
| stage duration: render/OCR/VLM/K/H, job wall time | Bottleneck ve CPU/GPU profili |
| model runtime availability; peak RAM/VRAM; OOM | Kaynak ve model hatası |
| extraction invalid schema, disposition breakdown, evidence missing | AI pipeline kalite/coverage |
| rule pack/template/calendar refs; deployment/model hash | Reproducibility |
| authz deny, file/download audit, admin publish | Güvenlik izlenebilirliği |

Health endpoint liveness process; readiness DB+required dependencies; AI runtime readiness ayrı yetenek (degraded API çalışabilir; audit kuyruğu açıkça unavailable/queued policy). Model offline durumunda API'nin öğrenci portalını düşürmesi gerekmiyor; yeni audit kabulü/bounded queue davranışı kullanıcıya açık. Queue length cap ve upload limits konfigürasyon, başlangıç eşikleri benchmark. Error class separation: input invalid, OCR failure, VLM unavailable, JSON/semantic invalid, unsupported pack/calendar, forensic evidence insufficient, worker lease failure. Hiçbiri PASS olarak raporlanmaz. Manually escalated case yetkili komisyon kararıyla yürür; AI original immutable.

## 14. Test stratejisi ve mimari kabul kapıları

| ID | Test/kanıt | İlgili SRS/Domain |
|---|---|---|
| ARCH-T01 | Temiz tek bilgisayar ortamında local build + gerçek VLM smoke + 25 kural pipeline; fixture form. | FR-008, NFR-001/002, INV-08 |
| ARCH-T02 | Job claim concurrency, worker kill/lease expiry, retry/dedup, stale fencing. | NFR-008, INV-09, DOM-T03 |
| ARCH-T03 | PDF upload crash/rollback, orphan cleanup, hash/revision integrity, stale review. | FR-006,013, NFR-007, INV-03/15 |
| ARCH-T04 | Yetkisiz user/document/result/download, role change/revoke, CSRF, login rate protection. | FR-002, NFR-003/004, INV-02 |
| ARCH-T05 | PDF malicious/invalid/oversized/timeout fixtures; process isolation. | NFR-005, DOM-T07 |
| ARCH-T06 | Prompt injection, malformed model response, no tool/egress, no artificial PASS. | NFR-001/006/014, INV-10/21 |
| ARCH-T07 | Local runtime disabled/missing model, GPU OOM, fake mock disabled real-demo gate. | NFR-002/010/014 |
| ARCH-T08 | Pack v2 publish + v1 audit read + rollback; unavailable calendar/type. | FR-015/021/027, NFR-009, INV-06/07/13 |
| ARCH-T09 | Dataset split, real/synthetic separate, shared-label inclusion unknown, recovery of metric report. | FR-022/023/025, INV-17/18 |
| ARCH-T10 | Egress check with offline inference, telemetry redaction, unauthorized evidence/data access. | NFR-001/004/012, INV-19/20 |
| ARCH-T11 | Restore DB/file vault manifest + migration compatibility; references consistent. | NFR-007/013 |
| ARCH-T12 | Full lifecycle demo, role portals and update guards; no AI auto approval; additional packs complete. | FR-001/009/010/014/019, INV-16/22 |

Testler taslak ve yürütülmemiştir. S1 25 kural fixtures ayrıca SRS TS-01. Pipeline acceptance değil yalnız mock tests değil; local inference, secure environment, gerçek reference labels (varsa izinli), coverage raporu ve full lifecycle gerekli. G0–G5 teslim kapıları Charter ile uyumlu; G2 EK-1 vertical slice ödev bitişi değil.

## 15. Context → teknik modül ve izlenebilirlik

| Domain | Backend module | Teknik bağımlılık | FR grubu |
|---|---|---|---|
| BC-01 Identity & Access | identity | session, DB role/scope, password hash | FR-002 |
| BC-02 Registry | registry | DB, snapshot mapping | FR-003,004 |
| BC-03 Lifecycle | internship | transaction, FSM/policy, calendar service | FR-001,005,013,015–019 |
| BC-04 Document Management | documents | file vault, safe ingest, catalog | FR-006,007,009,010,018,027 |
| BC-05 Intelligence & Rules | intelligence | extraction/inference/PDF ports, DB job | FR-007–012,015,021,024,027 |
| BC-06 Commission | commission | review transaction + revision guard | FR-013,014,019,026 |
| BC-07 Research | evaluation | dataset manifest, label, metrics | FR-022,023,025,026 |
| BC-08 Operations | operations | safe logs/audit/events, notification, projections | FR-020,024 |

NFR map: 001 local/egress (§3,8,11,12); 002 profiles (§9,12); 003–005 auth/storage/safety (§6,10,11); 006 untrusted model (§8,11); 007–009 snapshot/job/config (§6–8); 010 benchmark (§9,13); 011 UI (§5); 012 telemetry (§13); 013 restore (§12); 014 human/abstain (§8,13). Fiziksel tablo şeması 05'te; endpoint detail 09'da; resmi state guard 04'te; kural ID/kriter SRS'de. Bu belgenin scope'u architecture, diğer belgelerin ownership'ini tekrar yazmaz.

## 16. Açık konular ve risk kaydı

| Risk/Q | Mitigation / karar sahibi |
|---|---|
| Q-01/02: EK-1A ve diğer resmi akış/belgeler eksik | Type registry + unknown fail-closed; hoca doğrulaması. G3 bloke; mevcut kaynak dışına kural uydurma yok. |
| Q-03/04: ortak etiket, gerçek dataset/izin | Versioned label provenance, synthetic first; hoca inclusion flag; gerçek başarı iddiası yok. |
| Q-05: demo laptop OS/RAM/GPU ve latency | Spike, CPU-first aday, native inference alternatif; hedef bilgisayar bilgisi kullanıcı. |
| Q-06: takvim/istisnalar/M0 downstream | Policy/versioned calendar, unknown/manual review; hoca validator accept testinden önce. |
| Q-07: stack/model onayı | Bu ADR'lere kullanıcı feedback; model exact runtime+checkpoint benchmark; sürümler lock. |
| Q-08: gerçek veri saklama/izin | Seçenek A/B/C/D henüz seçilmedi; permission gate. Kurumsal yetki ve review. |
| Q-09: ödev tarihi, kabul ve harici entegrasyon | Hoca/kullanıcı; production garantisi ve numeric threshold tanımlanmamış. |
| PDF/kaşe false negative | Evidence provenance, human review, riskli H rule ayrı skor; fiziksel özgünlük iddia etme. |
| Queue/storage migration | Idempotency, lease, restore/migration rehearsal, single writer; gerekirse broker/storage adapter. |

## 17. Definition of Done — bu doküman ve sonraki iş

- [x] 8 domain teknik modüle bağlandı; dependency ve trust boundary tasarlandı.
- [x] Başlangıç stack'i, alternatifler, 14 ADR, model benchmark gate ve iki deployment aşaması tanımlandı.
- [x] Job consistency, storage recovery, AI error/abstention, privacy, observability ve test senaryoları tanımlandı.
- [ ] Kullanıcı stack/ADR önerisini kabul eder ya da değişiklik ister.
- [ ] Hedef bilgisayar ve runtime spike; exact models, versions/digests ve benchmark eşikleri.
- [ ] Resmi workflow, diğer belge kuralları, veri erişim/retention politikası.
- [ ] Repository keşfi ve kod implementasyonu, güvenlik/entegrasyon/restore testleri.

Sonraki çıktı 04-INTERNSHIP-WORKFLOW.md: başvuru, belge denetimi, revizyon, komisyon/idari durumlar ve staj kapanışı state machines; actor/guard/command, hata ve re-entry, resmi doğrulama bekleyen geçişler. Ardından 05 veritabanı, 06 AI pipeline ve 07 dynamic rules.

## 18. Teknik referanslar (resmî kaynaklar, erişim 26.12.2026)

Bu kaynaklar ürün/model yeteneklerini destekler; staj PDF'lerinde ölçülmüş başarı sağlamaz. Kullanılacak gerçek sürüm/link/commit/hash daha sonra lockfile ve model manifestinde sabitlenir.
- [R1] FastAPI — Background Tasks, ağır işler için bağımsız worker/queue alternatifleri: https://fastapi.tiangolo.com/tutorial/background-tasks/
- [R2] PostgreSQL — SELECT locking clause, SKIP LOCKED queue-like tables ve tutarlılık sınırı: https://www.postgresql.org/docs/current/sql-select.html
- [R3] pypdf — Extract Images, PDF sayfa ve annotation görselleri: https://pypdf.readthedocs.io/en/stable/user/extract-images.html
- [R4] pypdfium2 — README, PDF rendering ve dağıtım lisansı bileşenleri: https://github.com/pypdfium2-team/pypdfium2/blob/main/README.md
- [R5] Tesseract — language Data Files, tur Türkçe: https://github.com/tesseract-ocr/tessdoc/blob/main/Data-Files.md
- [R6] llama.cpp — multimodal/libmtmd ve local server: https://github.com/ggml-org/llama.cpp/blob/master/docs/multimodal.md
- [R7] Qwen3-VL-2B-Instruct resmî model kartı: https://huggingface.co/Qwen/Qwen3-VL-2B-Instruct
- [R8] Qwen3-VL-4B-Instruct resmî model kartı: https://huggingface.co/Qwen/Qwen3-VL-4B-Instruct
- [R9] Qwen2.5-VL-3B-Instruct resmî model kartı: https://huggingface.co/Qwen/Qwen2.5-VL-3B-Instruct
- [R10] Qwen2.5-VL-7B-Instruct resmî model kartı: https://huggingface.co/Qwen/Qwen2.5-VL-7B-Instruct
