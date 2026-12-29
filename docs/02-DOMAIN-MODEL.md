# Akıllı Staj Süreç Yönetim Sistemi — Domain Model

| Alan | Değer |
|---|---|
| Doküman ID | DOMAIN-001 |
| Sürüm | 0.1.0 |
| Tarih | 26.12.2026 |
| Durum | PROPOSED — domain tasarım taslağı |
| Önceki dokümanlar | 00-PROJECT-CHARTER.md, 01-SCOPE-AND-REQUIREMENTS.md |
| Sonraki dokümanlar | 03-SYSTEM-ARCHITECTURE.md, 04-INTERNSHIP-WORKFLOW.md, 05-DATABASE-DESIGN.md |

## 1. Amaç ve tasarım sınırı

Bu belge, SRS v0.1.0 içindeki 27 fonksiyonel gereksinim, 14 NFR ve 25 EK-1 iş kuralını domain sahipliği, kavramsal ilişkiler ve değişmez kurallar (invariants) üzerinden somutlaştırır. DDD (Domain-Driven Design) uygulanır; ancak her bounded context ayrı mikroservis veya her kavram ayrı veritabanı tablosu değildir. Bu belge fiziksel ERD, API sözleşmesi veya kesin iş akışı değildir.

Kaynak ve statüler:
- **CONFIRMED:** S1 (denetim_kurallari.html, 17.10.2026 v1) veya S2 (kullanıcının 26.12.2026 kapsam cevapları).
- **PROPOSED:** S3, bu tasarım; SRS'nin önerilen davranışlarıyla tutarlı.
- **PENDING:** Resmi iş kuralı veya teknik tercih henüz doğrulanmadı.

EK-1A ve diğer zorunlu evrakların kapsamı kesin; şablonları, zorunlu alanları, aktörleri ve karar kuralları PENDING. EK-1'in öğrenci/telefon/takvim kuralları diğer belge türlerine kendiliğinden miras alınmaz. Üretim veri izinleri, teknoloji stack'i, veritabanı/motor/AI modeli ve kesin durum geçişleri bu aşamada kilitlenmez.

## 2. Ubiquitous Language — ortak domain sözlüğü

| Terim | Kesin anlam / sınır |
|---|---|
| Student / Öğrenci | Başvurunun sahibi olan domain kişisi; kullanıcı hesabıyla aynı kavram değil. |
| User / Kullanıcı | Kimlik doğrulaması ve erişim yetkileri olan sistem aktörü. |
| Organization / Kurum | Staj yapılacak firma/kurum; öğrenci başvurusundan bağımsız tanımlanabilir. |
| Internship Application / Başvuru | Öğrencinin belirli bir staj türü, kurum ve tarih aralığı için yaptığı işlem. |
| Internship Type | Staj sürecinin türü; belge koduyla aynı değildir. İlk adaylar yaz/dönem içi, gerçek enum ve diğer türler PENDING. |
| Document Type | Belge sınıfı, ör. EK-1 veya EK-1A. |
| Document Requirement | Belirli staj türü/aşama için gerekli belgenin sürümlü tanımı; kural paketinden farklıdır. |
| Document | Başvuruya veya izinli benchmark girdisine bağlı mantıksal belge. |
| Document Revision | Belgenin değiştirilemez yükleme örneği; dosya hash'i, yükleme zamanı ve revision kimliği vardır. |
| Template Version | Formun resmi revizyon bilgilerini temsil eden şablon. |
| Rule Definition | Mantıksal denetim kuralı; kalıcı rule_id, ör. BR-EK1-026. |
| Rule Version / Rule Pack | Kuralın uygulanabilir sürümü ve ilgili belgede çalışacak sürümlü kural kümesi. |
| Extraction | Ham/normalize alan değerinin belgeden elde edilmesi. Öğrenci profilindeki veriye eşit sayılmaz. |
| Audit Run | Belirli belge revision'ı ve sürüm bağlamı için bir denetim çalıştırması. |
| Rule Result | Tek audit run içindeki tek aktif kuralın karar/gerekçe/kanıt ve operasyon durumu. |
| Commission Review | Yetkili komisyonun ürün iş akışındaki değerlendirmesi. |
| Reference Label | Akademik kıyasın madde bazında ortak komisyon etiketi; ürün kararı değildir. |
| Evaluation Run | Bir veri kümesindeki AI sonuçlarını referans etiketlerle bilimsel karşılaştırma. |
| Evidence | Belgenin bir alan veya region'ı, doğrulayıcı çıktısı ve/veya PDF nesnesi kaynağına referans. |
| Audit Event | Sistemdeki güvenlik/işlem olayının iz kaydı; Audit Run ile aynı şey değildir. |

## 3. Subdomain ve bounded context haritası

| Context ID | Bounded context / kategori | Sahip olduğu domain | SRS izleri |
|---|---|---|---|
| BC-01 | Identity & Access — Generic | Kullanıcı, rol/yetki, nesne erişim kapsamı | FR-002; NFR-003,004 |
| BC-02 | Student & Organization Registry — Supporting | Öğrenci ve firma profilleri, firma yetkili verileri | FR-003,004 |
| BC-03 | Internship Lifecycle — Core | Başvuru, dönem ve süreç türü, revizyon isteği, idari/aktif/sonrası aşama ve durum geçmişi; akademik takvim politikası | FR-001,005,013,015–019 |
| BC-04 | Document Management — Supporting | Belge envanteri, zorunlu belge tanımları, dosya sürümü; şablon ve belge türü yönlendirme | FR-006,007,009,010,018,027 |
| BC-05 | Document Intelligence & Rules — Core | Kural paketleri, validators, extraction, yerel AI denetimleri, PDF kanıtı, madde sonuçları | FR-007–012,015,021,024,027 |
| BC-06 | Commission Review — Core | Ürün değerlendirmesi, revizyon ve yetkili insan kararı, karar geçmişi | FR-013,014,019,026 |
| BC-07 | Research & Evaluation — Core (akademik) | Sentetik/gerçek dataset, ortak referans etiket, değerlendirme çalıştırması, metrik | FR-022,023,025,026 |
| BC-08 | Notification & Audit Trail — Generic/Supporting | Bildirim, read-model raporlama ve güvenlik/işlem olayları | FR-020,024; NFR-012 |

