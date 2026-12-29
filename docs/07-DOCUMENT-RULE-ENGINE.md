# Akıllı Staj Süreç Yönetim Sistemi — Document Rule Engine

| Özellik | Değer |
|---|---|
| Belge | 07-DOCUMENT-RULE-ENGINE |
| Sürüm / tarih | 0.1 / 26.12.2026 |
| Durum | Önerilen teknik sözleşme; implementasyon ve test henüz yapılmadı |
| Bağımlılıklar | 00 Charter, 01 SRS §4, 02 Domain Model, 03 System Architecture, 04 Workflow, 05 Database Design §9, 06 AI Engine Architecture |
| Kaynak S1 | Hocanın sağladığı denetim_kurallari.html, BAÜN Bilgisayar Mühendisliği Staj Komisyonu, KDYS.FR.0296, 17.10.2026, sürüm 1 |
| Kaynak S2 | Kullanıcının kapsam ve çalışma koşulları |
| S3 | Bu belgedeki önerilen engineering kararları |
| T | Hoca/komisyon veya geliştirme aşamasında netleşecek konu |

## 1. Amaç ve kapsam

Rule engine, yerel yapay zekânın ve PDF işleme servisinin sağladığı gözlemleri, bağlanan kural sürümü ve değişmez değerlendirme bağlamı ile denetlenebilir madde sonuçlarına dönüştürür. Belgenin idari kabul/ret ve staj başvurusu kararı komisyona aittir. Motor komisyonu taklit eden bağımsız bir oylama sistemi değildir.

S1 kapsamında EK-1 yaz stajı için **25 aktif madde (0–22, 25–26)**:
- K: 18 — model değeri okur, deterministik kod karar verir.
- V: 4 — görsel dil modeli değerlendirmesi (M0, M9, M10, M25).
- H: 3 — model + PDF iç yapı incelemesi (M19, M20, M22).
- M23 iptal; M24, M0 ile birleşmiş. Kimlikler tarihçe için tutulabilir; çalıştırılmaz, ölçüm paydasına alınmaz.
- Tutarlı EK-1A, EK-1 araştırma kapsamı dışındadır; dönemi ve diğer zorunlu belgeleri kapsayan uygulama geliştirilecektir, fakat resmi madde/şablonları gelmeden EK-1 kuralları onlara atanmamalıdır.

Normatif kural=S1. Bu belgedeki algoritma, DTO, enum, hata kodu, paket yayını ve fixture önerileri=S3. Her belirsizlik T olarak tutulur; yeni bilimsel veya idari gereksinim icat edilmez.

## 2. Sınırlar, sorumluluklar ve modüller

```mermaid
flowchart TD
  A[Revision + AuditRun] --> B[AI pipeline: render + observations]
  B --> C[M0 routing: V]
  C --> D{Compatible rule pack?}
  D -->|No| E[Scope exclusion / review / routing conflict]
  D -->|Yes| F[Pin immutable context + rule plan]
  F --> G[Scheduler / dependency guards]
  G --> K[K validator registry]
  G --> V[Scoped V evaluator]
  G --> H[Hybrid composer]
  K --> R[Result contract + evidence checks]
  V --> R
  H --> R
  R --> L[Ledger + atomic finalization]
  L --> M[Commission review / research evaluation]
```

| Bileşen | Sorumluluk | Yapmaması gereken |
|---|---|---|
| RuleRegistry | validator_key → allowlisted typed implementation; mode/schema kontrolü | DB'den arbitrary Python/JS çalıştırma |
| RulePackResolver | belge türü, routing version, şablon ve published pack uyumluluğu | bilinmeyen türe EK-1 varsayma |
| PlanCompiler | graph, required inputs, expected ledger, stable order | kural bağımlılığı nedeniyle global FAIL |
| Normalizer | deterministik, kayıpsız mümkün dönüşümler; parse state | OCR düzeltip bir belgeyi geçirme |
| KValidator | saf iş fonksiyonu, reason + evidence | model/network/DB çağrısı veya sistem saati |
| VValidator | model adapter üzerinden dar kapsamlı visual decision | JSON cevabını doğrudan DB'ye yazma |
| HComposer | V sonucu, PDF findings, duplicate scope birleştirir | rasterdan fiziksel mürekkebi kesin doğrulama |
| ResultVerifier | enum, sürüm, membership, kanıt, reason kontrolü | modelin keyfi kimlik/path vermesine izin |
| LedgerWriter | 05 atomik finalizasyon, fencing, history | eski sonucu güncelleme |
| CalendarProvider | pinned calendar ve tatil kapsamı | bilinmeyen günlere çalışma varsayımı |

## 3. Rule metadata, registry ve yayın yaşam döngüsü

### 3.1 Mantıksal tanım (örnek; DB modeliyle adapter üzerinden)
```yaml
rule_code: BR-EK1-026
source_matter_no: 26
document_type: EK1
source_ref: "S1:v1:2026-10-17:madde-26"
revision_no: 1
evaluation_mode: K
validator_key: ek1.workday_eligibility.v1
params:
  declared_days: 20
  required_workdays: 20
  include_endpoints: true
  exclude_sunday: true
  exclude_holidays: true
  saturday_field: internship.saturday
  calendar_required: true
dependency_rule_codes:
  - BR-EK1-012
  - BR-EK1-013
required_fields:
  - internship.start_date
  - internship.end_date
  - internship.saturday
  - internship.declared_days
context_requirements:
  - calendar_version
  - normalization_profile_version
status: DRAFT
```

Bu YAML authoring biçimi önerisidir; 05 tablosunda required_fields vb. alanlar mevcut ayrı kolon sayılmaz: validator metadata veya schema-validated params içinde saklanır. JSON canonicalization, ordered set/array semantiği ve SHA-256 tanım hash'i sürümlenir. rule_code kalıcı iş kimliğidir, UUID DB'nin iç kimliğidir. RuleVersion aynı kaynak maddesindeki davranış değişimini temsil eder. Code manifest validator implementasyon hash/build id, params schema, normalizer sürümü ve test fixture setini pinler.

### 3.2 Registry API taslağı

```python
# Pseudocode / contract, executable production code degil.
class KValidator(Protocol):
    def evaluate(self, inputs: RuleInputs, context: PinnedContext,
                 params: RuleParams) -> RuleCandidate: ...

class VValidator(Protocol):
    def evaluate(self, visual_input: ScopedVisualInput,
                 context: PinnedContext, params: RuleParams) -> VisualCandidate: ...

class HComposer(Protocol):
    def evaluate(self, findings: HybridFindings,
                 context: PinnedContext, params: RuleParams) -> RuleCandidate: ...
```

Her validator_key sürümlü ve uygulama build'ında tanımlı; mode uyuşmazlığı, bilinmeyen key, eksik/extra parametre, kaynak referansı yokluğu yayın engeli. K/V/H birbirinin yerine otomatik geçemez. VLM prompt registry 06'ya göre ayrı immutable artifact; params kaynak kriterlerini sınırlar. Test ablation profilleri production/primary S1 paketi gibi sunulmaz.

### 3.3 RulePack release / rollback

