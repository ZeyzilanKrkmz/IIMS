"""Versioned reason-code catalogue and safe (PII-free) explanations.

Reason codes are S3 (design) per docs/07 section 7 and section 9. The catalogue
is versioned so that user-facing text can change without altering rule logic.
Safe explanations never contain raw field values, identity data or any PII;
they describe only which criterion failed.
"""

from __future__ import annotations

# Catalogue version. Bump when the set of codes or their meaning changes.
# v2: added M7/M8/M15/M17/M18 contact and supervisor-name codes + POLICY_UNCONFIRMED.
# v3: added M21/M26 timing/calendar codes + DEPENDENCY_UNRESOLVED / CALENDAR_UNKNOWN.
# v4: added NOT_EVALUATED codes (NOT_RUN_GATE / NOT_RUN_CANCELLED) for the ledger.
REASON_CATALOG_VERSION: str = "ek1-reasons-v4"

# --- Common codes (docs/07 section 9) ---
RULE_SATISFIED: str = "RULE_SATISFIED"
FIELD_UNREADABLE: str = "FIELD_UNREADABLE"
FIELD_CONFLICT: str = "FIELD_CONFLICT"
POLICY_UNCONFIRMED: str = "POLICY_UNCONFIRMED"
DEPENDENCY_UNRESOLVED: str = "DEPENDENCY_UNRESOLVED"
CALENDAR_UNKNOWN: str = "CALENDAR_UNKNOWN"
NOT_RUN_GATE: str = "NOT_RUN_GATE"
NOT_RUN_CANCELLED: str = "NOT_RUN_CANCELLED"

# --- BR-EK1-001 (M1) student number ---
STUDENT_NO_MISSING: str = "STUDENT_NO_MISSING"
STUDENT_NO_FORMAT: str = "STUDENT_NO_FORMAT"
STUDENT_NO_YEAR: str = "STUDENT_NO_YEAR"

# --- BR-EK1-002 (M2) student name ---
STUDENT_NAME_MISSING: str = "STUDENT_NAME_MISSING"
STUDENT_NAME_FORMAT: str = "STUDENT_NAME_FORMAT"

# --- BR-EK1-004 (M4) student e-mail and mobile phone ---
STUDENT_EMAIL_MISSING: str = "STUDENT_EMAIL_MISSING"
STUDENT_EMAIL_FORMAT: str = "STUDENT_EMAIL_FORMAT"
STUDENT_MOBILE_MISSING: str = "STUDENT_MOBILE_MISSING"
STUDENT_MOBILE_FORMAT: str = "STUDENT_MOBILE_FORMAT"

# --- BR-EK1-003 (M3) identity number ---
ID_MISSING: str = "ID_MISSING"
ID_FORMAT: str = "ID_FORMAT"
ID_CHECKSUM: str = "ID_CHECKSUM"
NATIONALITY_REQUIRED: str = "NATIONALITY_REQUIRED"

# --- BR-EK1-005 / 006 / 016 non-empty text fields ---
ORG_NAME_MISSING: str = "ORG_NAME_MISSING"
ORG_FIELD_MISSING: str = "ORG_FIELD_MISSING"
SUPERVISOR_TITLE_MISSING: str = "SUPERVISOR_TITLE_MISSING"

# --- BR-EK1-011 / 013 / 014 yes-no (E/H) flags ---
FOREIGN_FLAG_MISSING: str = "FOREIGN_FLAG_MISSING"
FOREIGN_FLAG_INVALID: str = "FOREIGN_FLAG_INVALID"
SATURDAY_FLAG_MISSING: str = "SATURDAY_FLAG_MISSING"
SATURDAY_FLAG_INVALID: str = "SATURDAY_FLAG_INVALID"
PAID_FLAG_MISSING: str = "PAID_FLAG_MISSING"
PAID_FLAG_INVALID: str = "PAID_FLAG_INVALID"

# --- BR-EK1-012 (M12) internship date order ---
INTERNSHIP_DATE_MISSING: str = "INTERNSHIP_DATE_MISSING"
INTERNSHIP_DATE_INVALID: str = "INTERNSHIP_DATE_INVALID"
INTERNSHIP_DATE_ORDER: str = "INTERNSHIP_DATE_ORDER"

# --- BR-EK1-007 (M7) company phone ---
ORG_PHONE_MISSING: str = "ORG_PHONE_MISSING"
ORG_PHONE_FORMAT: str = "ORG_PHONE_FORMAT"
ORG_PHONE_STAMP_EXCEPTION: str = "ORG_PHONE_STAMP_EXCEPTION"