Karar D-DOM-001: Bu sekiz sınır mantıksaldır; başlangıç önerisi tek uygulama içindeki modüller + gerektiği yerde background worker. Bir context'in tablolarına başka context doğrudan yazmaz; uygulama servisleri, tanımlı komut/sorgu arayüzleri veya versioned DTO kullanılır. DDD'yi gereksiz katman, distributed event bus ya da servis sayısı üretmek için kullanma. Bu tercih orta güvenlidir; ekip/donanım/bağımsız ölçekleme ihtiyacı değişirse 03-SYSTEM-ARCHITECTURE.md içinde yeniden değerlendirilir.

### Context map (kavramsal bağımlılık, deployment diyagramı değil)

```mermaid
flowchart TD
  IA["BC-01 Identity & Access"]
  REG["BC-02 Student & Organization Registry"]
  LC["BC-03 Internship Lifecycle"]
  DOC["BC-04 Document Management"]
  AIR["BC-05 Document Intelligence & Rules"]
  REV["BC-06 Commission Review"]
  RES["BC-07 Research & Evaluation"]
  AUX["BC-08 Notification & Audit Trail"]
  IA -->|Yetki kontrolü| LC
  IA -->|Yetki kontrolü| DOC
  IA -->|Yetki kontrolü| REV
  IA -->|Yetki kontrolü| RES
  REG -->|Kimlik ve versiyonlu snapshot| LC
  LC -->|Gerekli belge planı / scope| DOC
  LC -->|Takvim ve staj bağlamı| AIR
  DOC -->|Değişmez belge revision referansı| AIR
  AIR -->|Madde sonuçları ve kanıt| REV
  DOC -->|Güncel belge planı durumu| REV
  REV -->|Yetkili karar / revizyon talebi| LC
  AIR -->|AI sonucu manifesti| RES
  DOC -->|İzinli veya sentetik dataset örneği| RES
  LC -->|Domain olayları| AUX
  AIR -->|Denetim olayları| AUX
  REV -->|Karar olayları| AUX
```

Oklar bilgi/kontrat akışını gösterir, zorunlu senkron servis çağrısı değildir. Access control yalnız çizilen dört modülde değil, tüm girişlerde ve hassas nesne erişimlerinde uygulanır. Araştırma sonuçları ürün kararına otomatik geri yazılmaz. Domain event persistence, kuyruk/outbox tasarımı sonraki sistem mimarisinde netleşir.

## 4. Aggregate sınırları ve domain sahipliği

Aggregate, transaction içinde tutarlı olması gereken nesne grubudur. Aggregate Root dış dünyaya değişiklik için tek giriş sağlar. Aşağıdaki kökler önerilmiştir; fiziksel tablo sayısı değildir.

| Aggregate Root / sahibi | İçerdiği veya yönettiği kavramlar | Değişmez sınır ve yaşam döngüsü |
|---|---|---|
| UserAccount (BC-01) | UserId, status, RoleAssignment, PermissionScope | Hesap devre dışı olsa bile geçmiş kayıtların aktör referansı korunur. Yetki backend'de kontrol edilir. |
| StudentProfile (BC-02) | StudentId, öğrenci numarası, kişi ve iletişim alanları | Kişisel veriye yalnız yetkili erişim; geçmiş başvuru snapshot'ı güncel profil değişince değişmez. |
| Organization (BC-02) | OrganizationId, kurum profili, authorized contacts | Kurum profilindeki güncelleme daha önce yüklenmiş formun içeriğini değiştirmez. Firma portalı varsayılmaz. |
| InternshipApplication (BC-03) | ApplicationId, StudentId, staj türü, tarih aralığı, kurum/profil snapshot referansı, durum, status history, required-document plan ref | Geçiş tek yetkili command ile; optimistic concurrency; nihai insan kararı olmadan AI onayı yasak. |
| InternshipProcessPolicy (BC-03) | ProcessPolicyVersion, aşama/guard tanımları, gereklilik plan referansları | Yayımlanmış politika değiştirilemez; yeni sürüm açılır. Resmi akış PENDING. |
| AcademicCalendarVersion (BC-03) | CalendarId/revision, akademik yıl, kurum/kapsam, uygun dönem sınırları, tatil girdileri | Her denetim belirli sürüme bağlanır; eksik sınır bilinmiyor olarak kalır. |
| DocumentCatalog (BC-04) | DocumentType, TemplateVersion, DocumentRequirementPlanVersion | Bilinmeyen belge türü için otomatik resmi kabul yok; gereklilik planı sürümleri eski başvuruyu sessizce değiştirmez. İlk etapta katalog tanımları küçük konfigürasyon olabilir. |
| Document (BC-04) | DocumentId, bağlam (operasyonel/benchmark), declared type, DocumentRevision, current revision ref | Her yeni yükleme benzersiz revision; önceki hash ve upload time korunur. Benchmark dosyası gerçek başvuru gibi davranmaz. |
| RulePackVersion (BC-05) | RulePackId/version, RuleDefinition/RuleVersion referansları, active rules, validator binding, applicability | Belge türü ve şablon uyumlu; ID çakışması yok; test edilmemiş paket yayımlanmaz. |
| AuditRun (BC-05) | RunId, revision ref, processing snapshot, extraction results, RuleResult, EvidenceReference | Denetim bağlamı sabit; terminal çıktı sonradan değiştirilmez; yeni değerlendirme yeni run'dır. Aynı job tekrarında tek mantıksal sonuç. |
| CommissionReview (BC-06) | ReviewId, application id/version, reviewed revision refs, audit refs, ReviewDecision, reason, reviewer scope | Karar güncel onaylanmış belge setine bağlı; stale review nihai geçişi tetiklemez. Önceki AI sonucu korunur. |
| DatasetManifestVersion (BC-07) | DatasetId/version, record list, split, provenance, parent group, data policy reference | Sentetik ve gerçek set ayrılır; yakın kopya ve aynı orijinal farklı split'lere sızmaz. |
| ReferenceLabelSetVersion (BC-07) | ReferenceLabel, source/provenance, inclusion state, revision + rule version refs | Ortak etiket bağımsız üye etiketi olarak sunulmaz; değişiklik yeni set sürümü oluşturur. |
| EvaluationRun (BC-07) | EvaluationRunId, dataset/label set versions, audit run refs, metric snapshot, exclusions | Değerlendirme eligibility/coverage kayıtlı; model sonuçlarını, etiketleri veya başvuru durumunu değiştiremez. |

