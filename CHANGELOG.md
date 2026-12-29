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
- TASK-003 slice-3a iletişim + isim K kuralları entegre edildi (toplam 16/25 K):
  - M7 firma telefonu (`BR-EK1-007`, çoklu-numara OR + generic_phone),
    M8 firma e-posta (`BR-EK1-008`), M15 yetkili adı (`BR-EK1-015`, unvan
    grameri), M17 yetkili e-posta (`BR-EK1-017`), M18 yetkili telefonu
    (`BR-EK1-018`, dahili + yazılı firma telefonu).
  - Yeni normalizasyon: `contact.normalize_generic_phone` ve
    `contact.looks_like_extension`; `names.classify_supervisor_name` (unvan
    allowlist Doç./Dr. + noktalı tek harf istisnası).
  - M7/M8/M17/M18 için S1 kaşe istisnası (docs/07 §8.1) uygulandı; kaşe,
    PRESENT-geçersiz bir değeri asla kurtarmaz.
  - 53 yeni test; toplam pytest 188 (187 kural + 1 health) PASS.
- TASK-003 slice-3b takvim K kuralları entegre edildi (18/18 K tamam):
  - M21 yükleme son tarihi (`BR-EK1-021`, onay<=yükleme ve başlangıç-yükleme
    >= 20 takvim günü) ve M26 iş günü uygunluğu (`BR-EK1-026`, beyan=20 AND
    akademik pencere AND tam 20 iş günü).
  - Pinli takvim snapshot'ı (`calendars/snapshot.py`): S1 akademik pencereleri
    (2023-2027), tam tatiller (Kurban + 15 Temmuz + 30 Ağustos) ve inclusive
    `count_workdays` (Pazar hariç; Cumartesi bayrağa göre; tam tatil hariç).
    Kapsam bilinmeyen gün (kapsanmayan yıl / 2027 üst sınır / 28 Ekim yarım gün)
    iş günü uydurmaz, REVIEW'a yönlendirir.
  - 26 yeni test; toplam pytest 214 (213 kural + 1 health) PASS. §8.3'teki örnek
    sayıları (20/25/19) testle doğrulandı.

### Changed
- Entegre edilen TASK-002 kaynağında yalnızca import yolları güncellendi
  (`rule_engine` → `app.modules.intelligence.rules`) ve mainline gate'in format
  kontrolü için `ruff format` uygulandı (boşluk/satır sarma; mantık, enum ve
  reason kodları değişmedi). İzole kaynak `task002-rule-engine/` el değmeden
  korundu.
- Sözleşme (`contracts.py`) genişletildi (geriye uyumlu): kaşe istisnası için
  tipli `StampContactEvidence` + `StampContactState`; `k_pass` artık opsiyonel
  `reason_code` alır (varsayılan RULE_SATISFIED); M21 için pinli
  `PinnedContext.uploaded_date` (immutable yükleme olay tarihi). Reason katalog
  sürümü `ek1-reasons-v1` → `ek1-reasons-v3` (yalnızca kod eklendi, mevcut
  kodların anlamı değişmedi).

### Notes
- Bu sürüm gerçek AI, V/H modları, veritabanı veya frontend içermez; 18/18 K
  kuralı saf fonksiyon olarak mevcuttur. Kalan 4 V + 3 H modu VLM/görsel katman
  gerektirir.
- Health yalnızca liveness'tir; readiness sonraki görevde eklenecektir.
- M15 unvan listesi, M18 dahili formatı, kaşe-malformed iletişim, M26 yarım gün
  ve 2027 bitiş sınırı Q-06 kapsamında; belirsiz durumlar FAIL yerine
  NEEDS_REVIEW'a yönlendirilir (iş günü/karar uydurulmaz).
