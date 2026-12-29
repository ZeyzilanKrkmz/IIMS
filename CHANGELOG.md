# Changelog

Bu dosya kullanıcıya veya sözleşmeye (davranış/kontrat) etkisi olan
değişiklikleri izler. Biçim [Keep a Changelog](https://keepachangelog.com/)
esinlidir; sürümleme [SemVer](https://semver.org/) önerisidir.

## [Unreleased]

### Added
- TASK-001 bootstrap altyapısı:
  - Kök `AGENTS.md` ve `docs/AGENT_BEHAVIOR_AND_ENGINEERING_STANDARDS.md`
    kanonik adlarıyla yerleştirildi (STAJ-* orijinalleri korunarak).
  - Minimal FastAPI backend (`backend/app/main.py`) ve liveness
    `GET /health` endpoint'i.
  - Merkezi yapılandırma modülü (`backend/app/core/config.py`).
  - Health endpoint için otomatik smoke test (`backend/tests/`).
  - Platformlar arası kalite kapısı (`scripts/gate.py`,
    `python scripts/gate.py --quick`).
  - `.gitignore`, secret içermeyen `.env.example`, `README.md`.
  - `docs/adr/ADR-0001-bootstrap-stack.md` (PROPOSED),
    `docs/IMPLEMENTATION-STATUS.md`.

- TASK-002 ilk deterministik kural dilimi entegre edildi
  (`backend/app/modules/intelligence/rules/`):
  - Typed sözleşme: `contracts.py` (ObservationState / Disposition / Decision /
    FieldObservation / PinnedContext / RuleCandidate; DECIDED ⇔ binary decision
    invaryantı).
  - Saf K validator'ları: M1 öğrenci no (`BR-EK1-001`), M2 öğrenci adı
    (`BR-EK1-002`), M4 öğrenci e-posta + cep telefonu (`BR-EK1-004`).
  - Versiyonlu reason katalogu (`reasons.py`) ve saf normalizasyon yardımcıları
    (`normalization/`).
  - 69 kural testi `backend/tests/unit/rules/` altına taşındı; `gate.py --quick`
    pytest kapsamına dahil oldu.
- TASK-002 slice-2 deterministik K kuralları entegre edildi (toplam 11/25 K):
  - M3 kimlik (`BR-EK1-003`, checksum + 99 uyruk), M5/M6/M16 boş-değil
    (`BR-EK1-005/006/016`), M11/M13/M14 E/H (`BR-EK1-011/013/014`), M12 tarih
    sırası (`BR-EK1-012`).
  - Yeni saf normalizasyon: `flags.py` (E/H), `dates.py` (tarih), `identity.py`
    (checksum/uyruk); `reasons.py`'ye yalnızca yeni kod + tam aksanlı TR metin
    eklendi (mevcutlar değişmedi).
  - 65 yeni kural testi eklendi; toplam pytest 135 (134 kural + 1 health) PASS.

### Changed
- Entegre edilen TASK-002 kaynağında yalnızca import yolları güncellendi
  (`rule_engine` → `app.modules.intelligence.rules`) ve mainline gate'in format
  kontrolü için `ruff format` uygulandı (boşluk/satır sarma; mantık, enum ve
  reason kodları değişmedi). İzole kaynak `task002-rule-engine/` el değmeden
  korundu.

### Notes
- Bu sürüm gerçek AI, V/H modları, veritabanı veya frontend içermez; yalnızca
  11/25 K kuralı saf fonksiyon olarak mevcuttur.
- Health yalnızca liveness'tir; readiness sonraki görevde eklenecektir.