Notification ve AuditEvent (BC-08) için ilk aşamada bağımsız aggregate framework gereksiz: yetkilendirilmiş kayıt ve idempotent bildirim servisi yeterli olabilir. Yükleme dosya deposu, model runtime, job scheduler, OCR, PDF parser gibi altyapı bileşenleri domain entity değildir.

## 5. Kavramsal ilişkiler ve kardinaliteler

Bu diyagram, aggregate sınırlarının içindeki tüm nesneleri değil, kritik mantıksal referansları gösterir. İlişkinin varlığı fiziksel foreign key ya da servis sınırı kararı değildir.

```mermaid
erDiagram
  STUDENT_PROFILE ||--o{ INTERNSHIP_APPLICATION : owns
  ORGANIZATION ||--o{ INTERNSHIP_APPLICATION : referenced_by
  PROCESS_POLICY_VERSION ||--o{ INTERNSHIP_APPLICATION : governs
  REQUIREMENT_PLAN_VERSION ||--o{ INTERNSHIP_APPLICATION : defines_requirements
  INTERNSHIP_APPLICATION o|--o{ DOCUMENT : contains
  DOCUMENT_TYPE ||--o{ DOCUMENT : classifies
  DOCUMENT ||--|{ DOCUMENT_REVISION : versions
  DOCUMENT_TYPE ||--o{ TEMPLATE_VERSION : defines
  TEMPLATE_VERSION o|--o{ DOCUMENT_REVISION : recognized_as
  DOCUMENT_REVISION ||--o{ AUDIT_RUN : inspected_by
  RULE_PACK_VERSION ||--o{ AUDIT_RUN : executes
  CALENDAR_VERSION o|--o{ AUDIT_RUN : contextualizes
  RULE_PACK_VERSION ||--|{ RULE_PACK_ENTRY : contains
  RULE_VERSION ||--o{ RULE_PACK_ENTRY : pinned_by
  AUDIT_RUN ||--o{ RULE_RESULT : produces
  RULE_VERSION ||--o{ RULE_RESULT : evaluated_as
  RULE_RESULT ||--o{ EVIDENCE_REFERENCE : supported_by
  INTERNSHIP_APPLICATION ||--o{ COMMISSION_REVIEW : reviewed_by
  COMMISSION_REVIEW ||--o{ REVIEWED_DOCUMENT : records
  DOCUMENT_REVISION ||--o{ REVIEWED_DOCUMENT : reviewed_revision
  DATASET_MANIFEST_VERSION ||--o{ DATASET_ITEM : includes
  DOCUMENT_REVISION ||--o{ DATASET_ITEM : sample
  REFERENCE_LABEL_SET_VERSION ||--o{ REFERENCE_LABEL : contains
  DOCUMENT_REVISION ||--o{ REFERENCE_LABEL : annotated
  RULE_VERSION ||--o{ REFERENCE_LABEL : labels
  DATASET_MANIFEST_VERSION ||--o{ EVALUATION_RUN : assessed_on
  REFERENCE_LABEL_SET_VERSION ||--o{ EVALUATION_RUN : compared_with
  EVALUATION_RUN ||--o{ EVALUATION_ITEM : compares
  AUDIT_RUN ||--o{ EVALUATION_ITEM : evaluated_run
```

Kardinalite notları:
- `INTERNSHIP_APPLICATION o|--o{ DOCUMENT`: belge, operasyonel modda tam 1 başvuruya; benchmark modunda hiçbir başvuruya bağlıdır. Bu XOR bağlam kuralıdır. Dataset item gerçek dosyayı kopyalamak zorunda değildir; yetkili erişim referansı kullanır.
- Her yüklenmiş Document en az bir revision taşır. Dosyası olmayan zorunlu belge slotu bir Document değil, plan gerekliliğinin karşılanmamış olmasıdır.
- DocumentType diyagramda sınıflandırma referansı olarak gösterilmiştir: tanınmayan belgeler için UNKNOWN / unassigned tür kullanılır; kullanıcı declared type ile AI classified type ayrı tutulur. UNKNOWN resmi şablon/kural paketi değildir.
- TemplateVersion opsiyoneldir: tanınamadıysa null/bilinmiyor; form revizyonunu AI tahminiyle zorla atama. M25 bu tespitin uygun bir sürümle tutarlılığını değerlendirir.
- CalendarVersion yalnız gerektiğinde bağlanır; eksik olduğu halde gerekli kural PASS olamaz.
- CommissionReview güncel belge setinin tamamını snapshot olarak tanımlar. ReviewedDocument en az revision ref ve mevcutsa audit run ref taşır; aynı revision'ın çok sayıda denetimi olabilir.
- RulePackEntry hangi RuleVersion'un hangi sırada/bağımlılıkla çalıştığını tanımlar; tek RuleVersion birçok pack içinde yeniden kullanılabilir.
- Değerlendirme item'ı (EvaluationItem) her denetim için label eşleşmesinin kapsamını ve metrik girdilerini kaydeder. Kural bazlı satır ayrıntısı aynı item'ın altında türetilir veya persist edilir (DB tasarımına ertelendi).

## 6. Entity, Value Object, domain service

### 6.1 Temel entity alanları (mantıksal; tip ve nullability önerileri)

