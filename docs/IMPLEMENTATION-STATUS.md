# Implementation Status

Bu dosya, dokümantasyon ilerlemesinden ayrı olarak **gerçek kod/altyapı**
ilerlemesini izler. Durumlar: TODO / IN_PROGRESS / BLOCKED / DONE / PARTIAL.
Son güncelleme: 2026-12-29 (TASK-003 slice-3b entegre edildi; 18/18 K kuralı tamam).

## Görevler

| Görev | Durum | Kapsam | Test / kanıt | Açık (Q) |
|---|---|---|---|---|
| TASK-001 Bootstrap | DONE | Repo iskeleti, AGENTS/standard kanonik yerleşim, FastAPI + `/health`, smoke test, `scripts/gate.py`, `.gitignore`/`.env.example`, README, ADR/CHANGELOG/worklog | Smoke test ve `gate.py --quick` gerçekten çalıştırıldı (bkz. teslim raporu) | - |
| TASK-002 deterministik K kuralları (slice-1 + slice-2) | DONE | Typed sözleşme (ObservationState/Disposition/Decision/RuleCandidate) + 11 saf K validator (M1/M2/M3/M4/M5/M6/M11/M12/M13/M14/M16) + versiyonlu reason katalogu + normalizasyon; `backend/app/modules/intelligence/rules/` altına entegre | `gate.py --quick` + full yeşil; 134 kural testi + 1 health = 135 pytest PASS; mypy --strict temiz | Q-06 (M4 reason önceliği, tarih/E-H/telefon uç durumları) |
| TASK-003 slice-3a iletişim + isim K kuralları | DONE | M7/M8/M15/M17/M18 saf K validator (`BR-EK1-007/008/015/017/018`) + `generic_phone`/dahili/unvan normalizasyonu + S1 kaşe istisnası (docs/07 §8.1, tipli `StampContactEvidence`) | `gate.py --quick` + full yeşil; 188 pytest (187 kural + 1 health) PASS; mypy --strict 30 dosya temiz | Q-06 (M15 unvan listesi, M18 dahili formatı, kaşe-malformed iletişim) |
| TASK-003 slice-3b takvim K kuralları | DONE | M21 upload deadline (`BR-EK1-021`) + M26 workday (`BR-EK1-026`); `PinnedContext.uploaded_date` + pinli `CalendarSnapshot` (`calendars/snapshot.py`, S1 pencereleri + tatiller + `count_workdays`) | `gate.py` full yeşil; 214 pytest PASS; mypy --strict 34 dosya temiz; §8.3 örnek sayıları (20/25/19) testle doğrulandı | Q-06 (yarım gün, 2027 bitiş, tatil completeness); 2027 üst sınır → REVIEW |
| TASK-004+ Dataset/evaluation, thin API, VLM spike, workflow/auth, frontend | TODO | docs/04-08 ve kullanıcı kararlarına göre | - | Q-01..Q-09 |

## Bileşen hazırlığı

| Bileşen | Durum | Not |
|---|---|---|
| Backend API (liveness) | DONE | `GET /health` çalışıyor; readiness yok |
| Merkezi config | DONE | `app/core/config.py`; tek env okuma noktası |
| Kalite kapısı | DONE | `scripts/gate.py` quick/full; dürüst NOT_CONFIGURED |
| Backend readiness (DB) | NOT_CONFIGURED | PostgreSQL + bağımlılık kontrolü sonraki görev |
| Veritabanı + migration | NOT_CONFIGURED | docs/05; Alembic henüz yok |
| Durable worker / queue | NOT_CONFIGURED | docs/03 §7 |
| Kural motoru (25 EK-1) | PARTIAL | 18/18 K validator tamam (M1-M8, M11-M18, M21, M26) saf fonksiyon olarak entegre; kalan 4 V (M0/M9/M10/M25) + 3 H (M19/M20/M22) modları TODO (VLM/görsel katman gerektirir; docs/06, docs/07) |
| OCR / VLM inference | NOT_CONFIGURED | docs/06; model seçimi BLOCKED (Q-05/Q-07) |
| Frontend SPA | NOT_CONFIGURED | docs/03 §5; API sözleşmesi sonrası |
| Sentetik dataset | NOT_CONFIGURED | docs/08; veri politikası Q-08 |

## Açık kararlar (özet)

- Q-05 hedef donanım, Q-07 stack/model onayı, Q-08 veri politikası, Q-01/Q-02
  resmi belge ve iş akışı. Ayrıntı: `docs/01-SCOPE-AND-REQUIREMENTS.md §11`.