1. Kaynak belgeyi ingest et; source SHA-256, tarih, sahibi ve sürümü kaydet. Değişen maddeler için SRS ve test impact analizi.
2. Draft RuleVersion ve PackVersion oluştur; eski record üzerinde update ile anlam değişikliği yapma.
3. Validate: tam beklenen active id seti, M0 uyumu, unique ids, source hash, registry key/schema, dependencies var mı, DAG acyclic, evaluator/profile/takvim/şablon compatibility.
4. Pozitif/negatif/sınır/regression testleri çalıştır; V/H fixture ve model profilinden alınan kanıt, eksik resmi koşul ve reviewer approval kayıtları. Dokümantasyon taslağı tek başına release değildir.
5. Yetkili yayın: DRAFT → PUBLISHED, atomik active pointer/effective date (05 tasarımıyla uyumlu uygulama servisi). PUBLISHED artifact immutable. Önceki paket deprecated/superseded olarak işaretlenebilir, fiziksel silinmez.
6. Yeni audit varsayılan olarak seçili compatible paketi pinler; devam eden audit eski snapshot ile yürür. Eski audit'i yeni tarihle/kuralla değiştirme.
7. Rollback: önceki doğrulanmış paketi yeni audit seçimi için etkinleştir; ilgili code artifact mevcut olmalı. Gerekirse açık re-audit işlemi, yeni run id, eski sonuç ve human review korunur.

Paket örneği: EK1 / S1-2026-10-17-v1 / 25 aktif kimlik, M0 routing definition sürüm uyumu dahil. M23/M24 inactive kayıtları pack executable set değil. M0 routing sonucunun pack_version_id boş kalması 05 ile uyumlu; pack içindeki M0 tanımı classification_rule_version_id ile eşleşmeli, ikinci kez execute edilmez.

## 4. Input / output sözleşmesi ve karar mantığı

### 4.1 PinnedContext

RevisionId, revision SHA-256, uploaded_at, evaluation_at, business_timezone (öneri Europe/Istanbul), evaluation_year, observed_type, classification_rule_version_id, pack_version_id, template version, calendar version + coverage, normalization version, algorithm/build version, model profile, prompt version, render/extraction profile, duplicate corpus manifest/authorization, context_hash. Kuralın kullanmadığı alanlar optional; kullandığı alan eksik olduğunda default uydurulmaz. Audit yeniden üretimi: aynı snapshot + aynı observation → K kararları eşit; V/H bileşenlerinin model varyansı ayrıca ölçülür. PDF/hassas içerik kendisi context log'una yazılmaz.

### 4.2 Observation ve evidence

| Durum | Anlamı | Kullanım |
|---|---|---|
| PRESENT | Gözlemlenmiş değer mevcut; parse hatalı olabilir | geçerlilik kuralı karar verir |
| MISSING | İlgili ROI gerçekten boş veya S1 boş marker | required criterion FAIL; tanımlı istisna varsa değerlendir |
| UNREADABLE | değer güvenilir okunamadı / ROI bulunamadı | NEEDS_REVIEW |
| CONFLICT | iki güvenilir aday arasında çözülmemiş uyuşmazlık | NEEDS_REVIEW |

PRESENT invalid ≠ MISSING. API/DB raw field ref erişim kısıtlı; mapper field_key, normalized representation, parse flags, observation id, evidence ref id bağlar. Eksik candidate JSON anahtarı MISSING değildir. ROI page 0/1 index convention 06 ile aynı; kanıt current audit/revision'a bağlıdır. Dış corpus kanıtı sadece yetkili internal reference ile, mevcut route'a bağlı ve PII taşımadan gösterilir.

### 4.3 Karar tablosu

| disposition | decision | Anlam |
|---|---|---|
| DECIDED | PASS | tüm gereken koşullar kaynak sözleşmesine göre karşılandı ve kanıt mevcut |
| DECIDED | FAIL | en az bir zorunlu koşul kesin yanlış; ilgili kanıt mevcut |
| NEEDS_REVIEW | null | okunamazlık, çelişki, bilinmeyen takvim/politika/kanıt |
| NOT_APPLICABLE | null | gerçekten kapsam dışı; ör. tutarlı EK-1A araştırma kapsamı |
| ERROR | null | teknik hata: model/parsing worker/validator vb. gerekli işlemi yapamadı |
| NOT_EVALUATED | null | yürütülmedi; cancellation veya açık gate/blocked plan |

AND semantiği: bağımsız ve kanıtlanmış FALSE, diğer operand UNKNOWN olsa da FAIL verebilir; tüm TRUE ise PASS; başka durumda UNKNOWN / teknik bileşen hatasıysa ERROR. OR (ör. M7 çoklu numara) için bir kanıtlı TRUE yeterli, hepsi kesin FALSE ise FAIL; diğer durumda UNKNOWN. Bu yalnız koşullar mantıksal olarak bağımsızsa uygulanır. Çelişkili kanıttan kesin FALSE/TRUE çıkarılmaz. Teknik hata ayrı event/attempt olarak korunur; bağımsız kanıt FAIL'i desteklese bile hata gizlenmez. Kural çalışmadıysa otomatik FAIL/PASS üretilmez.

```json
{
  "rule_code": "BR-EK1-021",
  "rule_version_id": "<bound-uuid>",
  "mode": "K",
  "result_kind": "PACK",
  "disposition": "DECIDED",
  "decision": "FAIL",
  "reason_code": "UPLOAD_TOO_LATE",
  "safe_explanation": "Yükleme ile staj başlangıcı arasındaki takvim günü farkı 20'den az.",
  "evidence_ref_ids": ["<start-date-evidence>", "<upload-event-evidence>"],
  "restricted_details_ref": null,
  "timing_ms": 1
}
```

Örnek JSON temsili; UUID/ref ve timing ölçüm değildir. DTO 06 §14 ve 05 ile uyumlu. Primary reason deterministic priority (en önce tanımlanmış kanıtlı ihlal); çoklu findings restricted details içinde yetkili kullanıcıya sunulur. PII safe_explanation veya logs'a eklenmez. DECIDED sonucu same-run evidence ve trusted context ref olmadan yayınlanamaz.

## 5. Dependency DAG ve yürütme politikası

```mermaid
flowchart LR
  M0[M0: route] --> P[Compatible EK-1 plan]
  P --> I[Independent rules]
  P --> M7[M7: company phone]
  P --> M12[M12: start/end]
  P --> M13[M13: Saturday]
  M7 -. shared observations .-> M18[M18: supervisor phone]
  M12 -. start observation .-> M21[M21: upload deadline]
  M12 -. dates observation .-> M26[M26: workdays]
  M13 -. Saturday observation .-> M26
  C[Calendar context] --> M26
  U[Upload context] --> M21
```

