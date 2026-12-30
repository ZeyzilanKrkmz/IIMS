"""Per-group synthetic baseline profiles (docs/08 sections 4.2, 5; ADR-0003).

Each origin group gets its own fabricated-but-S1-valid identity/organisation so
that compliant documents across groups are genuinely distinct (different content
hash, no near-duplicate), which keeps PASS and FAIL support available in every
split without leakage (docs/08 section 5).

Determinism: every value is derived from ``random.Random(f"{group_id}:{seed}")``.
A string seed makes CPython seed deterministically across processes, so
``build_dataset(seed)`` stays reproducible (docs/08 EV-T04).

Deliberately NOT varied here (ADR-0003, decision 2 + 4): the internship date
window and the saturday/paid flags. Varying dates safely would mean re-deriving a
valid 20-workday window from the pinned calendar (M12/M21/M26 are coupled), which
would duplicate calendar logic and risk a silent second defect. Identity and
organisation variation already give the distinctness the split control needs;
calendar-derived date variation is deferred to the fill-in / render slice.
"""

from __future__ import annotations

import random
from dataclasses import dataclass

# All pool values are S1-valid: names are >=2 letter tokens, org/field/title are
# non-empty, and supervisor titles use only the confirmed allowlist ("Doç." /
# "Dr."), so none of these drifts a non-target rule into FAIL or REVIEW.
_FIRST_NAMES: tuple[str, ...] = (
    "Ayşe",
    "Mehmet",
    "Zeynep",
    "Can",
    "Elif",
    "Burak",
    "Deniz",
    "Selin",
    "Kerem",
    "Ece",
    "Mert",
    "Nil",
)
_LAST_NAMES: tuple[str, ...] = (
    "Yılmaz",
    "Demir",
    "Kaya",
    "Şahin",
    "Çelik",
    "Arslan",
    "Doğan",
    "Aydın",
    "Öztürk",
    "Koç",
    "Kurt",
    "Acar",
)
_ORG_NAMES: tuple[str, ...] = (
    "Test Teknoloji A.S.",
    "Örnek Yazılım Ltd.",
    "Deneme Bilişim A.S.",
    "Fiktif Mühendislik Ltd.",
    "Sentetik Sistemler A.S.",
)
_ORG_FIELDS: tuple[str, ...] = ("Yazılım", "Bilişim", "Mühendislik", "Teknoloji", "Ar-Ge")
_SUP_TITLES: tuple[str, ...] = (
    "Daire Başkanı",
    "Genel Müdür",
    "Birim Yöneticisi",
    "Proje Müdürü",
    "Takım Lideri",
)
_SUP_PREFIXES: tuple[str, ...] = ("Doç. Dr.", "Dr.", "Doç.")


@dataclass(frozen=True)
class BaselineProfile:
    """The S1-valid fields that vary per origin group."""

    student_number: str
    identity_number: str
    student_name: str
    student_email: str
    student_mobile: str
    org_name: str
    org_field: str
    org_email: str
    org_phone: str
    supervisor_name: str
    supervisor_title: str
    supervisor_email: str
    supervisor_phone: str


def _valid_identity(rng: random.Random) -> str:
    """Generate a checksum-valid, non-foreigner (not 99-prefix) TC-style number.

    Implements the published M3 check-digit algorithm independently of the
    validator (docs/07 section 6.1): tenth = (7*odd - even) % 10 over the first
    nine digits, eleventh = sum(first ten) % 10. The first digit is 1-8 so the
    number is well-formed and never uses the 99 foreigner prefix.
    """
    digits = [rng.randint(1, 8)] + [rng.randint(0, 9) for _ in range(8)]
    tenth = (7 * sum(digits[0::2]) - sum(digits[1::2])) % 10
    eleventh = (sum(digits) + tenth) % 10
    digits += [tenth, eleventh]
    return "".join(str(d) for d in digits)


def _landline(rng: random.Random) -> str:
    """A valid landline in the baseline's format: ``0266 XXX XX XX``."""
    return f"0266 {rng.randint(100, 999)} {rng.randint(10, 99)} {rng.randint(10, 99)}"


def profile_for_group(group_id: str, seed: int) -> BaselineProfile:
    """Derive one group's S1-valid synthetic profile, deterministically."""
    rng = random.Random(f"{group_id}:{seed}")
    first = rng.choice(_FIRST_NAMES)
    last = rng.choice(_LAST_NAMES)
    sup_first = rng.choice(_FIRST_NAMES)
    sup_last = rng.choice(_LAST_NAMES)
    suffix = rng.randint(1, 999)
    local = f"grp{rng.randint(0, 999):03d}{suffix:03d}"  # ASCII, deterministic, format-safe

    return BaselineProfile(
        student_number=f"202613709{suffix:03d}",
        identity_number=_valid_identity(rng),
        student_name=f"{first} {last}",
        student_email=f"ogrenci{local}@example.test",
        student_mobile=f"532{rng.randint(0, 9999999):07d}",
        org_name=rng.choice(_ORG_NAMES),
        org_field=rng.choice(_ORG_FIELDS),
        org_email=f"info{local}@firma.test",
        org_phone=_landline(rng),
        supervisor_name=f"{rng.choice(_SUP_PREFIXES)} {sup_first} {sup_last}",
        supervisor_title=rng.choice(_SUP_TITLES),
        supervisor_email=f"yetkili{local}@firma.test",
        supervisor_phone=_landline(rng),
    )