| Entity | Asgari domain alanları (kimlik ve anlam) | Dışarıya açık veri sınırı |
|---|---|---|
| InternshipApplication | application_id, student_id, organization_id, internship_type, date_range, application_status, policy_version_id, requirement_plan_version_id, aggregate_version, submitted_at | Yalnız sahibi/atanan komisyon/yetkili yönetim |
| Document | document_id, context_kind, application_id?, declared_type, latest_revision_id | Doküman bağlamına göre yetki |
| DocumentRevision | revision_id, document_id, revision_no, file_ref, content_hash, uploaded_at, uploader_id, size, media_type | Hash bütünlük kontrolü; file_ref herkese açık URL değil |
| TemplateVersion | template_version_id, document_type_id, official_document_no, publication_date, revision_date?, revision_no, page_spec, state | Tanım verisi; kişisel veri yok |
| RuleVersion | rule_id, rule_version_id, document_type, mode, validator_key, params, source_ref, definition_hash, dependency_refs, state | Kural işletimi için whitelist; rastgele çalıştırılabilir kod kabul edilmez |
| AcademicCalendarVersion | calendar_version_id, education_year, faculty_scope, period_start?, period_end?, timezone, holiday_entries, source_ref, effective_state | Referans eksikliği ayrı anlam taşır |
| AuditRun | audit_run_id, revision_id, pack_version_id, calendar_version_id?, input_snapshot_id, model_config_ref?, status, request_key, started_at?, finished_at? | Model metadata PII içermemeli; sonuçlar yetkili erişim |
| FieldObservation | field_key, raw_value_ref?, normalized_value, observation_state, evidence_refs, extraction_method | Ham PII korumalı store; genel log/telemetriye gitmez |
| RuleResult | rule_result_id, audit_run_id, rule_version_id, decision?, disposition, reason_code, explanation, evidence_refs, duration_ms? | PASS/FAIL ve operasyonel durum ayrı alanlar |
| CommissionReview | review_id, application_id, application_version, reviewed_revision_refs, actor_id, decision, reason, reviewed_at, review_status | Stale karar guard'ı; resmi karar yetkisi doğrulanacak |
| ReferenceLabel | label_id, label_set_version_id, revision_id, rule_version_id, reference_decision?, eligibility, consensus_provenance, source_ref | Ortak karar, insan ürün kararıyla birleştirilmez |
| DatasetItem | item_id, manifest_version_id, revision_id, origin_group_id, origin_type, split, access_policy_ref, provenance | Sentetik/anonim/gerçek kaynağı ayrı; veri izni eksikse blocked |
| EvaluationRun | evaluation_run_id, manifest_version_id, label_set_version_id, run_refs, protocol_version, metrics, coverage, exclusion_summary | Sadece yetkili bilimsel raporlama |

StudentProfile/UserAccount/Organization için ayrıntılı alanlar SRS ve erişim politikasından sonra DB tasarımında tanımlanır. Özellikle TC kimlik numarasını sırf formda bulunduğu için UserAccount veya tüm raporlarda kopyalama. Gerekli gerçek veri alanlarının saklama kararı Q-08'e bağlıdır.

### 6.2 Value Objects

| Value Object | Semantik |
|---|---|
| StudentNumber | Ham değer + normalize edilmiş aday; EK-1 biçimi BR-EK1-001 doğrulayıcısının görevi. Profile girişinde geçersiz değer gözlemlenebilir; bozuk belge değerini sessizce yok etme. |
| PersonName / ContactInfo | Güvenli normalize etme; EK-1 kişi ve yetkili adı kriterleri farklı validator'lara aittir. |
| InternshipDateRange | Başlangıç, bitiş, date precision ve takvim günü; geçersiz ham değerler extraction olarak kayıtlı, geçerli domain tarih aralığı ayrı. |
| WorkdayPolicy | Cumartesi çalışma flag'i, tatil takvimi sürümü, gün hesaplama politikası; yarım gün/yurt dışı T. |
| FileFingerprint | SHA-256 gibi içerik bütünlüğü ref; algoritma seçimi teknik tasarımda; hash erişim kontrolü değildir. |
| FormIdentity | DocumentType, resmi no, ilk yayın tarihi, revizyon tarihi/no, sayfa spec; M25 bütün alanları aynı sürümle değerlendirir. |
| EvidenceReference | revision_id, sayfa, bölge/veri konumu, PDF nesnesi ref, evidence kind, erişim kapsamı; ham görsel yerine güvenli referans. |
| DecisionExplanation | reason_code, kullanıcıya gösterilebilir gerekçe, kanıt referansları. Ham kimlik bilgisi gerekçeye otomatik dökülmez. |
| ProcessingSnapshot | revision hash, upload date, evaluation date, pack/calendar refs, extraction/schema version, model/prompt/config/provenance. |
| Eligibility | INCLUDED / EXCLUDED / UNKNOWN; gerekçe, kaynağı ve değerlendirme protokolü. |
| DataClassification | SYNTHETIC / ANONYMIZED / REAL_RESTRICTED / UNKNOWN; gerçek veri erişim kararı ayrı. |

Kritik ayrım: hatalı bir dokümandaki 11 haneli öğrenci numarası gibi değerler bir extraction gözlemi olarak saklanabilmeli (seçilen gizlilik politikasına uygun). Domain VO oluşturulamaması, tüm PDF denetiminin çökmesine veya yanlışlıkla boş değer kabulüne yol açmamalı. S1 doğrulayıcıları belge doğruluğunu denetler; profil doğrulaması ayrı bir iş kuralıdır.

### 6.3 Domain servisleri — sorumluluklar

| Servis (önerilen port) | Girdi → Çıktı | Sınır |
|---|---|---|
| DocumentRequirementResolver | application kind + policy version → gerekli belge planı | EK-1A/diğer kurallar eksikse açık pending; varsayılan tüm-belgeler-tamam kabulü yok. |
| RuleApplicabilityResolver | observed/declared type + template + effective policy → rule pack/unknown | Çelişki, eksik ve uyumsuz paket yönlendirilir. |
| AcademicCalendarService | date_range + workday policy + calendar version → count / unknown | Saf ve yeniden üretilebilir; M26 eksik referansta ikili hüküm vermez. |
| RuleEvaluationService | field observations + rule version + context → RuleResult | K, V, H stratejileri; probabilistik sonuç doğrulanır. |
| ReviewDecisionPolicy | application/version + requirement plan + latest revisions + review → allowed/blocked | AI kararını ürün onayı saymaz; resmi guard'lar PENDING. |
| ReferenceLabelMatcher | revision + rule_version + eligibility/protocol → eşleşme / hariç | AI ve insan hash/revision/sürüm eşleşmeden kıyas yok. |
| EvaluationMetricService | eşleşmiş sonuçlar + kapsama → metrics/exclusions | FAIL pozitif; yanlışları gizlemek için başarısız/abstention satırları düşürülmez; ayrı rapor. |