| Rule | Graph / input dependency | Guard |
|---|---|---|
| M0 | pre-pack gate | uyumlu → çalıştır; tutarlı EK-1A → exclude; çelişki → M0 FAIL, taslak konservatif stop; downstream Q-06 |
| M18 | M7 ile ortak org.phone ve org stamp observations; M7'nin kararı prerequisite değil | doğrudan geçerli supervisor phone ise M7 beklemez; dahili için firma numarasının yazılı olması kanıtı |
| M21 | M12 içindeki start_date observation; M12 outcome prerequisite değil | geçerli start/date upload varsa deadline hesapla; end-date arızası etkilemez |
| M26 | M12 start/end parse, M13 Saturday, days ve calendar | gerekli değerler typed/available; bağımsız kesin ihlal varsa FAIL; aksi durumda dependency review |
| M19/M20 | aynı kutu, birbirinden bağımsız | kaşe arızası tek başına imzayı FAIL yapmaz |
| M25 | header observations / approved template rows; route M0 | header revizyon hatası M0 type kararını otomatik değiştirmez |

Graph edge hard PASS guard anlamına gelmez. DB dependency_rule_codes sıralama ve trace amacıyla kullanılabilir; gerçek typed input koşulları validator implementasyonundadır. Missing parse prerequisite ör. M12 FAIL → M26 her zaman FAIL değil. M26 başlangıç bitiş tersliği kesin uygunluk ihlali ise FAIL; tarih okunamıyorsa review. Scheduler stable topological order + matter no tie-break. CPU demo sequential; paralelleştirme sadece bağımsız task ve memory profile izin verirse. Rule bazlı error diğer bağımsız maddeleri bloke etmez. Gate sonrası ledger 25 beklenen sonuç (M0 dahil); açıkça çalıştırılmadı durumlarını sakla. Ineligible tür için 24 sahte sonuç yaratma, denominator 08'e scope status ile aktar.

## 6. Ortak deterministic normalization / helper sözleşmeleri

İzinli dönüşümler sürümlenir; ham gözlem, normalization flags ve kanıt korunur. Bir geçersiz ham değer otomatik düzeltilemez.

| Helper | S3 algoritması (S1 kısıtları korunur) |
|---|---|
| blank | gerçekten boş veya yalnız "-" / "—" / "yok"; dış boşluk trim; case varyantı Q-06; untrusted absent ≠ blank |
| student_no | ASCII fullmatch [0-9]{4}13709[0-9]{3}; 2015 ≤ year ≤ evaluation_year |
| name_base | NFC, boşluk-tokenize, harfler Unicode letter (Türkçe dahil), en az 2 token; her token ≥2 harf; işaret/rakam silinmez |
| identity | ASCII 11 digit core; yalnız açık nationality suffix ayrıştır; 99 prefix için uyruk ayrı gerekli; check digits doğrula |
| email | trim field dışı whitespace önerisi; iç boşluk yok; tek @; local part dolu; domain içinde en az bir nokta; RFC full validation, MX/check network yok |
| phone | belirlenmiş candidate boundaries; spaces/hyphen/parentheses remove; +90/90/0 trunk kaldırma max bir kez, 90 prefix yalnız 12-digit olup 10 digit bırakıyorsa; 0 prefix 11-digit olup 10 bırakıyorsa veya doğrulanmış 444 formatı bırakıyorsa; belirsiz prefix Q-06 |
| generic_phone | 10 ASCII digit + ilk digit 2/3/4/5 veya 850 prefix; alternatif 7-digit 444 prefix |
| mobile | 10 ASCII digit, 5 prefix; 444/sabit yok |
| E/H | exact E, H, Evet, Hayır → YES/NO; case-fold/işaretlenmiş checkbox/çoklu işaret politikası Q-06; boş FAIL |
| date | D.M.YYYY / D/M/YYYY / D-M-YYYY; dört hane yıl önerisi, Türkçe tam ay adları (Ocak–Aralık), gerçek Gregorian date; strict day-month order; belirsiz tarih review, açık invalid FAIL |
| days | ilgili form “Yapacağı Staj Türü ve Gün Sayısı” alanından day count; açık 20 → 20; farklı bilinen sayı FAIL; belirsiz metin review; hücre dışından sayı alma |
| stamp_contact | field gerçekten boş + ilgili bölümde doğru contact türünün yazıldığı kaşe evidence; field doluysa asıl format kuralı; kaşe başka bölümden taşınmaz |
| stamp_text | M5 exact firma adı alanına basılan kaşe, M6/M15/M16 ilgili alan/isim kaşesi; yer ve okunabilir içerik doğrula |

Telefon parsing tek uzun digit dizisine farklı iki numarayı birleştirmez. Dahili parse bağımsız; bütün rakam dizilerini dahili diye kabul etme. S1 e-posta kuralı genel teslim edilebilirlik doğrulaması değil: ör. domain yapısında uç nokta gibi belirtilmemiş edge case'ler ekstra ret kuralı olarak eklenmez; politika Q-06. Kaşe istisnasında S1 "bilgi yazılı" der; kaşedeki malformed contact için ayrıca syntax şartı açık değil. Açık geçerli değer kabul, açık eksik bilgi ret, şüpheli/bozuk kaşe contact NEEDS_REVIEW (öneri, Q-06); doğrudan FAIL/PASS dayatılmaz.

### 6.1 TC checksum (M3)
```python
def checksum_valid(core: str) -> bool:
    if not re.fullmatch(r"[1-9][0-9]{10}", core):
        return False
    d = [int(x) for x in core]
    tenth = (7 * sum(d[0:9:2]) - sum(d[1:8:2])) % 10
    eleventh = sum(d[:10]) % 10
    return d[9] == tenth and d[10] == eleventh
```
Kimlik sahibini, nüfus kaydını veya vatandaşlığı doğrulamaz. Kimlik fixture'ı herhangi bir gerçek kişiye atfedilmez; valid checksum testleri programatik synthetic generator ile kapalı test ortamında üretilir. 99+uyruk için suffix ayrı gözlemde kayıtlı; 99 dışında uyruk denetlenmez. Suffix dışındaki keyfi punctuation temizlenmez.

### 6.2 M15 unvan/name grammar
- Açık unvan token'ları (S1 örneği Doç., Dr.) baştan allowlisted lexical grammar ile ayrılır; isim kısmında en az iki non-title token.
- S1'in noktalı tek harf kısaltması istisnası (H. Alper Yılmaz) kabul; rakam, keyfi noktalama ve unvanı isim yerine sayma yok.
- Bir bilinmeyen unvanı otomatik yasadışı sayma veya tüm kelimeleri unvan sayıp çıkarma yok: T/Q-06; kapsamlı Türkçe unvan listesi ve kısaltmalar onay sonrası.
- Kısaltma-only ad kombinasyonları, apostrof/tire ve farklı alfabe edge case'leri hoca ile doğrulanmalı. M2 ise kaynak gereği nokta kabul etmez.

## 7. EK-1 executable rule catalogue

Aşağıdaki tablolarda karar koşulları S1, validator_key ve reason code S3. Her satırdaki M<n>, BR-EK1-<n sıfır dolgulu 3 hane> ile eşleşir. Belirsiz observation → §4; her FAIL kanıt ister. Kural bazlı test örnekleri §11.

