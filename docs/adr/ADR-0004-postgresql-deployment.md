# ADR-0004 - PostgreSQL deployment: Alembic migrations + psycopg driver (TASK-004 slice-4f)

| Alan | Değer |
|---|---|
| Durum | ACCEPTED (kullanıcı kararı, 2026-12-30) |
| Tarih | 2026-12-30 |
| Karar sahibi | Kullanıcı (DB-deploy dilimi talebi) |
| İlgili kaynaklar | docs/03 §4, §6, §13; docs/05 (DB tasarımı); ADR-0001 (bootstrap, PostgreSQL ertelemesi); `.worklogs/devils-advocate.md` |

## Baglam

Audit deposu (`SqlAlchemyAuditRepository`) dialect-notr SQLAlchemy Core semasiyla
(`adapters/sql/tables.py`) zaten vardi ve in-memory SQLite uzerinde test ediliyordu.
ADR-0001 PostgreSQL surucusunu ve migration'lari bu DB-deploy dilimine ertelemisti.
Bu ADR, semayi gercek PostgreSQL'e tasiyan uretim yolunu kayit altina alir: surucu,
migration araci, URL yapilandirmasi ve dogrulama sinirlari.

## Kararlar

1. **Surucu: psycopg 3 (`psycopg[binary]`), opsiyonel `postgres` extra.** Hem psycopg
   hem Alembic `pyproject.toml`'daki opsiyonel `postgres` grubundadir, cekirdek
   bagimliliklara girmez. **Neden:** gate SQLite uzerinde offline/cross-platform
   kalir; PostgreSQL yalnizca deploy edildiginde gerekir. `pip install -e ".[postgres]"`.

2. **Migration araci: Alembic, tek head.** `backend/alembic/` + `alembic.ini`.
   Ilk migration `0001_initial_audit` iki tabloyu `tables.py` metadata'siyla birebir
   kurar. `down_revision = None` (greenfield), tek head korunur. **Neden:** semayi
   `metadata.create_all` ile uretmek yerine surumlu/geri-alinabilir migration, uretim
   semasinin tek dogruluk kaynagidir (muhendislik standardi §6: expand->migrate->contract).

3. **URL yapilandirmasi: yalniz env'den, sirsiz.** `IIMS_DATABASE_URL`
   `app/core/config.py` uzerinden okunur (feature kodunda `os.environ` yok). `alembic.ini`
   icinde `sqlalchemy.url` YOKTUR; `env.py` URL'i config'ten (veya testin verdigi
   CLI/ini override'indan) alir. **Neden:** DSN parola tasir; repoda sir bulunmaz (§4).

4. **Opt-in uygulama baglamasi.** `create_app`, `IIMS_DATABASE_URL` set ise
   `SqlAlchemyAuditRepository` kullanir, degilse in-memory adapter. Engine tembeldir
   (`pool_pre_ping=True`), import'ta baglanmaz; sema Alembic'in isidir, `create_app`
   tablo YARATMAZ. **Neden:** mevcut davranis geriye uyumlu kalir (yalnizca env set
   ise degisir); DB kapaliyken import patlamaz.

## Dogrulama sinirlari (durust raporlama)

- **Alembic migration gercekten calistirildi** ama gecici bir **SQLite** uzerinde:
  `test_alembic_migration.py` upgrade+downgrade yapar ve uretilen semanin adapter
  metadata'siyla kolon-kolon eslestigini dogrular. Bu, Alembic yolu ile SQLite
  testlerinin `create_schema` yolunun ayrismasini (drift) engeller.
- **Gercek PostgreSQL smoke'u KOSULMADI.** `test_postgres_smoke.py` yalnizca
  `IIMS_TEST_DATABASE_URL` bir throwaway PostgreSQL DSN'ine isaret ettiginde kosar;
  gate'te SKIPPED. Makinede `127.0.0.1:5432`'de bir PostgreSQL dinliyor olsa da, hangi
  veritabani/kimlik oldugu dogrulanamadigi icin ona dokunulmadi (yanlis DB'ye yazma/drop
  riski). Smoke, operator throwaway bir DSN verince calistirilabilir.

## Ertelenmis taahhutler

- **JSONB ve native tipler.** `evidence_ref_ids` su an dialect-notr `sa.JSON`. PostgreSQL'de
  JSONB + GIN indeks ileri bir migration'in isi (docs/05); simdi YAGNI.
- **revision_id kapsami.** `request_key` su an tek basina UNIQUE; docs/05
  `UNIQUE(revision_id, request_key)` ister. Revision modeli gelince expand migration.
- **Baglanti havuzu/lifecycle.** Uretim havuz ayari ve readiness probe (docs/03 §13)
  ayri dilim; bu dilim yalnizca deploy edilebilirligi (migration + surucu) saglar.