# --- BR-EK1-008 (M8) company e-mail ---
ORG_EMAIL_MISSING: str = "ORG_EMAIL_MISSING"
ORG_EMAIL_FORMAT: str = "ORG_EMAIL_FORMAT"
ORG_EMAIL_STAMP_EXCEPTION: str = "ORG_EMAIL_STAMP_EXCEPTION"

# --- BR-EK1-015 (M15) supervisor name ---
SUPERVISOR_NAME_MISSING: str = "SUPERVISOR_NAME_MISSING"
SUPERVISOR_NAME_FORMAT: str = "SUPERVISOR_NAME_FORMAT"

# --- BR-EK1-017 (M17) supervisor e-mail ---
SUPERVISOR_EMAIL_MISSING: str = "SUPERVISOR_EMAIL_MISSING"
SUPERVISOR_EMAIL_FORMAT: str = "SUPERVISOR_EMAIL_FORMAT"
SUPERVISOR_EMAIL_STAMP_EXCEPTION: str = "SUPERVISOR_EMAIL_STAMP_EXCEPTION"

# --- BR-EK1-018 (M18) supervisor phone ---
SUPERVISOR_PHONE_MISSING: str = "SUPERVISOR_PHONE_MISSING"
SUPERVISOR_PHONE_FORMAT: str = "SUPERVISOR_PHONE_FORMAT"
EXTENSION_NO_ORG_PHONE: str = "EXTENSION_NO_ORG_PHONE"
SUPERVISOR_PHONE_STAMP_EXCEPTION: str = "SUPERVISOR_PHONE_STAMP_EXCEPTION"

# --- BR-EK1-021 (M21) upload deadline ---
APPROVAL_DATE_MISSING: str = "APPROVAL_DATE_MISSING"
APPROVAL_DATE_INVALID: str = "APPROVAL_DATE_INVALID"
APPROVAL_AFTER_UPLOAD: str = "APPROVAL_AFTER_UPLOAD"
UPLOAD_TOO_LATE: str = "UPLOAD_TOO_LATE"

# --- BR-EK1-026 (M26) workday eligibility ---
DECLARED_DAYS_INVALID: str = "DECLARED_DAYS_INVALID"
WORKDAYS_NOT_20: str = "WORKDAYS_NOT_20"
OUTSIDE_ACADEMIC_WINDOW: str = "OUTSIDE_ACADEMIC_WINDOW"