| ID / mode | Validator key | Girdiler, karar | Primary reason examples |
|---|---|---|---|
| BR-EK1-000 V | ek1.route.v1 | form.corner_label + form.title: EK-1 ve Yaz stajı başlığı PASS; açık tür/başlık çelişkisi FAIL; tutarlı EK-1A scope exclude | DOCUMENT_TYPE_MATCH, DOCUMENT_TYPE_CONFLICT, OUTSIDE_EK1_SCOPE |
| BR-EK1-001 K | ek1.student_no.v1 | student.number + evaluation_year: 12 digit YYYY13709NNN, 2015..evaluation_year inclusive | STUDENT_NO_FORMAT, STUDENT_NO_YEAR |
| BR-EK1-002 K | ek1.student_name.v1 | student.full_name: iki+ sözcük, her biri iki+ harf, yalnız harf/boşluk | STUDENT_NAME_MISSING, STUDENT_NAME_FORMAT |
| BR-EK1-003 K | ek1.identity.v1 | student.identity_number, nationality: checksum; 99 prefix uyruk gerekli; tolerant source suffix | ID_FORMAT, ID_CHECKSUM, NATIONALITY_REQUIRED |
| BR-EK1-004 K | ek1.student_contact.v1 | student.email AND mobile ikisi geçerli; kaşe/kurum telefonu istisnası yok | STUDENT_EMAIL_MISSING, STUDENT_EMAIL_FORMAT, STUDENT_MOBILE_MISSING, STUDENT_MOBILE_FORMAT |
| BR-EK1-005 K | ek1.org_name.v1 | org.name elle/bilgisayar veya doğrudan o alandaki firma adı kaşesi | ORG_NAME_MISSING |
| BR-EK1-006 K | ek1.org_field.v1 | org.field boş değil; el/bilgisayar/kaşe; içerik uygunluğu denetlenmez | ORG_FIELD_MISSING |
| BR-EK1-007 K | ek1.org_phone.v1 | org.phone array: ≥1 generic_phone, kısa/dahili yanlış; boşsa org kaşe telefon istisnası | ORG_PHONE_MISSING, ORG_PHONE_FORMAT, ORG_PHONE_STAMP_EXCEPTION |
| BR-EK1-008 K | ek1.org_email.v1 | org.email email shape; yalnız boşsa ilgili org kaşe e-posta istisnası | ORG_EMAIL_MISSING, ORG_EMAIL_FORMAT, ORG_EMAIL_STAMP_EXCEPTION |
| BR-EK1-009 V | ek1.worker_count.v1 | org.worker_count ROI: sayı/yazıyla sayı anlamı ve >0; model semantics | WORKER_COUNT_MISSING, WORKER_COUNT_NOT_POSITIVE, WORKER_COUNT_NOT_NUMERIC |
| BR-EK1-010 V | ek1.engineer_count.v1 | org.engineer_count_and_fields ROI: pozitif sayı AND mühendislik alanı belirtilmiş | ENGINEER_COUNT_NOT_POSITIVE, ENGINEER_FIELD_MISSING |
| BR-EK1-011 K | ek1.foreign.v1 | internship.foreign E/H helper | FOREIGN_FLAG_MISSING, FOREIGN_FLAG_INVALID |
| BR-EK1-012 K | ek1.date_order.v1 | internship.start_date/end_date geçerli, start < end | INTERNSHIP_DATE_MISSING, INTERNSHIP_DATE_INVALID, INTERNSHIP_DATE_ORDER |
| BR-EK1-013 K | ek1.saturday.v1 | internship.saturday E/H; YES downstream cumartesi dahil | SATURDAY_FLAG_MISSING, SATURDAY_FLAG_INVALID |
| BR-EK1-014 K | ek1.paid.v1 | internship.paid E/H | PAID_FLAG_MISSING, PAID_FLAG_INVALID |
| BR-EK1-015 K | ek1.supervisor_name.v1 | supervisor.full_name, ilgili isim kaşesi; M2 + unvan ve noktalı tek harf istisnası | SUPERVISOR_NAME_MISSING, SUPERVISOR_NAME_FORMAT |
| BR-EK1-016 K | ek1.supervisor_title.v1 | supervisor.title veya ilgili kaşe; boş değil, görev anlamı denetimi eklenmez | SUPERVISOR_TITLE_MISSING |
| BR-EK1-017 K | ek1.supervisor_email.v1 | supervisor.email email shape; boşsa yetkili bölümünde e-posta kaşesi | SUPERVISOR_EMAIL_MISSING, SUPERVISOR_EMAIL_FORMAT, SUPERVISOR_EMAIL_STAMP_EXCEPTION |
| BR-EK1-018 K | ek1.supervisor_phone.v1 | supervisor.phone normal telefon VEYA firma numarası yazılıyken dahili; boşsa yetkili kaşesi istisnası | SUPERVISOR_PHONE_MISSING, SUPERVISOR_PHONE_FORMAT, EXTENSION_NO_ORG_PHONE, SUPERVISOR_PHONE_STAMP_EXCEPTION |
| BR-EK1-019 H | ek1.org_stamp.v1 | org.stamp_region: imza/kaşe kutusu, firma veya ad+unvan kaşesi; ıslak + yapıştırılmamış | STAMP_MISSING, STAMP_WRONG_LOCATION, STAMP_KIND_INVALID, STAMP_PASTED |
| BR-EK1-020 H | ek1.supervisor_signature.v1 | supervisor.signature_region: kutu içi imza, kaşe yanında/üstünde olabilir; ıslak + yapıştırılmamış | SUPERVISOR_SIGNATURE_MISSING, SIGNATURE_WRONG_LOCATION, SIGNATURE_PASTED |
| BR-EK1-021 K | ek1.upload_deadline.v1 | student.approval_date, start_date, revision.uploaded_at: approval ≤ upload, start − upload ≥20 calendar days | APPROVAL_DATE_MISSING, APPROVAL_DATE_INVALID, APPROVAL_AFTER_UPLOAD, UPLOAD_TOO_LATE |
| BR-EK1-022 H | ek1.student_signature.v1 | student.signature_region: Öğrencinin Onayı kutusunda imza, ıslak + yapıştırılmamış | STUDENT_SIGNATURE_MISSING, SIGNATURE_WRONG_LOCATION, SIGNATURE_PASTED |
| BR-EK1-025 V | ek1.template_header.v1 | header beş alanın tek approved template row ile eşleşmesi; rev00 blank date valid | TEMPLATE_HEADER_MISMATCH, TEMPLATE_REVISION_MIXED |
| BR-EK1-026 K | ek1.workday_eligibility.v1 | declared_days=20 AND count=20 AND eligible academic window; S1 holiday policy | DECLARED_DAYS_INVALID, WORKDAYS_NOT_20, OUTSIDE_ACADEMIC_WINDOW, CALENDAR_UNKNOWN |

M23: DISABLED/REMOVED; M24: MERGED_INTO BR-EK1-000. Aktif kural kodu listesine veya label setine eklenmez.

## 8. Karmaşık kural uygulama ayrıntıları