PDF parser, OCR, local VLM adapter, file vault, repository, scheduler, encryption ve metric exporter altyapı portlarıdır. Domain servisinin model sağlayıcı, HTTP framework veya SQL kütüphanesi bilmesi gerekmez.

## 7. Durum modeli — dört farklı eksen

Tek bir `status` alanı tüm anlamları taşıyamaz. Başvuru yaşam döngüsü, dosya operasyonu, audit run ve RuleResult ayrıdır.

### 7.1 Başvuru (BC-03, SRS §5 ile uyumlu öneri)

```mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> SUBMITTED
  SUBMITTED --> VALIDATING
  VALIDATING --> REVIEW_PENDING
  REVIEW_PENDING --> REVISION_REQUIRED
  REVISION_REQUIRED --> SUBMITTED
  REVIEW_PENDING --> REJECTED
  REVIEW_PENDING --> APPROVED
  APPROVED --> ADMIN_PENDING
  ADMIN_PENDING --> ACTIVE
  ACTIVE --> CHANGE_REQUESTED
  CHANGE_REQUESTED --> ACTIVE
  ACTIVE --> POST_INTERNSHIP_REVIEW
  POST_INTERNSHIP_REVIEW --> COMPLETED
  COMPLETED --> ARCHIVED
```

Bu diyagram Q-02 cevaplanana kadar resmi akış değildir; iptal, itiraz, staj sonrası revizyon/ret, yeniden açma ve idari paralel işler sonraki workflow dokümanında belirlenecek. DRAFT → SUBMITTED için önerilen guard: yetkili sahip, zorunlu başvuru alanları var, policy ve gerekli belge planı çözülebilir. Eksik belgeyi öğrenciye düzeltme olarak göstermek, resmi başvurunun hangi aşamada engelleneceğini varsaymak anlamına gelmez.

REVIEW_PENDING → APPROVED için önerilen guard: yetkili insan kararı; kullanılan application version ve doküman revision'ları güncel; gerekli belge planı çözülebilmiş; eksik veya operasyonel hata varsa izinli insan incelemesi/eskalasyonu kaydı. Kesin veto/geçersiz kılma yetkisi hoca tarafından doğrulanacak. AI tüm maddelerde PASS olsa bile kendiliğinden APPROVED olmaz.

### 7.2 Dosya operasyon durumu (BC-04, öneri)
`RECEIVED → VALIDATING → AVAILABLE`; hatalı/şüpheli giriş `INVALID` veya `QUARANTINED`; teknik hata `ERROR`.
Dosya kabulü belgenin yönergeye uygunluğuna karar vermez. AVAILABLE yalnızca işlenebilir, kural sonucu değil. Arşiv/silme dosya saklama politikasına bağlıdır; silme yetkisi ve süre Q-08.

### 7.3 AuditRun (BC-05, öneri)
`QUEUED → RUNNING → COMPLETED | PARTIAL | FAILED | CANCELLED`.
COMPLETED, tüm uygulanabilir kuralların işleme sözleşmesine göre değerlendirilmesi anlamına gelir; tümünün PASS olması değildir. PARTIAL, bazı kurallarda değerlendirme yapılamadı; FAILED teknik veya temel belge işleme hatası; CANCELLED yetkili iptal. Retry aynı idempotency anahtarının yeni attempt'idir; açık re-audit farklı RunId'dir. İptal/stale worker sonucu kesinleştiremez.

### 7.4 RuleResult ikili karar ve operasyon durumları
| disposition | decision | Anlam |
|---|---|---|
| DECIDED | PASS veya FAIL | S1'in doğru/yanlış kararı ve gerekçesi |
| NOT_APPLICABLE | null | Belge türü/araştırma kapsamı dışında; dahil edilmez |
| NEEDS_REVIEW | null | Okunamayan alan, eksik takvim, güvenilir kanıt yok veya model belirsiz |
| ERROR | null | Teknik execution hatası |
| NOT_EVALUATED | null | İptal, henüz çalışmadı veya bloke dependency |

S1'de yalnız ikili karar istenmektedir. Ürün için ek durumlar PROPOSED olup ikili karar yerine geçmez, araştırma kapsamı ve abstention ayrıca raporlanır. Boş alan ile okunamayan alan farklıdır; S1 ilgili alan gerçekten boşsa FAIL verebilir. M0 tutarlı EK-1A ise EK-1 benchmarkı dışı; sağ üst EK-1, başlık Dönem İçi gibi çelişki FAIL. M0 FAIL sonrası diğer maddelerin çalıştırılması Q-06.

## 8. Domain invariants — kritik koruma kuralları

