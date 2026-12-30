# Implementation Status

Bu dosya, dokümantasyon ilerlemesinden ayrı olarak **gerçek kod/altyapı**
ilerlemesini izler. Durumlar: TODO / IN_PROGRESS / BLOCKED / DONE / PARTIAL.
Son güncelleme: 2026-12-30 (TASK-010: `frontend/` fiilen oluşturuldu ve gate'e
bağlandı; `docs/DESIGN.md` repoya alındı).

> **Kayıt düzeltmesi (2026-12-30).** Bu dosyanın ve `CHANGELOG.md`'nin önceki
> sürümleri TASK-010'u ve "DESIGN §4/6/10" atıflarını, çalışma ağacında
> `frontend/` dizini ve bir DESIGN dokümanı **yokken** anlatıyordu. Tutarsızlık
> giderildi: tasarım sözleşmesi `docs/DESIGN.md` olarak eklendi ve frontend
> dilimi gerçekten uygulandı. Aşağıdaki test sayıları fiilen çalıştırılmıştır.

## Görevler

| Görev | Durum | Kapsam | Test / kanıt | Açık (Q) |
|---|---|---|---|---|
| TASK-001 Bootstrap | DONE | Repo iskeleti, AGENTS/standard kanonik yerleşim, FastAPI + `/health`, smoke test, `scripts/gate.py`, `.gitignore`/`.env.example`, README, ADR/CHANGELOG/worklog | Smoke test ve `gate.py --quick` gerçekten çalıştırıldı (bkz. teslim raporu) | - |
| TASK-002 deterministik K kuralları (slice-1 + slice-2) | DONE | Typed sözleşme (ObservationState/Disposition/Decision/RuleCandidate) + 11 saf K validator (M1/M2/M3/M4/M5/M6/M11/M12/M13/M14/M16) + versiyonlu reason katalogu + normalizasyon; `backend/app/modules/intelligence/rules/` altına entegre | `gate.py --quick` + full yeşil; 134 kural testi + 1 health = 135 pytest PASS; mypy --strict temiz | Q-06 (M4 reason önceliği, tarih/E-H/telefon uç durumları) |
| TASK-003 slice-3a iletişim + isim K kuralları | DONE | M7/M8/M15/M17/M18 saf K validator (`BR-EK1-007/008/015/017/018`) + `generic_phone`/dahili/unvan normalizasyonu + S1 kaşe istisnası (docs/07 §8.1, tipli `StampContactEvidence`) | `gate.py --quick` + full yeşil; 188 pytest (187 kural + 1 health) PASS; mypy --strict 30 dosya temiz | Q-06 (M15 unvan listesi, M18 dahili formatı, kaşe-malformed iletişim) |
| TASK-003 slice-3b takvim K kuralları | DONE | M21 upload deadline (`BR-EK1-021`) + M26 workday (`BR-EK1-026`); `PinnedContext.uploaded_date` + pinli `CalendarSnapshot` (`calendars/snapshot.py`, S1 pencereleri + tatiller + `count_workdays`) | `gate.py` full yeşil; 214 pytest PASS; mypy --strict 34 dosya temiz; §8.3 örnek sayıları (20/25/19) testle doğrulandı | Q-06 (yarım gün, 2027 bitiş, tatil completeness); 2027 üst sınır → REVIEW |
| TASK-004 slice-4a MOCK audit pipeline | DONE | 25 aktif kural manifesti (`manifest.py`, 18 K/4 V/3 H) + `Ek1Document` MOCK gözlem sözleşmesi + `run_k_audit` → 25 satırlık makine ledger'ı (18 K karar, 7 V/H NOT_EVALUATED); `k_not_evaluated` yardımcısı | `gate.py` full yeşil; 225 pytest PASS; mypy --strict 38 dosya; RE-X01 (25=18/4/3) + geçerli belgede 18 K PASS testle doğrulandı | Q-05/Q-07 (V/H bloke) |
| TASK-004 slice-4b evaluation metrics | DONE | §8 join/denominator (`join.py`: expected/label/prediction LEFT JOIN, pair-state muhasebesi) + §9 confusion/coverage (`metrics.py`: FAIL=pozitif, sıfır paydada N/A) + ledger adapter | `gate.py` full yeşil; 230 pytest; §9.2 worked example (EV-T14: 100→80→60, acc %83.33, coverage %75, lower-bound 20/35) + EV-T13 (sıfır payda N/A) + uçtan uca ledger skorlama testle doğrulandı | Q-03/Q-04/Q-08 (gerçek referans etiket seti) |
| TASK-004 slice-4c thin API/persistence | DONE | Katmanlı audit yüzeyi (`app/api/v1/audits.py` + `modules/intelligence/application` use case/port + `adapters` in-memory repo & MOCK fixture); `POST /api/v1/audits` (idempotent, request_key), `GET /audits/{run_id}`, `GET /audits/{run_id}/results`; immutable `AuditRun` (makine sonucu, insan kararı yok), run status PARTIAL (V/H NOT_EVALUATED) | `gate.py` full yeşil; 244 pytest; mypy --strict 51 dosya; HTTP sözleşmesi (201/200 idempotent, 404, 25 satır manifest sırası, defect→FAIL) testle doğrulandı | **Auth (BC-01) yok - dev-only**; PostgreSQL/worker (ADR-003/004) ertelendi; gerçek upload/extraction (BC-04) ayrı dilim |
| TASK-004 slice-4d reference-label + oracle | DONE | `evaluation/reference.py` (§6.2 CSV + doğrulama) + `evaluation/oracle.py` (bağımsız sentetik oracle, validator çağırmaz) + `ConsensusProvenance`; Q-08 → ADR-0002 (Strateji D) | `gate.py` full yeşil; 252 pytest; CSV round-trip + uçtan uca skorlama doğrulandı | B/C gerçek veri BLOCKED (ADR-0002) |
| TASK-004 slice-4e SQLAlchemy audit repository | DONE | `adapters/sql/` (reduced `audit_runs`+`audit_rule_results` şema + `SqlAlchemyAuditRepository`); `create_app(audit_repository=...)` enjekte edilebilir; lossless round-trip | `gate.py` full yeşil; 259 pytest; in-memory SQLite ile round-trip + idempotent + API-üzerinden kalıcılık doğrulandı | psycopg + Alembic + canlı Postgres (ARCH-T11) ertelendi; cross-context FK yok |
| TASK-004 slice-4f PostgreSQL deploy | DONE | `IIMS_DATABASE_URL` (config, env-only) + `adapters/sql/engine.py` `build_engine` (tembel, `pool_pre_ping`) + `create_app` opt-in (URL set -> SQLAlchemy repo, yoksa in-memory; şema yaratmaz); `backend/alembic/` tek head `0001_initial_audit` (`tables.py` birebir); opsiyonel `postgres` extra (psycopg[binary] + alembic); `.env.example` DB bölümü | `gate.py --quick` yeşil; 299 pytest PASS + 1 SKIPPED; mypy --strict temiz; `test_alembic_migration.py` upgrade/downgrade SQLite'ta GERÇEKTEN koşar + şema=metadata | **Gerçek PostgreSQL smoke KOŞULMADI** (opt-in `IIMS_TEST_DATABASE_URL`); JSONB/native tip + `UNIQUE(revision_id,...)` + havuz/lifecycle ertelendi (ADR-0004) |
| TASK-005 sentetik dataset generator (gözlem-katmanı) | PARTIAL | `backend/research/generators/ek1_synth/` (model/scenarios/builders/profiles/oracle/split/manifest/dataset/build); **18/18 K kuralı** için `Ek1Document` + `ReferenceLabel` + manifest; 48 belge (anchor + kural başına çoklu varyant), 18/18 FAIL desteği (36 satır), 11 kuralda AMBIGUOUS (17 satır); grup-bazlı parametrik baseline (farklı sahte kimlik/kurum); PDF/render + V/H + tarih çeşitlemesi ertelendi | `gate.py --quick` yeşil; 273 pytest; EV-T04 (seed determinizmi) + EV-T05 (oracle = validator, 2. hata yakalanır, coupling teyitli) + split grup bütünlüğü + CSV round-trip + perfect skorlama doğrulandı | PDF/V-H Q-05/Q-07 bloke; tarih çeşitlemesi + TypedDict + content-hash evrimi: ADR-0003 |
| TASK-006 evaluation rapor çıktısı (split-aware) | DONE | `backend/research/reporting/` (report/render/build_report): per-rule + micro confusion/coverage + reason-code kırılımı; split-aware (`evaluate_by_split` DEV/BENCHMARK/HOLDOUT + `label_support` 18x3 grid); CLI `results/ek1-synth-<seed>/` altına 6 dosya | `gate.py --quick` yeşil; 293 pytest; micro + her split fp/fn 0, coverage 1.0000 (kendi-tutarlı); tanımsız metrik NA/null | Grup bütünlüğü -> kural FAIL desteği tek split'te (ADR-0003 Karar 5); gerçek komisyon referans seti yok; V/H NOT_EVALUATED |
| TASK-007 kural-katmanlı replikasyon | DONE | Her şablon 3 bağımsız gruba kopyalanır (`REPLICAS_PER_TEMPLATE`, replika başına ayrı profil -> farklı content-hash); `assign_splits_stratified` her replikayı deterministik olarak ayrı split'e koyar (grup bütünlüğü korunur). 48 -> 144 belge; her kuralın FAIL desteği her split'te garanti | `gate.py --quick` yeşil; 294 pytest; `test_every_rule_has_fail_support_in_every_split`; EV-T05 144 belgede yeşil; split 48/48/48 | Oran 50/25/25 yerine eşit üçte bir (ADR-0003 Karar 5 kabul edilen ödünleşim) |
| TASK-008 tarih penceresi çeşitlemesi | DONE | `profiles.py` `DateWindow` + `VALID_WINDOWS` (3 elle-doğrulanmış 2026 penceresi, hepsi tam 20 işgünü) + `window_for_group`; builders pencereyi kullanır; M12/M21 grupları `_is_date_pinned` ile otomatik kanonik sabit | `gate.py --quick` yeşil; 298 pytest; `test_windows.py` her pencereyi all-PASS doğrular; EV-T05 144 belgede yeşil; 3 pencere de kullanılır (46/58/40) | Takvim mantığı generator'da yeniden yazılmadı (oracle bağımsızlığı); yeni pencere eklemek elle-doğrulama ister |
| TASK-010 frontend ilk dilim (Kampüs Rotası) | PARTIAL | `frontend/` React 19 + TS + Vite 7 + React Router 7 + TanStack Query 5 + Motion; `docs/DESIGN.md` tasarım sözleşmesi repoya alındı. Design tokens (`src/styles/tokens.css`, DESIGN §4/5/6/10; marka ve semantik renkler AYRI) + ortak bileşenler (AppShell/Button/StatusBadge/Card/Section+EmptyState/RouteLine/DocumentStack/VersionStack/StackedBars/Upload/SendRouteButton/AnimatedGradientText/DemoBanner) + 3 temsilî ekran (öğrenci/komisyon/yönetici). `src/mock/audit.ts` backend audit DTO'sunu birebir yansıtır (25 kural, 18 K/4 V/3 H, kanonik sıra, V/H NOT_EVALUATED); `src/mock/schematic.ts` gerçek PDF DEĞİL, açıkça şematik alan haritası. Tüm veri MOCK + DEMO işaretli; rol seçimi UX, auth yok (dev-only) | `npm run lint` (tsc -b) temiz; `vitest run` **24 test PASS**; `vite build` başarılı; `python scripts/gate.py` tam mod **PASS** (8 PASS / 1 NOT_CONFIGURED). Chromium ile 3 ekranın masaüstü+mobil render'ı gerçekten alındı, konsol hatası yok. Playwright E2E akış testi YOK | WCAG AA kontrast ölçümü, gerçek API bağlama, E2E, motion bütçesi açık |
| TASK-009+ VLM spike, workflow/auth, gerçek API bağlama | TODO | docs/04-06 ve kullanıcı kararlarına göre | - | Q-01..Q-09 |