### 8.1 Contact resolution (M7,8,17,18)
```text
if field is MISSING:
    inspect correct section's stamp evidence
    if relevant legible contact established: PASS under stamp exception
    if absence established: FAIL
    else: NEEDS_REVIEW
elif field is UNREADABLE or CONFLICT:
    NEEDS_REVIEW (do not treat as empty)
else:
    evaluate explicit field (stamp cannot rescue invalid written value)
```
M7 multi-number OR: geçerli aday varsa PASS; bütün adaylar açıkça invalid ise FAIL; bir aday belirsiz ve diğerleri invalid ise review. M18: standard contact valid → PASS bağımsız; açık dahili ve firm phone written presence → PASS; yok → FAIL; presence belirsiz → review. M7 FAIL olsa bile yazılı firma telefonunun M18 için geçerliliği ayrı politika: S1 “yazılıysa” der, M7 PASS zorunluluğu eklenmez. Yalnız bozuk/kısmi firma numarasının gerçekten firma telefonu sayılması Q-06; belirsizse review. Extension uzunluğu, extension-only format, multi-value yetkili telefonu S1'de tanımlı değil, ör. 10116 kabul edilen fixture; geniş regex uydurulmaz.

### 8.2 M21 — takvim günü, timestamp bağlama
```python
# approval, start, uploaded: verified local date; not UTC date truncation
def deadline_checks(approval, start, uploaded):
    return {
        "approval_not_after_upload": approval <= uploaded,
        "minimum_notice": (start - uploaded).days >= 20,
    }
```
uploaded = revision.uploaded_at'ın pinned business timezone'daki tarihi. Sunucu clock veya UI submit_at değil; immutable event. Onay tarihi validity önce değerlendirilir. M12 end-date bu maddeyi bloke etmez. Revizyon tekrar yükleme halinde hangi tarihin resmi "teslim" sayılacağı Q-06/Q-02; mevcut S1 yorumuna göre denetlenen revision uploaded_at, bunu resmi istisna gibi göstermemek gerekir. Örnek: 14.07.2026 upload, 03.08.2026 start → 20; 15.07 upload → 19. Cumartesi ve tatiller burada düşülmez.

### 8.3 M26 — workday ve academic window

S1 snapshot:
| Takvim yılı | eligible_start | eligible_end (dahil) | Not |
|---|---|---|---|
| 2023 | 08.07.2023 | 01.10.2023 | S1 2022–23 |
| 2024 | 15.06.2024 | 08.09.2024 | Kurban Bayramı 15–19 Haziran |
| 2025 | 21.06.2025 | 21.09.2025 | S1 2024–25 |
| 2026 | 15.07.2026 | 13.09.2026 | 15 Temmuz tatil; 30 Ağustos Pazar |
| 2027 | 03.07.2027 | UNKNOWN | 2027–28 takvimi S1'de henüz yok |

CalendarVersion kaynak ve yayın tarihi, coverage_start/end, eligible windows, holiday day list/full/half markers, calendar status, timezone, version/hash taşır. S1'de Kurban 2023 27.06–01.07, 2024 15.06–19.06, 2025 05.06–09.06, 2026 26.05–30.05, 2027 15.05–19.05. İlgili dönemlerde 15 Temmuz ve 30 Ağustos; 28 Ekim yarım gün / 29 Ekim kaynağa göre kayıt edilebilir, fakat yarım gün aritmetiği T. Resmi tatil coverage tam ve doğrulanmadan tüm boş günleri çalışma günü sayma. Akademik pencere varlığı tek başına tatil listesi completeness kanıtı değil. S1 yaz öğretimi listesi ayrı ret koşulunu açıkça belirtmez; yeni ret ekleme. Yurt dışı staj takviminin hangi ülkeye göre uygulanacağı T; yabancı flag yalnız M11'de geçerli olmasıyla M26 için takvim seçmez.

```python
# Pure pseudocode; calendar fully validated and required policies pinned.
def count_workdays(start, end, saturday, calendar):
    if start > end:
        raise InvalidDateOrder
    total = 0
    for day in inclusive_date_range(start, end):
        if day.weekday() == 6:           # Sunday
            continue
        if day.weekday() == 5 and not saturday:
            continue
        holiday = calendar.get_covered_day(day)
        if holiday == UNKNOWN or holiday == HALF_DAY_UNRESOLVED:
            raise CalendarCoverageUnknown
        if holiday == FULL_HOLIDAY:
            continue
        total += 1
    return total
```

M26 orchestrated predicate:
1. Bilinen declared_days farklı 20 → bağımsız FAIL; okunamayan → UNKNOWN.
2. Geçerli start ve end, start < end; aksi kesin ihlal veya unresolved.
3. Pencere içinde: eligible_start ≤ start AND end ≤ eligible_end. Kesin dışarıdaysa FAIL; eksik sınır olsa bile bilinen alt sınır ihlali FAIL.
4. Saturday flag ve kapsamı doğrulanmış calendar ile inclusive sayım; tam 20 şartı. Bilinen pencere dışı/yanlış declared days varsa gereksiz aralık iterasyonu yok. Takvim coverage eksikliği → NEEDS_REVIEW; independent violation varsa fail + coverage issue ayrı.
5. AND composition; sonuç yanında calculated days ve day-classification trace protected evidence. Çok büyük date span: runtime resource guard ile fail-fast, yeni idari süre sınırı değil. Açık akademik pencere ihlali zaten FAIL; belirsiz pencere + guard → review/error, PASS değil.

Örnekler (sentetik tarih fixture, S1 takvimine göre):
- 03.08–28.08.2026, H, 20 declared → 20.
- 20.07–21.08.2026, H, 20 declared → 25 → FAIL.
- 03.08–25.08.2026, E, 20 declared → 20 (3 tam 6 günlük hafta + Pazartesi/Salı).
- 15.07–11.08.2026, H → 19 (15 Temmuz çıkar); 16.07–12.08.2026 → 20.
- 21.09–13.10.2026 → akademik pencere ihlali.
- 2027 içindeki 20 iş günü hesaplanabilse de upper bound ve coverage bilinmiyorsa PASS olmaz.

### 8.4 M25 — template row consistency
| Canonical field | rev00 | rev01 |
|---|---|---|
| form.document_no | KDYS.FR.0296 | KDYS.FR.0296 |
| form.first_publish_date | 19.03.2025 | 19.03.2025 |
| form.revision_date | gerçekten boş | 08.07.2026 |
| form.revision_no | 00 | 01 |
| form.page_no | 1/1 | 1/1 |

VLM primary decision bütün header ROI üzerinde; doğrulanmış structured readings semantik sanity check: bir row bütünüyle eşleşmeli. Rev00 blank date MISSING olsa da expected value; hatalı sayılmaz. Beş alanın tek tek farklı row'dan geçmesi PASS değildir. “00” korunan string, integer 0'a cast etme. source row'larda yeni revision yoksa unknown/new template workflow Q-01; known in-scope S1 formda açık fark FAIL, okunamazlık review. Mode V korunur, K ablation ayrı config.

### 8.5 H composite (M19/M20/M22)

