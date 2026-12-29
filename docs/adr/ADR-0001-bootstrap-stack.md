# ADR-0001 - Bootstrap teknoloji yığını ve minimal dikey dilim

| Alan | Değer |
|---|---|
| Durum | PROPOSED |
| Tarih | 2026-12-29 |
| Karar sahibi | Kullanıcı onayı bekliyor |
| İlgili kaynaklar | docs/03-SYSTEM-ARCHITECTURE.md (ADR-001..014), AGENTS.md M0 |

## Bağlam

TASK-001, boş bir depoyu (yalnızca `docs/`) yerelde çalıştırılabilir ve test
edilebilir bir başlangıç durumuna getirmeyi ister. `docs/03` modular monolith +
FastAPI + PostgreSQL + React/TS/Vite + DB tabanlı durable worker önerir, ancak
bunlar PROPOSED'tür ve stack/model/veri politikası kararları (Q-05, Q-07, Q-08)
açıktır.

## Karar

1. Backend dili ve çerçevesi olarak **Python + FastAPI** kullanılır; bu, AI/PDF
   ekosistemiyle aynı dildir ve typed DTO/OpenAPI sağlar (docs/03 ADR-002).
2. Bootstrap dilimi yalnızca **liveness** `GET /health` içerir ve PostgreSQL'e
   bağımlı değildir. Readiness (DB + bağımlılıklar) ayrı ve sonraya bırakılır
   (docs/03 §13).
3. Kalite kapısı **platformlar arası Python runner** (`scripts/gate.py`)
   olarak kurulur; POSIX `scripts/gate.sh` yalnızca ileride ince bir wrapper
   olabilir (companion §11).
4. Boş bounded-context klasörleri **oluşturulmaz**; mevcut yapı README'de
   anlatılır (YAGNI).

## Değerlendirilen alternatifler

- **Django REST Framework / Node-NestJS backend:** AI/PDF Python yığınından
  ayrışır; reddedildi (docs/03 ADR-002 ile tutarlı).
- **Health'i readiness olarak DB'ye bağlamak:** backend'in DB kurulmadan
  çalışmasını engellerdi; bootstrap'ın "yerelde çalışır" kabul kriterini bozardı.
- **`scripts/gate.sh` (bash) kanonik kapı:** Windows hedef makinede taşınabilir
  değil; Python runner seçildi.
- **Tüm 8 modül iskeletini şimdi açmak:** kullanılmayan soyutlama ve bakım
  yükü; TASK-002'de gerçek ihtiyaçla açılacak.

## Sonuçlar

- (+) Depo hemen çalışır/test edilir; gate dürüst durum raporlar.
- (+) Sonraki görevler (DB, worker, kural motoru, frontend) temiz eklenir.
- (-) Health şu an sistem hazırlığını kanıtlamaz; README ve endpoint bunu açıkça
  söyler.
- Geri alma: dilim küçük ve geriye dönük uyumlu; dosyalar silinerek geri alınır.

## Revizyon tetikleyicileri

- Kullanıcının stack onayı/değişikliği (Q-07).
- Hedef makine ve runtime spike (Q-05), veri politikası (Q-08).

## Açık kararlar

- Stack önerisi kullanıcı tarafından ACCEPTED olana kadar bu ADR PROPOSED kalır.