## Bileşen hazırlığı

| Bileşen | Durum | Not |
|---|---|---|
| Backend API (liveness) | DONE | `GET /health` çalışıyor; readiness yok |
| Audit API (`/api/v1/audits`) | PARTIAL | POST (idempotent) + GET run/results; saklama enjekte edilebilir (in-memory varsayılan veya SQLAlchemy); **auth yok (dev-only)**, worker ve gerçek upload yok |
| Merkezi config | DONE | `app/core/config.py`; tek env okuma noktası |
| Kalite kapısı | DONE | `scripts/gate.py` quick/full; dürüst NOT_CONFIGURED |
| Backend readiness (DB) | NOT_CONFIGURED | PostgreSQL + bağımlılık kontrolü sonraki görev |
| Veritabanı + migration | PARTIAL | SQLAlchemy audit repository (`adapters/sql/`, indirgenmiş şema) SQLite ile test edildi; psycopg + Alembic + canlı Postgres ve cross-context FK'ler ertelendi (docs/05, ADR-003/014) |
| Durable worker / queue | NOT_CONFIGURED | docs/03 §7 |
| Kural motoru (25 EK-1) | PARTIAL | 18/18 K validator tamam (M1-M8, M11-M18, M21, M26) saf fonksiyon olarak entegre; kalan 4 V (M0/M9/M10/M25) + 3 H (M19/M20/M22) modları TODO (VLM/görsel katman gerektirir; docs/06, docs/07) |
| Audit pipeline (K) | PARTIAL | `audit/pipeline.py` MOCK gözlemlerden 25 satırlık ledger üretir (K karar + V/H NOT_EVALUATED); gerçek extractor/render yok; artık `AuditService` üzerinden API'ye bağlı |
| Evaluation metrics | PARTIAL | `evaluation/` join + confusion/coverage metrikleri (§8/§9); `research/reporting/` per-rule + micro rapor + reason-code kırılımı üretir, CLI `results/` CSV/JSON yazar (docs/08 §12). Gerçek komisyon referans etiket seti hâlâ yok (sentetik-oracle); V/H NOT_EVALUATED |
| OCR / VLM inference | NOT_CONFIGURED | docs/06; model seçimi BLOCKED (Q-05/Q-07) |
| Frontend SPA | PARTIAL | `frontend/` React 19+TS+Vite 7 (docs/03 §5). Ortak bileşenler + 3 temsilî ekran (TASK-010); tüm veri MOCK, auth yok, gerçek API bağlama yapılmadı. `tsc`/vitest/build yeşil ve gate'e bağlı; tarayıcı E2E yok |
| Kalite kapısı — frontend | DONE | `scripts/gate.py` tam modunda `frontend-typecheck` / `frontend-tests` / `frontend-build` gerçekten koşar; `node_modules` yoksa dürüstçe NOT_CONFIGURED |
| Sentetik dataset | PARTIAL | Gözlem-katmanı generator (`backend/research/generators/ek1_synth/`): 18/18 K kuralı için `Ek1Document` + reference CSV + manifest, grup-bazlı parametrik baseline + kural-katmanlı replikasyon + stratified split + tarih penceresi çeşitlemesi (144 belge; her kuralın FAIL desteği her split'te; 3 elle-doğrulanmış pencere). PDF/render + V/H görsel fixture ertelendi (Q-05/Q-07, ADR-0003) |

## Açık kararlar (özet)

- Q-05 hedef donanım, Q-07 stack/model onayı, Q-01/Q-02 resmi belge ve iş akışı.
  Ayrıntı: `docs/01-SCOPE-AND-REQUIREMENTS.md §11`.
- Q-08 veri politikası: bu dönem **Strateji D** (sentetik-önce + izinli gerçek
  sonra) olarak karara bağlandı - `docs/adr/ADR-0002-data-strategy.md`. Sentetik
  (A) bloke değil; gerçek/anonim veri (B/C) hoca + kurum yazılı izni gelene kadar
  BLOCKED.
- Frontend (TASK-010) yönetici stacked bar (dönem x kategori) GERÇEK raporlama
  sözleşmesine bağlı değil; bu sözleşme henüz netleşmedi (docs/09 yok). Şimdilik
  MOCK. Raporlama sözleşmesini/endpoint'ini tanımlayan görev netleştiğinde buraya
  yazmalı ki frontend mock yerine gerçeğe bağlansın.