| Invariant ID | Kural | Sahip | SRS izi |
|---|---|---|---|
| INV-01 | Bir operational application tam bir öğrenci sahibine bağlıdır; owner değişimi sıradan güncelleme değildir. | BC-03/01 | FR-002,003 |
| INV-02 | Tüm nesne erişimleri rol + nesne kapsamıyla kontrol edilir; ID veya hash yetki değildir. | BC-01 | NFR-003 |
| INV-03 | Yeni belge dosyası yeni revision; önceki sonuçlar önceki revision'a bağlı kalır. | BC-04 | FR-006,013,024 |
| INV-04 | Document revision hash ve upload time, kabul edilince işleme bağlamının sabit parçasıdır. | BC-04 | NFR-007, BR-EK1-021 |
| INV-05 | Başvuru snapshot'ı profil/firma güncellemesiyle sessizce değişmez. | BC-03 | FR-003,004 |
| INV-06 | Rule pack, template ve calendar sürümü audit snapshot'ında sabittir; iş kuralı değişimi yeni sürüm. | BC-05 | FR-015,021 |
| INV-07 | EK-1A ve bilinmeyen belgeye EK-1 paketi varsayılan uygulanmaz; M0 çelişki ve scope dışı davranışı kaynağa göre ayrılır. | BC-04/05 | FR-007–010,027 |
| INV-08 | Aktif EK-1 kural kimlikleri 000–022, 025, 026; 023 iptal, 024 birleşti. 18 K, 4 V, 3 H. | BC-05 | FR-008 ve BR-EK1 seti |
| INV-09 | Aynı audit run + rule version için bir nihai mantıksal sonuç; attempt kayıtları ayrı olabilir. | BC-05 | NFR-008 |
| INV-10 | Hatalı model cevabı, bilinmeyen format, eksik dependency veya teknik hata otomatik PASS üretmez. | BC-05 | FR-011,012,027 |
| INV-11 | DECIDED için karar ve gerekçe zorunlu; diğer disposition'larda decision null. | BC-05 | FR-011 |
| INV-12 | 25. madde bağımsız alanların rastgele kombinasyonunu kabul etmez; tamamı tek geçerli sürümle eşleşmeli. | BC-05 | BR-EK1-025 |
| INV-13 | M26 takvim hesabı M12/M13 ve tarih referansına bağlıdır; M21 yükleme tarihi use case'ini ayrı hesaplar. | BC-05/03 | BR-EK1-012,013,021,026 |
| INV-14 | AI kararları ile ürün komisyon kararı ve araştırma etiketi farklı kimlikler/yaşam döngüleriyle saklanır. | BC-05/06/07 | FR-014,022,026 |
| INV-15 | Stale belge revision'ına veya application version'a dayanan review güncel başvuru onayını tetiklemez. | BC-06/03 | FR-013,019 |
| INV-16 | APPROVED, AI run durumu/kararından doğrudan üretilemez. Resmi workflow guard'ı ve yetkili karar gerekir. | BC-03/06 | FR-012,014,019 |
| INV-17 | Kararı olmayan ya da uyumsuz etiketlerle AI sonucu zorla eşleştirilmez; inclusion/coverage saklanır. | BC-07 | FR-022,023 |
| INV-18 | Sentetik/gerçek veri kaynağı ve ortak komisyon uzlaşma bilgisi doğru raporlanır; UNKNOWN, INCLUDED tam uzlaşı iddiası olmaz. | BC-07 | FR-023,025 |
| INV-19 | Raw PII, PDF içeriği ve görsel kanıtlar genel audit/domain event veya log payload'ına konmaz. | Tümü | NFR-001,004,012 |
| INV-20 | Gerçek veri işleme, seçilmiş izin ve erişim politikası olmadığında bloke; silme politikası bütün referans/kanıtlar için uygulanır. Değişmezlik süresiz saklama anlamına gelmez. | BC-01/04/07 | NFR-004 |
| INV-21 | Kural sürümü executable validator whitelist'ine bağlıdır; PDF/metin çıktısı yeni kod veya yetki olamaz. | BC-05 | NFR-006,009 |
| INV-22 | Gerekli evrak inventory/rules PENDING ise dönem ödevi için tam belge denetim kabulü verilmez. | BC-03/04 | FR-001,009,010 |

INV-01–22 önerilen tasarım invariants'ıdır; içindeki S1/S2 koşulları kesin kaynağa dayanır; diğer programlama/ürün guard'ları tasarım kabulü gerektirir. Hangi resmi hata durumunun başvuruyu engellediği veya yetkili istisnanın kabulü Q-02 ile kesinleşecektir.

## 9. Commands ve domain events

Command = bir iş niyeti; event = başarıyla gerçekleşmiş geçmiş olgu. Her command actor/scope, aggregate version veya idempotency key kontrolü (uygun olan), correlation id ve validation ile yürütülür. Event isimleri kavramsaldır, hizmetler arası event bus kurulumu gerektirmez.

| Command | Sahip | Event | Temel guard |
|---|---|---|---|
| CreateApplication | BC-03 | ApplicationCreated | Yetkili öğrenci; mevcut policy |
| SubmitApplication | BC-03 | ApplicationSubmitted | Durum, sahibi, sürüm, resmi gereklilik planı |
| UploadDocument | BC-04 | DocumentRevisionCreated | Yetkili bağlam, upload acceptance; eski revision korunur |
| ClassifyDocument | BC-04/05 | DocumentClassified | Gerçek dosya, kanıt; declared type ayrıdır |
| PublishRulePack | BC-05 | RulePackPublished | Yetki, benzersiz tuple, test sonucu, source |
| RequestAudit | BC-05 | AuditRequested | Sabit revision ve compatible pack; erişim |
| FinalizeAudit | BC-05 | AuditCompleted / AuditPartiallyCompleted / AuditFailed | Aktif job attempt ve snapshot; idempotent |
| RequestRevision | BC-06/03 | RevisionRequested | Yetkili, güncel application version, gerekçe |
| RecordCommissionReview | BC-06 | CommissionReviewRecorded | Atama, reviewed revisions, gerekçe ve concurrency |
| ApplyReviewDecision | BC-03 | ApplicationDecisionApplied | Review kimliği güncel ve yetkili; resmi guard |
| RecordAdministrativeProgress | BC-03 | AdministrativeStatusRecorded | Yetkili ve doğrulanmış kaynak; dış işlem yapılmış iddiası yok |
| RequestInternshipChange | BC-03 | InternshipChangeRequested | Aktif süreç; resmi geçiş politikası |
| CompleteInternship | BC-03 | InternshipCompleted | Yetkili final karar ve resmi belge planı |
| RecordReferenceLabels | BC-07 | ReferenceLabelSetCreated | Kaynak/izin, revision + rule version ve eligibility |
| ExecuteEvaluation | BC-07 | EvaluationCompleted | Donmuş manifest/labels; ölçüm protokolü |