# Turkish safe explanations, full accents, no PII. English kept only in codes.
_SAFE_TEXT_TR: dict[str, str] = {
    RULE_SATISFIED: "Madde koşulları karşılandı.",
    FIELD_UNREADABLE: "İlgili alan güvenilir biçimde okunamadı.",
    FIELD_CONFLICT: "Alanın gözlemleri birbiriyle uyuşmuyor.",
    POLICY_UNCONFIRMED: "Bu sınır durum için resmi yorum gerekli.",
    DEPENDENCY_UNRESOLVED: "Gerekli önkoşul değerlendirilemedi.",
    CALENDAR_UNKNOWN: "Yetkili takvim kapsamı eksik.",
    NOT_RUN_GATE: "Kural açık yürütme kapısı nedeniyle çalışmadı.",
    NOT_RUN_CANCELLED: "Denetim sonlandırıldığı için kural çalışmadı.",
    STUDENT_NO_MISSING: "Öğrenci numarası alanı boş.",
    STUDENT_NO_FORMAT: "Öğrenci numarası 12 haneli YYYY13709NNN biçiminde değil.",
    STUDENT_NO_YEAR: "Öğrenci numarasındaki giriş yılı izinli aralıkta değil.",
    STUDENT_NAME_MISSING: "Öğrenci adı ve soyadı alanı boş.",
    STUDENT_NAME_FORMAT: "Öğrenci adı ve soyadı biçimi geçerli değil.",
    STUDENT_EMAIL_MISSING: "Öğrenci e-posta alanı boş.",
    STUDENT_EMAIL_FORMAT: "Öğrenci e-postası geçerli biçimde değil.",
    STUDENT_MOBILE_MISSING: "Öğrenci cep telefonu alanı boş.",
    STUDENT_MOBILE_FORMAT: "Öğrenci cep telefonu geçerli biçimde değil.",
    ID_MISSING: "Kimlik numarası alanı boş.",
    ID_FORMAT: "Kimlik numarası 11 haneli ve sıfırdan farklı başlamalı.",
    ID_CHECKSUM: "Kimlik numarasının kontrol haneleri tutarlı değil.",
    NATIONALITY_REQUIRED: "99 ile başlayan kimlik için uyruk bilgisi gerekli.",
    ORG_NAME_MISSING: "Firma adı alanı boş.",
    ORG_FIELD_MISSING: "Faaliyet alanı boş.",
    SUPERVISOR_TITLE_MISSING: "Yetkili görev unvanı alanı boş.",
    FOREIGN_FLAG_MISSING: "Yurt dışı stajı (E/H) alanı boş.",
    FOREIGN_FLAG_INVALID: "Yurt dışı stajı alanı yalnızca E/H/Evet/Hayır olabilir.",
    SATURDAY_FLAG_MISSING: "Cumartesi çalışma (E/H) alanı boş.",
    SATURDAY_FLAG_INVALID: "Cumartesi çalışma alanı yalnızca E/H/Evet/Hayır olabilir.",
    PAID_FLAG_MISSING: "Ücret (E/H) alanı boş.",
    PAID_FLAG_INVALID: "Ücret alanı yalnızca E/H/Evet/Hayır olabilir.",
    INTERNSHIP_DATE_MISSING: "Staj başlangıç veya bitiş tarihi alanı boş.",
    INTERNSHIP_DATE_INVALID: "Staj tarihi geçerli bir takvim tarihi değil.",
    INTERNSHIP_DATE_ORDER: "Staj başlangıç tarihi bitiş tarihinden önce olmalı.",
    ORG_PHONE_MISSING: "Firma telefonu alanı boş.",
    ORG_PHONE_FORMAT: "Firma telefonu geçerli biçimde değil.",
    ORG_PHONE_STAMP_EXCEPTION: "Firma telefonu kaşe üzerinden karşılandı.",
    ORG_EMAIL_MISSING: "Firma e-posta alanı boş.",
    ORG_EMAIL_FORMAT: "Firma e-postası geçerli biçimde değil.",
    ORG_EMAIL_STAMP_EXCEPTION: "Firma e-postası kaşe üzerinden karşılandı.",
    SUPERVISOR_NAME_MISSING: "Yetkili adı ve soyadı alanı boş.",
    SUPERVISOR_NAME_FORMAT: "Yetkili adı ve soyadı biçimi geçerli değil.",
    SUPERVISOR_EMAIL_MISSING: "Yetkili e-posta alanı boş.",
    SUPERVISOR_EMAIL_FORMAT: "Yetkili e-postası geçerli biçimde değil.",
    SUPERVISOR_EMAIL_STAMP_EXCEPTION: "Yetkili e-postası kaşe üzerinden karşılandı.",
    SUPERVISOR_PHONE_MISSING: "Yetkili telefonu alanı boş.",
    SUPERVISOR_PHONE_FORMAT: "Yetkili telefonu geçerli biçimde değil.",
    EXTENSION_NO_ORG_PHONE: "Dahili numara var ama yazılı firma telefonu yok.",
    SUPERVISOR_PHONE_STAMP_EXCEPTION: "Yetkili telefonu kaşe üzerinden karşılandı.",
    APPROVAL_DATE_MISSING: "Öğrenci onay tarihi alanı boş.",
    APPROVAL_DATE_INVALID: "Öğrenci onay tarihi geçerli bir takvim tarihi değil.",
    APPROVAL_AFTER_UPLOAD: "Onay tarihi yükleme tarihinden sonra olamaz.",
    UPLOAD_TOO_LATE: "Yükleme ile staj başlangıcı arasındaki takvim günü farkı 20'den az.",
    DECLARED_DAYS_INVALID: "Beyan edilen staj gün sayısı 20 değil.",
    WORKDAYS_NOT_20: "Hesaplanan iş günü sayısı 20 değil.",
    OUTSIDE_ACADEMIC_WINDOW: "Staj tarihleri izinli akademik pencerenin dışında.",
}


def safe_text(reason_code: str) -> str:
    """Return the PII-free Turkish explanation for a reason code.

    Unknown codes get a generic safe message rather than raising, so a new
    code never leaks into user text as an undefined lookup.
    """
    return _SAFE_TEXT_TR.get(reason_code, "Madde için ek inceleme gerekli.")