| Component | Required evidence | Outcome |
|---|---|---|
| correct_kind/location | exact ROI, visible kind; M19 firma/isim+unvan kaşesi | TRUE/FALSE/UNKNOWN |
| wet_visual_consistency | ink intensity/stroke/edge/overlap indicators, image quality | TRUE/FALSE/UNKNOWN |
| not_pasted_visual | rectangle/background, sharp edge, resolution indicators | TRUE/FALSE/UNKNOWN |
| not_pasted_structure | PDF image/object placement, clipping/transforms, whole-page scan distinction | TRUE/FALSE/UNKNOWN |
| not_exact_duplicate | authorized versioned corpus search of matching ROI; actual comparison scope | TRUE/FALSE/UNKNOWN |

M19 all conditions; M20/M22 independently all conditions. Tek scan image nesnesi tüm sayfayı kapsıyorsa ayrı imza image'i olduğu sonucuna otomatik varma. Görsel veya yapısal ipucu gerçek ıslak imza doğrulaması değildir. Aynı image hash tek başına yanlış ROI/aynı revision tekrarını farklı belge sanmamalı; exclude same original/version family, source-specified cross-document exact check, match geometry and evidence. Benzerlik skoru exact duplicate değildir; policy threshold yoksa sadece review signal. Cross-corpus comparison izin/coverage yoksa “match yok” iddiası yok. Açık yapıştırma kanıtı veya yanlış kutu kesin FAIL; ıslaklık kanıtı yetersiz, ayrı image bulunmaması tek başına PASS değildir. Bileşenler birbirine zıt ve çözülmemişse review. PDF structural crash ERROR; varsa doğrulanmış bağımsız ihlal korunur. S1 research kararları insan referansı ile karşılaştırılır, cihaz fiziksel imza doğrulamıyor.

## 9. Reason catalogue ve kullanıcıya sunum

Katalog enum/translation resource olarak versioned. §7 reason listesi + aşağıdaki ortak kodlar; API string allowlist, freeform PII yok.

| Code | Disposition / kullanım | Güvenli mesaj |
|---|---|---|
| RULE_SATISFIED | DECIDED PASS | Madde koşulları karşılandı. |
| FIELD_UNREADABLE | NEEDS_REVIEW | İlgili alan güvenilir biçimde okunamadı. |
| FIELD_CONFLICT | NEEDS_REVIEW | Alanın gözlemleri birbiriyle uyuşmuyor. |
| DEPENDENCY_UNRESOLVED | NEEDS_REVIEW | Gerekli önkoşul değerlendirilemedi. |
| CALENDAR_UNKNOWN | NEEDS_REVIEW | Yetkili takvim kapsamı eksik. |
| POLICY_UNCONFIRMED | NEEDS_REVIEW | Bu sınır durum için resmi yorum gerekli. |
| VISUAL_EVIDENCE_INCONCLUSIVE | NEEDS_REVIEW | Görsel kanıt hüküm vermeye yeterli değil. |
| CORPUS_COVERAGE_UNKNOWN | NEEDS_REVIEW | Yetkili karşılaştırma kapsamı eksik. |
| WET_INCONSISTENT | DECIDED FAIL (kanıtlı) | Islak imza/kaşe için tanımlı görsel ölçüt karşılanmadı. |
| EXACT_DUPLICATE_CONFIRMED | DECIDED FAIL (kanıtlı) | Yetkili kapsamda birebir görüntü tekrarı bulundu. |
| OUTSIDE_EK1_SCOPE | NOT_APPLICABLE | Belge EK-1 araştırma kapsamı dışında. |
| PACK_UNAVAILABLE | NEEDS_REVIEW / run issue | Bu belge türü için onaylı kural paketi yok. |
| RULE_SCHEMA_INVALID | ERROR | Kural tanımı veya çıktı şeması geçersiz. |
| MODEL_TIMEOUT | ERROR | Yerel görsel değerlendirme zamanında sonuçlanmadı. |
| FORENSIC_FAILURE | ERROR | PDF incelemesi teknik olarak tamamlanamadı. |
| EVIDENCE_INTEGRITY_ERROR | ERROR | Sonucun kanıt bağlantısı doğrulanamadı. |
| NOT_RUN_GATE | NOT_EVALUATED | Kural açık yürütme kapısı nedeniyle çalışmadı. |
| NOT_RUN_CANCELLED | NOT_EVALUATED | Denetim sonlandırıldığı için kural çalışmadı. |

Şüphe durumunda kullanıcıya hangi alan/kanıt incelenmeli gösterilir. Güvenli açıklama {rule_title, reason_code, localized_text, evidence_count} üzerinden; asıl değer authorized detail endpoint. “AI tespit etti” kesin sahtecilik iddiası oluşturmaz. V/H confidence kalibre edilmediyse yüzde kesinlik biçiminde sunulmaz.

## 10. Persistence / runtime ve ölçüme aktarım

05 intelligence tabloları ve 06 stage sözleşmesi tekrar kullanılmalı. rule_definitions stable codes; rule_versions params/dependency_rule_codes/source_ref/hash; rule_pack_versions immutable release; rule_pack_entries membership/order; model_profiles, audit_runs, field_observations, evidence_refs, rule_results, rule_result_evidence. Yeni tablo gerektiren bir karar bu şartnameyle kesinleşmiş değildir.

- UQ(audit_run,rule_definition) + result_kind PACK/ROUTING integrity. Modelden gelen UUID ve path reddedilir.
- Ledger plan pin sonrası, local job staging ile evaluate; evidence same run/revision. Atomic short transaction finalization; attempt fencing, idempotency; stale attempt commit reddi.
- Run status COMPLETED (her applicable madde kararlandı; FAIL içerebilir), PARTIAL (unresolved/error), FAILED (anlamlı pipeline yürütülemedi), CANCELLED. Scope-excluded run için route outcome ve scope metadata ayrı; run status araştırma label değil.
- Commission ortak kararı ayrı record. RuleResult değişmez; yeni review veya yeni audit id. Benchmark 08 için document_revision/rule_version/label version/evaluation_run eşleşmesi, excluded flag ve reasons; abstain/error/skip coverage ayrı. Kural motoru ortak referans etiketini görmemeli.
- Safe metrics: duration per rule/mode, disposition counters, review reason, extraction coverage, registry version. Belge ham metni, kimlik, imza resmi, telefon/e-posta ve raw prompt general log'a yazılmaz.
- Runtime fault isolation: VLM timeout yalnız ilgili görsel/reading task'ını etkiler; bağımsız K koşullarında güvenilir observation varsa devam. Aynı model çağrısı bounded retry; reason ve attempt izi korunur, PASS elde edene kadar retry yok.

## 11. Acceptance fixtures ve test planı (henüz çalıştırılmadı)

Her satırın testi versioned synthetic fixture ve expected disposition/decision ile tutulur. P=DECIDED PASS, F=DECIDED FAIL, R=NEEDS_REVIEW, X=NOT_APPLICABLE, E=ERROR. V/H fixture sonuçları yalnız görüntü ve yapısal evidence hazırlanıp model profiliyle çalıştırılınca doğrulanabilir; unit test adapter stub gerçek model başarısı değildir. Kimlikler sentetik; e-postalar example.test; source örnek numaraları gerçek 19 PDF varlığını göstermez.

