# ADR-0005 - Workflow/auth omurgasi: reject-by-default komut motoru + DEMO yetkilendirme (TASK-011)

| Alan | Değer |
|---|---|
| Durum | ACCEPTED (kullanıcı kararı, 2026-12-30) |
| Tarih | 2026-12-30 |
| Karar sahibi | Kullanıcı (workflow/auth dilimi talebi + plan onayı) |
| İlgili kaynaklar | docs/04 (WF-001, PROPOSED); docs/02 §3 (BC-01/03/06), §7.1; sözleşme D4 kuralı; `.worklogs/devils-advocate.md` |

## Baglam

Audit katmani (makine sonucu) `AuditRun`'i bilincle insan karari olmadan tutuyordu;
auth/role/state kodu yoktu. Bu dilim, insan/surec tarafini (BC-03 Internship Lifecycle
+ BC-06 Commission Review) audit'ten ayri bir modulde acar. WF-001 PROPOSED ve resmi
politikanin cogu PENDING (Q-01..Q-09); doküman "Q satirlarini otomatik doldurma, DEMO
seed veya unavailable ile ilerle" diyor. Bu yuzden kurulan her sey DEMO, sentetik-only.

Kapsam kullanici onayiyla **minimal yetki+komut omurgasi** olarak secildi: tum 13
durum/16 gecis/20 guard degil, guvenlik ve ayrilik omurgasini kanitlayan en kucuk kesit.

## Kararlar

1. **Yeni modul, audit'ten ayri.** `app/modules/workflow/` (aggregate, komutlar, guard,
   gecis, komisyon karari) + `app/core/auth.py` (identity + permission). **Neden:** makine
   sonucu ile insan karari ayri bounded context (INV-16); karisirsa 6 ay sonra "AI PASS ->
   APPROVED" sizar. Ayrilik yapisal: APPROVED'a giden tek yol yetkili `ApplyReviewDecision`.

2. **DEMO yetkilendirme: identity + permission + nesne scope (D4).** `AuthenticatedActor`
   port'u + `DemoActorProvider` (dev-only `"id:ROLE"` token, sir/kripto yok). Rol->permission
   haritasi DEMO. Salt rol yetmez: owner-scoped komutlar (SUBMIT) ayrica `owner_id == actor.id`
   ister. **Neden:** gercek SSO (Q-02) gelene kadar port'u doldurur; WF-T03/T20 bu ayrimla gecer.
   SYSTEM_ADMIN'in application/review permission'i YOK (genis teknik rol != sahiplik/karar).

3. **Reject-by-default komut motoru (docs/04 §8.1).** Sira: permission -> idempotency (G-17,
   key+payload fingerprint) -> load -> nesne scope -> version (G-02 optimistic) -> gecis
   cozumle (reject-by-default) -> guard -> uygula -> compare-and-set persist. Hicbir AI cagrisi
   yok; saf/deterministik. Aggregate immutable, her gecis version+1 doner.

4. **State-only TR-03/TR-04.** StartValidation/FinalizeValidation durumu tasir ama AuditRun/
   worker'a **baglanmaz**. **Neden:** REVIEW_PENDING'e ulasip karar gecisini ve WF-T04'u
   kanitlamak icin gerekli; asil audit kuplaji (zor kisim) bilincle ertelendi.

5. **In-memory persistans once.** `InMemoryApplicationRepository` (compare-and-set) +
   `InMemoryIdempotencyStore`. SQLAlchemy+Alembic takip dilimi (ADR-0004 altyapisi hazir).

## Kapsam disi (bilincli, durustluk sinistleri)

- Gercek login/parola/secret YOK; session token yok (Q-02 bekliyor).
- AuditRun kuplaji YOK (state-only validation).
- ADMIN_PENDING/ACTIVE/CHANGE/POST/COMPLETED/ARCHIVED ve TR-06 resubmit/STALE_REVIEW YOK.
- Resmi politika/belge plani seed'i YOK; G-03/G-04 ve cogu guard ertelendi.
- API endpoint YOK (komut handler dogrudan test edilir; FastAPI yuzeyi takip dilimi).
- DB YOK; gercek PII YOK. Hepsi DEMO + sentetik.

## Dogrulama

23 yeni test (saf auth/transition birim + handler entegrasyon omurgasi: WF-T03 ownership,
WF-T04 auto-approve yok, WF-T08 idempotent replay, WF-T20 admin karar zorlayamaz + version/
guard). Toplam 322 pytest PASS + 1 SKIPPED; gate --quick PASS=5; mypy --strict temiz (85 dosya).

## Ertelenmis taahhutler

- ~~SQLAlchemy adapter + Alembic migration (version CAS'i gercek DB'de kanitla).~~ YAPILDI
  (TASK-011 slice-b): `adapters/sql/` + Alembic 0002; CAS SQLite'ta UPDATE...WHERE version=expected
  ile kanitlandi. Gercek PostgreSQL smoke hala opt-in.
- ~~FastAPI komut endpoint'leri + `DemoActorProvider`'i header tasiyiciyla `create_app`'e baglama.~~
  YAPILDI (TASK-011 slice-c): `app/api/v1/applications.py` komut-only router (5 POST), kimlik
  `X-Demo-Actor` header'indan DEMO provider ile cozulur; hata eslemesi 401/403/409.
  **Safe-denial korundu**: var olmayan/sahipsiz kayit 404 degil 403 (kaynak sizintisi yok).
  Okuma (GET) ucu bu dilimde bilincle yok (komut-only).
- Basvuru-oncesi tam dongu (TR-05/06 revizyon, STALE_REVIEW) ve audit-workflow koordinasyonu (docs/04 §8).
- Q-02 resmi rol/karar yetkisi gelince: enum/transition/guard revizyonu + migration + regression.