Örnek event envelope (PII içermez; payload içindeki kimlikler de yalnız yetkili tüketicilere açılır):
```json
{
  "event_id": "<opaque-id>",
  "event_type": "DocumentRevisionCreated",
  "schema_version": 1,
  "occurred_at": "<ISO-8601>",
  "aggregate_id": "<document-id>",
  "aggregate_version": 2,
  "actor_id": "<user-id>",
  "correlation_id": "<correlation-id>",
  "payload": {
    "revision_id": "<revision-id>",
    "context_kind": "OPERATIONAL"
  }
}
```

Commit olmadan event yayımlama; tekrar tüketimde idempotence ve stale version kontrolü; failure durumunda loglarda ham belge olmamalı. İlk sürüm için domain event in-process ve transaction sonrası reliable processing yeterli olabilir; dayanıklılık gereği ortaya çıkarsa DB job/outbox sonraki mimari kararında değerlendirilir.

## 10. Uçtan uca domain örnekleri

### UC-DOM-01 — Geçerli yaz stajı EK-1
1. Öğrenci başvuru oluşturur (BC-03); profil/kurum snapshot'ı ve seçilmiş plan sürümü bağlanır.
2. PDF yükler (BC-04): revision 1, yükleme tarihi, fingerprint; dosya güvenli şekilde kullanılabilir olur.
3. Belge türü EK-1 olarak kanıtıyla belirlenir; compatible pack v1 ve takvim sürümü seçilir.
4. AuditRun A başlatılır; extract edilen alanlar model değerlerinin kanıt/ref'lerini taşır. 25 kural S1'deki yöntemlerle değerlendirilir.
5. Run A tamamlanır. Sonuçlar insan incelemesine açılır; tüm PASS olsa da başvuru otomatik onaylanmaz.
6. Yetkili komisyon incelemesi güncel belge setine bağlanır, resmi guard'lar doğrulandıktan sonra BC-03 karar işlemini uygular.

### UC-DOM-02 — Revizyon, stale review ve tekrar denetim
1. Revision 1 için BR-EK1-004 öğrenci telefonu gerçekten eksik olduğu için FAIL.
2. Komisyon gerekçeli revizyon ister (teknik akış önerisi); öğrenci revision 2 yükler.
3. AuditRun B revision 2'ye bağlanır. Run A ve eski gerekçe korunur.
4. Bir komisyon üyesi eski revision'la açtığı ekrandan onay gönderirse application/revision guard reddeder ve güncel kayıt ister.
5. Run B ML sonucu okunamaz ise NEEDS_REVIEW; otomatik PASS/başvuru onayı yok.

### UC-DOM-03 — EK-1A veya bilinmeyen form
1. Upload başarılı olabilir ancak EK-1A sınıflandırması EK-1 M0 benchmarkına dahil değildir.
2. EK-1A resmi kuralları/şablonları henüz yoksa belge status AVAILABLE, audit applicability UNKNOWN/PENDING; doğru belge/manuel inceleme farkı kullanıcıya gösterilir.
3. EK-1A paketi sonradan yayımlanınca mevcut belgenin yeni audit run'ı o pakette çalışabilir. Eski sonuçlar değiştirilmez.

### UC-DOM-04 — Akademik araştırma
1. İzinli belge revision'ı veya sentetik fixture bir manifest'e bağlanır; varsa parent group ve split korunur.
2. Ortak komisyon etiketi label set'e import edilir. Inclusion bilgisi yoksa UNKNOWN, kaynak ortak karar olarak kayıtlıdır.
3. Model aynı revision/rule version bağlamında denetlenir. ReferenceLabelMatcher eşleşme ve eligibility'yi denetler.
4. Versioned EvaluationRun, sentetik ve gerçek metrikleri ayrı tutar. Ortak etiketi bağımsız üye uzlaşması gibi sunmaz; kullanıcı başvurusu yaratmaz veya onaylamaz.

## 11. Güven sınırları ve teknik kararlara devredilecek konular

- UI ve belge/PDF girdisi güvenilmez; sunucu her command ve dosya/evidence erişimini doğrular. AI sonucu da şema ve semantik validator'dan geçer. Yerel VLM, dış araç çağırma/yazma yetkisi almaz.
- Domain event veya model çıktısı otomatik olarak yetkili kullanıcı kararına dönüştürülemez. İnsan review ve research etiketi farklı kaynak/permission scope taşır.
- S1 yerel inference gereksinimi sabit; CPU/GPU benchmark, local model seçimi, deployment topolojisi 03'te; veri politikası Q-08 çözülene kadar sentetik örnek önerilir.
- Evidence, dosya yolu veya raw crop olarak umumileştirilmez; yetkili referans, retention ve redaction sonra teknik contract'ta kararlaştırılır.
- Eksik takvim/QR/imza/PDF yapısı verisiyle sahte özgünlük iddiası üretilmez. Bu sistem form kurallarına göre gösterge denetimi yapar, kimlik sahibi doğrulaması veya adli belge özgünlüğü kanıtı değildir.
- Temel veri sahipliği tek modülde tutulur; farklı modüller gerekli minimum snapshot/ID'yi kullanır. Sürüm değişiminde migration planı, uyumlu eski okuyucu ve rollback göz önünde tutulur.

## 12. SRS izlenebilirlik matrisi

| SRS grubu | Sahip / işbirliği | Domain çıktısı |
|---|---|---|
| FR-001,005,015–019 | BC-03 (+04,06) | Application, policy, calendar, durum/geçiş |
| FR-002 | BC-01 | UserAccount, scope |
| FR-003,004 | BC-02 (+03) | StudentProfile, Organization, snapshot |
| FR-006,007,009,010,027 | BC-04 (+05) | Document, revision, catalog, template |
| FR-008,011,012,021,024 | BC-05 (+08) | rule pack, AuditRun, sonuç, kanıt |
| FR-013,014,019,026 | BC-06 (+03,05,07) | CommissionReview ve insan kararının ayrılığı |
| FR-020,024 | BC-08 | Notification, AuditEvent/read model |
| FR-022,023,025 | BC-07 | Dataset, LabelSet, EvaluationRun |