| Fixture ID | Madde | P / uygun | F / yanlış | Boundary / review |
|---|---|---|---|---|
| RE-T000 | M0 | EK-1 + Yaz başlık | EK-1 + Dönem İçi | tutarlı EK-1A→X; header bulanık→R |
| RE-T001 | M1 | 202613709001, eval 2026 | 201413709001; 11 digit; yanlış 13709 | 201513709001 P; 202713709001 F |
| RE-T002 | M2 | Ayşe Yılmaz | A. Yılmaz; Ayşe2 Yılmaz | yalnız tek ad F; unreadable R |
| RE-T003 | M3 | synthetic checksum valid; 99+uyruk valid fixture | checksum altered; leading 0; 99 missing uyruk | 99 uyruk unreadable R; tolerated suffix P |
| RE-T004 | M4 | demo@example.test + synthetic 5xx pattern | boş mobile; sabit telefon; 2 @ | internal whitespace F; kaşe rescue yok |
| RE-T005 | M5 | alan içinde firma adı kaşesi | gerçek boş, kaşe yok | kaşe adı okunamıyor R; wrong ROI F (başka içerik yoksa) |
| RE-T006 | M6 | okunabilir herhangi dolu faaliyet | "-" | içerik değerlendirilmez; bulanık R |
| RE-T007 | M7 | 444 ile başlayan 7 digit; mixed valid/invalid; stamp exception | 7 digit non-444; dolu invalid + geçerli kaşe | mixed invalid/unknown R |
| RE-T008 | M8 | valid email; boş + ilgili valid kaşe | boş + kaşe yok; dolu invalid + kaşe valid | kaşe alanı unreadable R |
| RE-T009 | M9 | elli; 50 | 0; boş; sayı olmayan yazı | silik sayı R |
| RE-T010 | M10 | 2 Bilgisayar Mühendisi; 10 Elektronik,20 Makine | sadece 18; 0 Makine | alan okunamıyor R |
| RE-T011 | M11 | H, Hayır, E, Evet | "-" | iki çelişkili candidate R |
| RE-T012 | M12 | 03.08–28.08.2026 | aynı gün; ters; 31.02 | 29.02.2024 valid; 29.02.2026 F |
| RE-T013 | M13 | Evet; Hayır | boş | belirsiz çift işaret R |
| RE-T014 | M14 | H | "yok" | okunamaz R |
| RE-T015 | M15 | Doç. Dr. Hüseyin Güneş; H. Alper Yılmaz | rakamlı ad | unvan-only F; tanımsız unvan R |
| RE-T016 | M16 | Daire Başkanı isim kaşesinde | boş | unvan unreadable R |
| RE-T017 | M17 | valid email; ilgili kaşe istisnası | boş no stamp; dolu invalid | org stamp başka bölüm R/F kanıta göre (yokluğu kesin F) |
| RE-T018 | M18 | standard phone; dahili 10116 + org phone yazılı | dahili + firma telefonu yok; dolu invalid | org phone unreadable ile dahili R; M7 error + normal tel P |
| RE-T019 | M19 | doğru tür/box/wet/not-pasted tüm evidence | yok; yapıştırılmış kaşe | corpus unknown R; whole-page image alone R |
| RE-T020 | M20 | box içi imza (üst/yan), tüm evidence | kutu dışında; ayrı yapıştırılmış image | M19 F ile M20 P bağımsız |
| RE-T021 | M21 | 14.07 upload/approval, 03.08 start | 15.07 upload; approval after upload | exactly 20 P; end invalid iken start valid ile karar |
| RE-T022 | M22 | öğrenci kutusunda tüm evidence | imza fotoğrafı yapıştırılmış | forensic crash E; düşük görüntü kalitesi R |
| RE-T025 | M25 | full rev00 (blank rev date); full rev01 | no 01 + blank date; değiştirilmiş publish date | header unreadable R |
| RE-T026 | M26 | §8.3 20-day H/E cases | 25 day; declared 19; out of window | 2027 upper bound missing R; holiday and Sat tests |

Telefon fixture gerçek kişiyle eşleştirilmez; test verisinde üstteki format örnekleri yalnız sentetik üretim şablonu. Tablo, test implementasyonunun minimum kapsamıdır; F/R alternatifleri ayrı vakalara bölünür, oracle belirsiz bırakılmaz. M17 wrong-section stamp örneğinde yalnız gerçek doğru-section absence doğrulanmışsa F, yokluk belirsizse R. V/H tests visual evidence controlled fixtures, raw result ve confidence değil, validated observable findings ölçer.

### 11.1 Cross-cutting test IDs

| ID | Test | Beklenen |
|---|---|---|
| RE-X01 | Active ids exact set | 25; 18 K/4 V/3 H; M23/M24 excluded |
| RE-X02 | Wrong validator key/mode/schema, missing source | publish blocked |
| RE-X03 | DAG cycle/missing node/duplicate | publish blocked |
| RE-X04 | M0 executed before pack | single ROUTING row; duplicate rejected |
| RE-X05 | M0 version incompatible with pack | no pack execution, explicit issue |
| RE-X06 | Consistent EK-1A/unknown type | no invented EK-1 PACK rows |
| RE-X07 | Model output omits field / invalid evidence id | not MISSING; schema/error/review |
| RE-X08 | Known invalid + independent unknown | evidence-backed FAIL; issue preserved |
| RE-X09 | Multi-phone valid OR invalid | PASS; if only UNKNOWN + invalid → R |
| RE-X10 | Normalization regression, leading zeros | no digit correction or template rev loss |
| RE-X11 | Uploaded timestamp local date boundary | M21 pinned timezone correct |
| RE-X12 | 20 calendar vs working days | M21 not using holiday schedule |
| RE-X13 | Calendar date endpoints, holidays, Saturday | M26 inclusive; no weekend double subtract |
| RE-X14 | Calendar missing/half-day/foreign unsupported | review if needed; no invented weekdays |
| RE-X15 | Snapshot after new calendar/pack | old run unchanged; new run explicitly pinned |
| RE-X16 | Rollback and previous code compatibility | selected previous known version; old audit retained |
| RE-X17 | One V/H error, independent K | independent outcomes retained; PARTIAL |
| RE-X18 | Cancellation, worker retry, stale lease | no duplicates, ledger and terminal state consistent |
| RE-X19 | PII in model output/prompt injection | reject extra schema; no external actions/raw logs |
| RE-X20 | Cross-revision evidence / inaccessible corpus | no unauthorized refs; error/review |
| RE-X21 | Shared signature ROI but independent predicates | M19/M20 not forcibly equal |
| RE-X22 | Research label hidden from engine | primary inference blind; eligibility metadata passed separately |
| RE-X23 | New EK-1A draft or new rule | no effect on published EK-1 behavior |
| RE-X24 | Deterministic replay fixed context/observations | K result + reason + findings stable excluding timing |

### 11.2 Property-based / mutation tests
- öğrenci no: generated valid prefix/year, mutate each required fixed digit/length; boundary year; ASCII vs lookalikes.
- identity: generate arbitrary synthetic body, derive checksum, mutate single final digit; checksum algebra and leading zero. No lookup.
- date: valid leap day vs invalid; same-date/order; year boundary, local midnight.
- workdays: compare known covered small intervals against independent day-table oracle; increasing interval by one covered working day increments count by exactly one; toggling Saturday adds only eligible nonholiday Saturdays; Sunday/holiday overlap counted once. Reject unknown calendar instead of relying on empty set.
- stamp: explicit field invalid plus stamp valid remains invalid; blank plus correctly located evidence accepted; unrelated stamp can't rescue.
- pack: mutate graph and membership, change hash/build, unexpected fields and retired IDs; publication gate.

## 12. Repo ownership ve implementation slices

03/06 repo boundaries korunur; aşağıdaki module naming örneği, mevcut kod tree görülmediğinden kesin path değil:
```text
backend/app/modules/intelligence/
  rules/
    contracts.py          # RuleInputs, Candidate, Reason
    registry.py           # allowlisted implementations
    pack_service.py       # validate / publish / resolve
    scheduler.py          # dependency DAG + ledger
    normalization/
      names.py identity.py contact.py dates.py flags.py
    validators/
      ek1/                # K rule implementations
    visual/               # V adapter (06)
    hybrid/               # H composition (06)
    calendars/            # snapshot provider
    result_verifier.py
tests/
  unit/rules/
  integration/rules/
  fixtures/synthetic/ek1/ # manifest, protected non-PII assets
```
Existing repo layout ile uyumlandır; duplicate DB/model runtime oluşturma. Coding order (proposed):
1. Contracts + registry + active id manifest; fixture oracle and schema tests.
2. Normalizers + 18 K validators on prepared typed observations; rule tests and dependency handling.
3. Calendar snapshot/replay + M21/M26 boundaries.
4. V/H adapters using 06 local model and PDF findings; stub unit tests then real model benchmark.
5. Pack publish + DB membership/fencing + API result integration; integration/regression.
6. New document onboarding workflow and authorized staff review integration.

## 13. Yeni belge veya yeni madde nasıl eklenir?

EK-1A, staj defteri ve diğer zorunlu belgelerin kapsamı S2 gereği sistem içinde tasarlanır. Bu adım resmi evrak listesini/kurallarını kesinleştirmez. Kaynak geldiğinde:
1. DocumentType ve template inventory doğrula (Q-01), release source identity ve ROI mapping.
2. SRS yeni BR kimlikleri; ayrı namespace (ör. BR-EK1A-xxx yalnız örnek), versioned criteria; ortak helper reuse ancak bu türün resmi kurallarına uyuyorsa.
3. K/V/H uygunluk kararı, field schema, graph, reason; gerekiyorsa yeni validator key/code, source refs.
4. Synthetic golden fixtures, allowed actual samples and benchmark criteria separately.
5. Draft pack → validation → review → publication; new route compatibility and permission.
6. Old EK-1 regression and impact report; no retroactive result overwrite.
7. Extra source gelmezse: full workflow için placeholder document intake + manual review, açık PACK_UNAVAILABLE. Eksik resmi kural varlığında "otomatik denetlendi" iddiası yok. Dönem ödevindeki zorunlu kapsam eksikliği olarak raporla ve kaynağı iste.

## 14. ADR özeti ve açık kararlar

| ADR | Öneri | Alternatif ve trade-off |
|---|---|---|
| RE-ADR-01 | Typed registry + declarative validated params | Fully dynamic DSL esnek ama güvenlik/scope maliyeti; sonra kontrollü DSL düşünülebilir |
| RE-ADR-02 | RuleVersion + PackVersion immutable | tek global current rules basit ama geçmiş audit kaybolur |
| RE-ADR-03 | Observation states + dispositions distinct | bool-only source benchmark basit fakat belirsizliği gizler |
| RE-ADR-04 | Typed-input dependency, no blanket fail | pass-gated DAG kolay ama yanlış downstream skip |
| RE-ADR-05 | Pinned date/calendar snapshots | canlı takvim daha güncel ama replay kırılır |
| RE-ADR-06 | K/V/H primary methods kept distinct | her şeyi modelle/kodla yapmak ablation olabilir ama S1 yöntemi değişir |
| RE-ADR-07 | Human review separate | otomatik idari karar güçlü otomasyon ama kaynak/authority desteklemiyor |

| Open | Bekleyen karar | Etki / interim |
|---|---|---|
| Q-01 | EK-1A ve diğer resmi doküman/kurallar, template ROI örnekleri | draft onboarding, no fabricated pack |
| Q-02/Q-06 | M0 conflict sonrasında diğer maddeler; revision teslim timestamp istisnası | stop/review proposal, revision upload S1 interpretation |
| Q-06 | Kısa/dahili parsing, phone prefix/kaşe malformed contact, ad/unvan/tokenizasyon, E/H casing | strict confirmed patterns; unknown review |
| Q-06 | Yarım gün, foreign calendar, yaz öğretimi, 2027 bitiş ve holiday completeness | no default/automatic pass |
| Q-06 | H inconclusive signal and corpus interpretation | human review; visual consistency only |
| Q-03/Q-04 | ortak etiket inclusion/exclusion bilgisi, 19 örnek ve izin | synthetic tests only until authorization |
| Q-05/Q-07 | CPU/GPU model, runtime, threshold and throughput | benchmark selection later |
| Q-08 | A/B/C/D veri politikası | synthetic development; real PII not consumed yet |
| Q-09 | teslim süresi/kabul eşikleri | evaluation and release gates pending |

## 15. Definition of Done

- [ ] 25 active IDs, correct modes, source references, retired rules excluded.
- [ ] Rule registry, schema and immutable publication/rollback implemented and tested.
- [ ] Normalization provenance and verified typed observations; field ambiguity safe.
- [ ] All K unit tests and properties passed; calendar independent oracle and boundary tests passed.
- [ ] Actual local V/H test profiles measured, scoped evidence verified; mock is not scientific result.
- [ ] DB membership/routing/lease/integrity and idempotency integration tests passed.
- [ ] All 25 rule fixtures positive/negative/boundary with deterministic expected outcomes; ambiguity oracle approved.
- [ ] In-scope ledger, disposition and human review separation verified.
- [ ] New official rules can be onboarded without modifying historical audit or published pack.
- [ ] Pending official documents and Q decisions tracked; no unsupported claims about full automation.
- [ ] 08 evaluation contracts receive exact rule/version, scope, decision coverage and label inclusion metadata.

**Sonraki doküman:** 08-DATASET-AND-EVALUATION.md — fixture generation, source/label manifest, synthetic vs authorized real datasets, split/leakage control, per-rule binary measures and coverage, common commission decisions, model experiments and acceptance reporting.

**Referanslar:** S1 denetim_kurallari.html (17.10.2026 v1, source document); 01-SCOPE-AND-REQUIREMENTS.md §4, §8–11; 02-DOMAIN-MODEL.md; 03-SYSTEM-ARCHITECTURE.md; 04-INTERNSHIP-WORKFLOW.md; 05-DATABASE-DESIGN.md §9; 06-AI-ENGINE-ARCHITECTURE.md §6–14, §16–21. Bu doküman mimari/uygulama sözleşmesidir, çalıştırılmış sistem veya model performans raporu değildir.