NFR izleri: NFR-001,006,010,014 → BC-05 yerel adapter, doğrulama, insan eskalasyonu/benchmark; NFR-002 → sistem mimarisi, local deployment; NFR-003,004,005 → BC-01/04/07; NFR-007,008,009 → BC-03/04/05/07 snapshot, idempotency, versiyon; NFR-011 → tüm portallar; NFR-012 → BC-08; NFR-013 → infrastructure restore ve domain referans bütünlüğü. Bu tasarım NFR'lerin karşılandığına dair test kanıtı değildir.

## 13. Doğrulama senaryoları ve sonraki kabul kriterleri

| Test ID | Senaryo (henüz yürütülmedi) | Beklenen |
|---|---|---|
| DOM-T01 | Öğrenci B, A'nın document id ile dosya ister. | Erişim reddi (INV-02). |
| DOM-T02 | En son belge revizyonu değiştikten sonra eski review onayı. | Stale komut reddedilir; yeni inceleme (INV-15). |
| DOM-T03 | Aynı RunId/job tekrar işlenir. | Tek nihai sonuç/kural, aynı job idempotent (INV-09). |
| DOM-T04 | Dolu geçersiz firma e-postası ve kaşe. | Kaşe istisnası dolu geçersiz alanı düzeltmez (BR-EK1-008). |
| DOM-T05 | M26 için 2027 sonraki güz sınırı bilinmiyor. | Takvim dependency belirsiz; PASS uydurulmaz (INV-13). |
| DOM-T06 | EK-1A upload, tanımlı EK-1 pack. | Kapsam dışı yönlendirme; EK-1 pack ile otomatik geçer yok (INV-07). |
| DOM-T07 | Model yanıtında key eksik veya prompt injection. | Şema/semantik validation; ERROR/NEEDS_REVIEW; dış işlem yok. |
| DOM-T08 | Kural v2 yayımlanır, geçmiş v1 run okunur. | v1 kararları ve bağlam sürümü korunur (INV-06). |
| DOM-T09 | AI tüm kuralları PASS. | Başvuru hâlâ insan değerlendirmesi bekleyebilir (INV-16). |
| DOM-T10 | Referans etiket aynı belge ama farklı revision. | Kıyas dışı, gerekçe ve coverage kayıtlı (INV-17). |
| DOM-T11 | Aynı ana PDF'nin iki revizyonu farklı split'e atanır. | Dataset validation engeller; gerçek/sentetik metrik ayrımı. |
| DOM-T12 | Ortak karar etiketi var, inclusion bilgisi yok. | UNKNOWN olarak rapor; tam uzlaşı iddiası ve inter-rater metric yok. |
| DOM-T13 | Yeni resmi belge gereksinimi geldiğinde plan değişir. | Mevcut plan sürümü sessizce değişmez; onaylı migration/yeniden başvuru politikası gerekir. |
| DOM-T14 | Log veya domain event gözden geçirilir. | Ham PDF/TC/iletişim/kanıt içeriği görünmez; erişim kapsamları teyit edilir. |

## 14. Karar kaydı ve açık konular

| Karar/Konu | Durum / gerekçe | Yeniden değerlendirme tetikleyicisi |
|---|---|---|
| D-DOM-001 Mantıksal bounded context, modüler monolith adayı | PROPOSED / orta güven; tek bilgisayar ve kapsam | Ölçek, bağımsız deployment, ekip, yük ölçümü |
| D-DOM-002 Belge revision ve versioned audit snapshot | PROPOSED / yüksek tasarım güveni, SRS traceability | Kurumsal saklama/kaynak revizyonu veya farklı upload sözleşmesi |
| D-DOM-003 Ayrı research context ve reference labels | PROPOSED / yüksek tasarım güveni, S1/S2 ayrımı | Komisyon veri biçimi veya akademik protokol değişimi |
| D-DOM-004 Separate status axes ve fail-closed type resolution | PROPOSED / yüksek tasarım güveni | Hoca resmi workflow ve M0 sonrası davranışı netleştirirse |
| Q-01/02 | PENDING: EK-1A/diğer formlar, türler, aşamalar, aktörler, kesin guard ve karar yetkisi | Resmi kaynak alındığında |
| Q-03/04 | PENDING: ortak etiket ve inclusion, gerçek örnekler/izin | Dataset manifest ve research tasarımı öncesi |
| Q-05/07 | PENDING: hedef makine, stack/model runtime, fiziksel schema ve queue | 03 mimari analizi ve benchmark |
| Q-06 | PENDING: takvim istisnası ve M0 çelişki sonrası kurallar | Validator implementasyonundan önce |
| Q-08 | PENDING: gizlilik seçenek A/B/C/D, PII erişim/saklama | Gerçek belge kullanımı öncesi |
| Q-09 | PENDING: teslim tarihi, eşikler ve harici entegrasyonlar | Yol haritası ve kabul onayı |

## 15. Definition of Done — bu dokümanın kabulü

- [x] 27 FR için context sahipliği/izlenebilirlik tanımlandı.
- [x] 25 aktif EK-1 kuralı için sürüm, tür, applicability ve karar invariants tanımlandı; kural metni SRS'de tek kaynak olarak bırakıldı.
- [x] Domain entity, value object, aggregate, command/event, kavramsal ilişkiler ve ayrı durum eksenleri taslaklandı.
- [x] İnsan/AI/araştırma kararları, snapshot/revision ve güven sınırları ayrıldı.
- [x] Doğrulama senaryoları ve açık kararlar kayıt altına alındı.
- [ ] Kullanıcı/hoca domain kapsamı ve resmi süreç doğrulaması.
- [ ] Fiziksel ERD, API, workflow, teknolojik ADR'ler ve test implementasyonu.
- [ ] EK-1A ve diğer tüm zorunlu belge paketlerinin resmi kuralları.
- [ ] Uygulama ve benchmark testleri.

Bir sonraki çıktı 03-SYSTEM-ARCHITECTURE.md: bu domain sahipliklerinin uygulama katmanlarına, local inference worker'a, depolama ve transaction sınırlarına nasıl ayrılacağını; tek bilgisayarda çalışan demo ve ileride CPU/GPU sunucu profillerini, seçenek ve ölçüm kriterleriyle tasarlar. Bu domain dokümanı henüz gerçek repo üzerinde kod oluşturmaz.

