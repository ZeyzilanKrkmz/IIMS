# Akıllı Staj Süreç Yönetim Sistemi — Database Design Specification

| Alan | Değer |
|---|---|
| Belge ID | DB-001 |
| Sürüm | 0.1.0 |
| Tarih | 26.12.2026 |
| Durum | PROPOSED — fiziksel şema taslağı; migration/test henüz uygulanmadı |
| Kaynak | 00-PROJECT-CHARTER.md, 01-SCOPE-AND-REQUIREMENTS.md, 02-DOMAIN-MODEL.md, 03-SYSTEM-ARCHITECTURE.md, 04-INTERNSHIP-WORKFLOW.md |
| Sonraki çıktı | 06-AI-ENGINE-ARCHITECTURE.md |

## 1. Tasarım hedefi, karar ve sınır

Önerilen canonical DB PostgreSQL, ORM SQLAlchemy ve migration Alembic (ADR-003/014). Tek DB instance içinde bounded context sahipliği korunur; schema namespace'leri mantıksal erişim sınırı sağlar, mikroservis anlamına gelmez. PostgreSQL sürümü ve exact dependency lock implementasyon öncesi onaylanır. SQLite üretim/parite DB'si olarak varsayılmaz, yalnız spike mümkün.

Bu belge tüm staj sürecini kapsayan **hedef relational model** ve ilk EK-1 vertical slice için aşamalı implementation planıdır. EK-1'in 25 aktif kuralı C/S1, EK-1A/diğer zorunlu belgeler ve tam süreç C/S2; diğer evrak şablonları ve workflow guard'ları T. Burada önerilen field/table/constraint'ler S3 tasarımıdır; resmi üniversite süreçleri değildir. Veri saklama/izin yaklaşımı Q-08 PENDING; real PII ve dosya erişimi bu karar onaylanmadan kapalı. Demo yalnız synthetic, ayrı veri scope'u.

Karar D-DB-001: 3NF'e yakın relation + versioned snapshots. JSONB yalnız değişken rule params, policy definitions, inference config, güvenli metadata ve metrics için. FK/decision/status/ownership gibi sorgulanan domain kavramları ilişkisel. PDF, crop ve ham hassas payload binary DB veya Git'e yazılmaz; private vault object ref ve metadata. Gerektiğinde korumalı relation/şifrelenmiş payload ref. Bu karar modelin değişmesiyle yeniden değerlendirilebilir.

## 2. Konvansiyon ve veri sınıflandırması

- Namespace: iam, registry, internship, docs, intelligence, commission, research, ops. PostgreSQL qualified table names kullanılır.
- Ana PK `id uuid`, uygulamada opaque UUID üretilir (UUIDv4 başlangıç önerisi); öğrencinin kişisel kimliğini PK olarak kullanma. Version counter `integer` >0; log sequence `bigint` olabilir.
- Zaman: `timestamptz` UTC instant, `date` takvim günü. UI Europe/Istanbul öneri. uploaded_at sunucu tarafından set edilir; gün hesabı policy/timezone snapshot'ı ile. Business date için time zone içeren timestamp'i doğrudan count etme.
- Kodlar `text` + named CHECK veya lookup; değişebilir workflow/role katalogları. Native enum migration karmaşıklığı nedeniyle başlangıçta text + CHECK; state değişimi migration/compatibility ister. `jsonb` için schema validation ve içerik boyutu. Numeric precision ayrıca API'de kontrol edilir.
- Tanım: `! = NOT NULL`, `? = NULL`; tabloda `id` PK ve `created_at timestamptz!` varsayılan; join tablolarında belirtilen composite PK, id gerekmez. `UQ` UNIQUE, `FK` foreign key, `CK` CHECK, `IDX` index. FK aksi belirtilmedikçe ON DELETE RESTRICT/NO ACTION; cascade yalnız güvenli ve yeniden üretilebilir geçici child data (bu taslakta otomatik PII cascade yok).
- Catalog/item/version geçmişi immutability: DRAFT düzenlenebilir; publish edilmiş key content ve terminal audit/review/label/evaluation payload'ları normal app role tarafından UPDATE/DELETE edilmez. Supersede/publish pointer ayrı; controlled retention purge özel yetki/audit. İmmutability süresiz saklama değildir.
- Classification: R=reference/public form tanımı (kurumsal erişime göre); I=internal opaque metadata; P=kişisel/hassas; X=özel kontrol gereken PDF/evidence/model raw payload. P/X alanlar umumî log/event veya research export'a girmez. Her tablo sınıfı minimum hassasiyet; bağlı ID üzerinden çıkarım riski var.
- Demo policy ve real scope ayrımı: `data_policy_code/version` approved gate'i, `data_class` (SYNTHETIC/ANONYMIZED/REAL_RESTRICTED/UNKNOWN) ve `environment_scope` (DEMO/OPERATIONAL/RESEARCH) kontrolü. Gerçek veriyi salt bir enum ile "izinli" sayma. Q-08 sonrası approval evidence, erişim, retention, export policy. Demo seed gerçek kişi kimliği içermez.

## 3. Schema ownership ve aşamalı katalog

| Bounded context | Namespace | Tablolar | Aşama |
|---|---|---|---|
| BC-01 Identity | iam | users, roles, permissions, role_permissions, user_roles, sessions | A temel auth |
| BC-02 Registry | registry | students, organizations, organization_contacts | A |
| BC-03 Internship Lifecycle | internship | internship_types, policy_versions, calendar_versions, calendar_days, applications, submission_snapshots, submission_slots, status_history, assignments, administrative_tasks, change_requests | A snapshot/calendar; B idari/change |
| BC-04 Documents | docs | data_policy_versions, document_types, template_versions, requirement_plan_versions, requirement_entries, application_slots, documents, file_objects, document_revisions | A çekirdek; B ek paket ve slotlar |
| BC-05 Intelligence & Rules | intelligence | rule_definitions, rule_versions, rule_pack_versions, rule_pack_entries, model_profiles, audit_runs, field_observations, rule_results, evidence_refs, rule_result_evidence | A EK-1 |
| BC-06 Commission | commission | reviews, review_documents, review_audits, revision_requests, revision_targets | A review/revision; B final |
| BC-07 Research | research | dataset_versions, dataset_items, label_set_versions, reference_labels, evaluation_runs, evaluation_items | C benchmark (fixture/test erken) |
| BC-08 Operations/infrastructure | ops | jobs, idempotency_records, domain_events, notifications, audit_events | A jobs/idempotency/audit; B notifications |

A = EK-1 uçtan uca slice ve minimum altyapı. B = tüm staj türleri, diğer zorunlu belgeler ve yaşam döngüsü tamamlanır (Q-01/02). C = bilimsel evaluation ile doğru etikete bağlı rapor; real dataset izni beklenebilir, synthetic fixture A'da. Bu katalogda 55 hedef tablo var; tümünün aynı anda migrate edilmesi zorunlu değildir. 1 tablo = 1 entity/service değildir. DRAFT plan gibi kayıtlar için nullable FK ve explicit guard; taslağı sürüklemek için sahte official record oluşturma.

## 4. Mantıksal ERD — operasyonel çekirdek

```mermaid
erDiagram
  USER ||--o| STUDENT : owns_profile
  STUDENT ||--o{ APPLICATION : owns
  ORGANIZATION o|--o{ APPLICATION : draft_or_selected
  INTERNSHIP_TYPE o|--o{ APPLICATION : draft_or_selected
  POLICY_VERSION o|--o{ APPLICATION : resolved
  REQUIREMENT_PLAN_VERSION o|--o{ APPLICATION : resolved
  REQUIREMENT_PLAN_VERSION ||--o{ REQUIREMENT_ENTRY : defines
  DOCUMENT_TYPE ||--o{ REQUIREMENT_ENTRY : required_kind
  APPLICATION ||--o{ APPLICATION_SLOT : has
  REQUIREMENT_ENTRY ||--o{ APPLICATION_SLOT : instantiated_from
  APPLICATION_SLOT o|--o| DOCUMENT : operational_slot
  DOCUMENT ||--o{ DOCUMENT_REVISION : revisions
  FILE_OBJECT ||--o{ DOCUMENT_REVISION : file_ref
  DOCUMENT_TYPE o|--o{ DOCUMENT : declared_type
  DOCUMENT_TYPE ||--o{ TEMPLATE_VERSION : defines
  APPLICATION ||--o{ SUBMISSION_SNAPSHOT : freezes
  SUBMISSION_SNAPSHOT ||--o{ SUBMISSION_SLOT : selected
  APPLICATION_SLOT ||--o{ SUBMISSION_SLOT : snapshot_of
  DOCUMENT_REVISION o|--o{ SUBMISSION_SLOT : pins
  APPLICATION ||--o{ STATUS_HISTORY : changes
  APPLICATION ||--o{ COMMISSION_REVIEW : reviewed
  SUBMISSION_SNAPSHOT ||--o{ COMMISSION_REVIEW : based_on
  COMMISSION_REVIEW ||--o{ REVIEW_DOCUMENT : inspected
  DOCUMENT_REVISION ||--o{ REVIEW_DOCUMENT : pinned
  APPLICATION ||--o{ ADMINISTRATIVE_TASK : tracks
  APPLICATION ||--o{ CHANGE_REQUEST : proposes
  COMMISSION_REVIEW ||--o{ REVISION_REQUEST : requests
  REVISION_REQUEST ||--|{ REVISION_TARGET : identifies
```

Draft ve benchmark istisnaları: uygulama taslağında institution/type/plan henüz seçilmemiş olabilir. Gönderimde G-03/04/05 ile zorunlu. Operational document tam bir slot'a bağlı; staging/benchmark document slot/application içermeyebilir ve domain status üretmez. 1 slot = 1 mantıksal Document; multiplicity gerekiyorsa ordinal ile birden çok slot oluşturulur. File object global dedup zorunlu değildir; aynı hash erişim yetkisi değil. Fiziksel blob reuse gerekiyorsa scope/access doğrulanır. Snapshot'ta missing slot null revision ile korunabilir; "zorunlu tamamlandı" önkoşulu ayrı.

## 5. Mantıksal ERD — denetim, kural ve araştırma

```mermaid
erDiagram
  DOCUMENT_REVISION ||--o{ AUDIT_RUN : inspected
  TEMPLATE_VERSION o|--o{ AUDIT_RUN : observed
  CALENDAR_VERSION o|--o{ AUDIT_RUN : context
  MODEL_PROFILE o|--o{ AUDIT_RUN : inference
  RULE_DEFINITION ||--o{ RULE_VERSION : versions
  RULE_PACK_VERSION ||--|{ RULE_PACK_ENTRY : pins
  RULE_VERSION ||--o{ RULE_PACK_ENTRY : contains
  RULE_PACK_VERSION o|--o{ AUDIT_RUN : executes
  AUDIT_RUN ||--o{ JOB : attempts
  AUDIT_RUN ||--o{ FIELD_OBSERVATION : extracts
  AUDIT_RUN ||--o{ RULE_RESULT : yields
  RULE_VERSION ||--o{ RULE_RESULT : validates
  AUDIT_RUN ||--o{ EVIDENCE_REF : provenance
  RULE_RESULT ||--o{ RULE_RESULT_EVIDENCE : links
  EVIDENCE_REF ||--o{ RULE_RESULT_EVIDENCE : links
  COMMISSION_REVIEW ||--o{ REVIEW_AUDIT : references
  AUDIT_RUN ||--o{ REVIEW_AUDIT : linked
  DATASET_VERSION ||--o{ DATASET_ITEM : members
  DOCUMENT_REVISION ||--o{ DATASET_ITEM : sample
  LABEL_SET_VERSION ||--o{ REFERENCE_LABEL : contains
  DOCUMENT_REVISION ||--o{ REFERENCE_LABEL : identifies
  RULE_VERSION ||--o{ REFERENCE_LABEL : criteria
  DATASET_VERSION ||--o{ EVALUATION_RUN : tests
  LABEL_SET_VERSION o|--o{ EVALUATION_RUN : compares_when_available
  EVALUATION_RUN ||--o{ EVALUATION_ITEM : details
  DATASET_ITEM ||--o{ EVALUATION_ITEM : grouped_sample
  RULE_VERSION ||--o{ EVALUATION_ITEM : target_rule
  RULE_RESULT o|--o{ EVALUATION_ITEM : predicted
  REFERENCE_LABEL o|--o{ EVALUATION_ITEM : reference
```

Audit classify-first: pack_version_id nullable **yalnız pre-classification/unsupported** run; hiç pack yoksa M0 routing kararı fixed EK-1 classifying rule version ile ilgiliyse açık `classification_result` metadata/RuleResult (bkz §9). Normal executable pack seçilmeden diğer kural sonucu yazılmaz. ModelProfile nullable yalnız deterministic/test-only/unsupported run; gerçek target S1 VLM extraction gerekir. EVALUATION_ITEM, missing prediction veya ref label'ı null taşıyabilir; expected comparison row bu sayede coverage denominator'ından silinmez.

## 6. Data dictionary — Identity ve Registry

Aşağıda her tablo için çekirdek sütunlar ve kısıtlar verilir. Şemada created_at yukarıdaki varsayımdır. FK referansında kısaltılmış name ilgili namespace'e aittir. Optional Q-08 alanları gerçek veri izni yoksa doldurulmaz; encrypted ciphertext/protected ref hiçbir şekilde plaintext olarak general projection'a düşmez.

| Tablo [sınıf] | Sütunlar | Constraint / ilişki |
|---|---|---|
| iam.users [P] | id uuid PK; login_handle text!; password_hash text?; auth_source text!; account_status text!; environment_scope text!; updated_at timestamptz! | UQ normalized_login_handle veya kurum subject ile ayrı identity mapping; local auth'ta hash zorunlu; DISABLED oturum açamaz; OIDC alanları T |
| iam.roles [I] | id uuid PK; code text!; description text?; enabled boolean! | UQ(code); demo rolü resmi yetki sayılmaz |
| iam.permissions [I] | id uuid PK; code text!; description text? | UQ(code) |
| iam.role_permissions [I] | role_id uuid!; permission_id uuid! | PK(role_id,permission_id); FK role/permission |
| iam.user_roles [I] | user_id uuid!; role_id uuid!; granted_by uuid?; granted_at timestamptz!; revoked_at timestamptz? | PK(user_id,role_id) live assignment; revoke/regrant history ops.audit_events; FK users/roles, global role ≠ object access |
| iam.sessions [P] | id uuid PK; user_id uuid!; token_digest bytea!; expires_at timestamptz!; revoked_at timestamptz?; last_seen_at timestamptz? | UQ(token_digest); FK users; token plaintext DB'de yok; expiry cleanup |
| registry.students [P] | id uuid PK; user_id uuid!; student_number_ref text?; profile_payload_ref text?; environment_scope text!; data_class text!; row_version integer!; updated_at timestamptz! | UQ(user_id); profile korumalı payload; tokenized number lookup seçimi Q-08; TC profile'da zorunlu full copy değil |
| registry.organizations [P/I] | id uuid PK; display_name text!; organization_meta_ref text?; environment_scope text!; row_version integer!; updated_at timestamptz! | display_name gerçek kişi/şahıs şirketi ise hassas; isim unique varsayma |
| registry.organization_contacts [P] | id uuid PK; organization_id uuid!; contact_payload_ref text!; active boolean! | FK organizations; kişinin portal hesabı olduğu varsayılmaz |

Protected ref türü opaque vault key ya da encrypted field record olabilir; implementation 10-SECURITY-AND-PRIVACY.md'de tek stratejiyle tanımlanacak. Q-08 sonrası gerekli kişisel alanlar typed protected relation'a taşınabilir. Gerçek student_number checksum/format/canonical unique kurumdan doğrulandıktan sonra; M1 bir form validator'ıdır, bozuk observation database'e yazılabilmeli.

## 7. Data dictionary — Internship lifecycle

| Tablo [sınıf] | Sütunlar | Constraint / ilişki |
|---|---|---|
| internship.internship_types [R] | id uuid PK; code text!; name text!; status text! | UQ(code); type listesi official source bekler; DEMO türleri etiketli |
| internship.policy_versions [R/I] | id uuid PK; policy_key text!; revision_no integer!; internship_type_id uuid!; scope text!; status text!; definition jsonb!; definition_hash bytea!; source_ref text?; approved_by uuid?; published_at timestamptz? | UQ(policy_key,revision_no); FK type/users; APPROVED/PUBLISHED gerçek için source+authority; DEMO ayrı; publish edilmiş definition immutable |
| internship.calendar_versions [R] | id uuid PK; calendar_key text!; revision_no integer!; education_year text!; faculty_scope text!; period_start date?; period_end date?; timezone text!; source_ref text?; status text! | UQ(calendar_key,revision_no); CK iki sınır varsa start≤end; status INCOMPLETE allowed; 2027 period_end bilinmiyor |
| internship.calendar_days [R] | calendar_version_id uuid!; day date!; day_kind text!; note text?; workday_fraction numeric(3,2)? | PK(calendar_version_id,day); FK calendar; fraction 0..1; yarım gün resmi kararı T, null bilinmiyor |
| internship.applications [P/I] | id uuid PK; student_id uuid!; organization_id uuid?; internship_type_id uuid?; policy_version_id uuid?; requirement_plan_version_id uuid?; data_policy_version_id uuid!; environment_scope text!; status text!; post_stage text?; proposed_start date?; proposed_end date?; approved_start date?; approved_end date?; actual_start date?; actual_end date?; row_version integer!; current_submission_id uuid?; updated_at timestamptz! | FK registry, types, policy, docs plan/data policy, snapshot; CK version>0, valid known date range, root/post-stage coherence; G-03/04/05 submit mandatory refs; current_submission belongs application |
| internship.submission_snapshots [P/I] | id uuid PK; application_id uuid!; sequence_no integer!; application_version integer!; internship_type_id uuid!; policy_version_id uuid!; requirement_plan_version_id uuid!; organization_snapshot_ref text?; student_snapshot_ref text?; start_date date!; end_date date!; purpose text!; submitted_by uuid!; submitted_at timestamptz! | UQ(application_id,sequence_no); UQ(id,application_id); FK application/type/policy/plan/users; version snapshot immutable; purpose INITIAL/RESUBMISSION/POST/CHANGE; CK start<end for proposed supported plan; exact official type/date rules policy guard |
| internship.submission_slots [I] | snapshot_id uuid!; application_slot_id uuid!; chosen_revision_id uuid?; required_at_snapshot boolean!; readiness text! | PK(snapshot_id,application_slot_id); FK snapshot/slot/revision; scope belongs same application; selected revision belongs slot's document; null for missing slot; cross-table guards same transaction |
| internship.status_history [I] | id uuid PK; application_id uuid!; transition_id text!; aggregate_version integer!; event_sequence bigint!; from_status text?; to_status text!; from_post_stage text?; to_post_stage text?; actor_id uuid?; actor_kind text!; decision_ref uuid?; reason_code text?; safe_reason text?; occurred_at timestamptz!; correlation_id uuid! | FK application and actor; UQ(application_id,event_sequence), history append-only; event_sequence allocated by locked application; decision_ref FK commission.reviews if human decision; system actor type explicit |
| internship.assignments [I] | id uuid PK; application_id uuid!; user_id uuid!; scope_code text!; assigned_by uuid!; assigned_at timestamptz!; revoked_at timestamptz? | FK app/users; partial UQ(application_id,user_id,scope_code) WHERE revoked_at IS NULL; review scope and role separately checked |
| internship.administrative_tasks [I/P] | id uuid PK; application_id uuid!; policy_version_id uuid!; task_code text!; task_state text!; evidence_ref text?; recorded_by uuid?; verified_by uuid?; updated_at timestamptz!; row_version integer! | FK app/policy/users; UQ(application_id,policy_version_id,task_code) unless plan cardinality extends; source authorization and official task definitions T |
| internship.change_requests [I/P] | id uuid PK; application_id uuid!; base_application_version integer!; base_snapshot_id uuid!; proposed_snapshot_id uuid?; proposed_data_ref text!; request_kind text!; reason_ref text!; status text!; requested_by uuid!; decided_by uuid?; review_id uuid?; decided_at timestamptz?; row_version integer! | FK application, snapshots, users, review; proposed plan separate, approved snapshot not overwritten; one active change if policy approves; accept only current authorized decision |

13 ana ApplicationStatus (SRS/04): DRAFT, SUBMITTED, VALIDATING, REVIEW_PENDING, REVISION_REQUIRED, APPROVED, REJECTED, ADMIN_PENDING, ACTIVE, CHANGE_REQUESTED, POST_INTERNSHIP_REVIEW, COMPLETED, ARCHIVED. Post-stage proposed: AWAITING_DOCUMENTS, POST_SUBMITTED, POST_VALIDATING, POST_REVIEW_PENDING, POST_REVISION_REQUIRED, FINAL_APPROVED_REVIEW, NOT_APPROVED_REVIEW. CHECK status enumerates current supported strings; valid transition graph enforced by application command + CAS, not arbitrary SQL update. Official role/policy unknown -> no real approval. New statuses migrated intentionally.

Application root `row_version` changes on any relevant submit/slot revision/review-invalidating mutation; app snapshot set coherent. `current_submission_id` composite FK(id,application_id) to submission_snapshots(id,application_id) (add after both tables). Initial draft null; immutable prior snapshots retained. Approved plan current snapshot or explicit approved change references separately queryable via decision/history. Need exact approved plan pointer for ACTIVE: **add nullable applications.approved_snapshot_id uuid FK composite to submission_snapshots**; set in TR-07/TR-12 only; do not infer from newest submit. Final snapshot ref via commission final review. Cross-context CAS updates all relevant records in one transaction.

## 8. Data dictionary — Document management

| Tablo [sınıf] | Sütunlar | Constraint / ilişki |
|---|---|---|
| docs.data_policy_versions [I] | id uuid PK; policy_key text!; revision_no integer!; mode text!; environment_scope text!; data_class text!; status text!; access_policy_ref text?; retention_policy_ref text?; approval_ref text?; published_at timestamptz? | UQ(policy_key,revision_no); A/B/C/D pending real; no personal identifiers in ref; REAL_RESTRICTED requires explicit approved source and detailed policy |
| docs.document_types [R] | id uuid PK; code text!; display_name text!; status text! | UQ(code); EK-1, EK-1A known types; unknown classification nullable field not fake official type |
| docs.template_versions [R] | id uuid PK; document_type_id uuid!; official_document_no text!; publication_date date!; official_revision_no text!; official_revision_date date?; page_spec text!; source_ref text!; status text! | UQ(document_type_id,official_document_no,official_revision_no); FK type; M25 00 blank rev date and 01 08.07.2026 accepted separately, version change not row overwrite |
| docs.requirement_plan_versions [R/I] | id uuid PK; internship_type_id uuid!; policy_version_id uuid!; plan_key text!; revision_no integer!; status text!; source_ref text?; definition_hash bytea! | UQ(plan_key,revision_no); FK type, policy; real plan approved source; incomplete ≠ empty+complete |
| docs.requirement_entries [R/I] | id uuid PK; plan_version_id uuid!; slot_code text!; phase text!; document_type_id uuid!; mandatory boolean!; min_count integer!; max_count integer?; gate_code text!; deadline_rule_ref text? | UQ(plan_version_id,slot_code); FK plan/type; CK min_count≥0 and max_count null or ≥min; official multiplicity/gate Q-01/02 |
| docs.application_slots [I] | id uuid PK; application_id uuid!; requirement_entry_id uuid!; ordinal integer!; current_document_id uuid?; updated_at timestamptz! | UQ(application_id,requirement_entry_id,ordinal); FK app, requirement_entry, document; CK ordinal>0; current plan/phase compatibility in guard; slot mandatory comes from versioned entry |
| docs.documents [I] | id uuid PK; context_kind text!; environment_scope text!; application_slot_id uuid?; declared_type_id uuid?; data_policy_version_id uuid!; latest_revision_id uuid?; created_by uuid! | FK slot/type/policy/user, revision; CK OPERATIONAL requires slot, BENCHMARK does not; UQ(application_slot_id) allows null; document never belongs two slots |
| docs.file_objects [X] | id uuid PK; private_storage_key text!; sha256 bytea!; byte_size bigint!; media_type text!; storage_state text!; data_policy_version_id uuid!; created_by uuid?; purged_at timestamptz? | UQ(private_storage_key); CK octet_length(sha256)=32, size≥0; private ref not public URL; hash not dedup/auth; OBJECT_AVAILABLE/TEMP/QUARANTINED/PURGED states |
| docs.document_revisions [X/I] | id uuid PK; document_id uuid!; revision_no integer!; file_object_id uuid!; uploader_id uuid!; uploaded_at timestamptz!; file_status text!; safe_original_name text?; upload_correlation_id uuid! | UQ(document_id,revision_no); UQ(id,document_id); FK document/file/user; CK revision>0; original name may contain PII—omit by default; upload time and bytes immutable; file state operational changes only |

Slot/current document pointer and document/latest revision pointer composite FK self-scope. UQ docs.documents(id,application_slot_id) and docs.application_slots(current_document_id,id) → docs.documents(id,application_slot_id); docs.documents(latest_revision_id,id) → docs.document_revisions(id,document_id). Add nullable pointers after parent table exists, publish/submit transaction validates required values. Cross-context already assigned slot cannot silently reassign; replan new approved policy/slot + explicit migration. File object data policy/scope must match revision owner; access via document/application scope, not direct bucket URL. Revision original PDF never replaced; evidence derivatives own file_objects.

Template observation belongs AuditRun classification snapshot; repeated runs can disagree. Do not store AI-detected template as mutable canonical truth on original revision (unless separate display projection explicitly marked latest). M0 routing and M25 template version evaluation separate.

## 9. Data dictionary — AI Intelligence & Rules

| Tablo [sınıf] | Sütunlar | Constraint / ilişki |
|---|---|---|
| intelligence.rule_definitions [R] | id uuid PK; rule_code text!; document_type_id uuid!; source_matter_no integer?; status text! | UQ(rule_code); source identity immutable; EK-1 000–022,025,026 active; 023 disabled/024 merged metadata only, no active result |
| intelligence.rule_versions [R] | id uuid PK; rule_definition_id uuid!; revision_no integer!; evaluation_mode text!; validator_key text!; params jsonb!; dependency_rule_codes jsonb!; source_ref text!; definition_hash bytea!; status text! | UQ(rule_definition_id,revision_no); UQ(id,rule_definition_id); CK K/V/H; validated whitelist, dependency graph cycle-free at publish |
| intelligence.rule_pack_versions [R] | id uuid PK; pack_key text!; revision_no integer!; document_type_id uuid!; compatibility_config jsonb!; effective_from date?; status text!; source_ref text!; pack_hash bytea!; published_by uuid?; published_at timestamptz? | UQ(pack_key,revision_no); FK type/users; immutable after publish; compatibility allowlist, release and rollback pointer separate policy, not infer latest purely numeric |
| intelligence.rule_pack_entries [R] | pack_version_id uuid!; rule_definition_id uuid!; rule_version_id uuid!; evaluation_order integer!; enabled boolean! | PK(pack_version_id,rule_definition_id); UQ(pack_version_id,rule_version_id); FK pack; composite FK(rule_version_id,rule_definition_id) → rule_versions(id,rule_definition_id); no duplicate rule versions; dependency order validation |
| intelligence.model_profiles [I] | id uuid PK; profile_key text!; revision_no integer!; provider_kind text!; model_name text!; artifact_sha256 bytea?; projector_sha256 bytea?; runtime_version text!; prompt_version text!; config_payload jsonb!; config_hash bytea!; execution_mode text!; state text! | UQ(profile_key,revision_no); LOCAL_CPU/LOCAL_GPU/MOCK; actual-model required provenance; frozen after publish; no credentials or raw prompt with student data |
| intelligence.audit_runs [I] | id uuid PK; revision_id uuid!; submission_snapshot_id uuid?; rule_pack_version_id uuid?; model_profile_id uuid?; calendar_version_id uuid?; observed_type_id uuid?; observed_template_id uuid?; classification_rule_version_id uuid?; routing_disposition text!; status text!; row_version integer!; request_key text!; context_hash bytea!; context_snapshot jsonb!; finalized_snapshot_at timestamptz?; requested_by uuid?; started_at timestamptz?; finished_at timestamptz? | FK revision/submission/pack/model/calendar/type/template/routing-rule/user; scoped UQ(revision_id,request_key); UQ(id,revision_id), UQ(id,rule_pack_version_id); null pack only routing phase/non-applicable; execution snapshot pinned before other rules |
| intelligence.field_observations [P] | id uuid PK; audit_run_id uuid!; field_key text!; observation_index integer!; observation_state text!; raw_value_ref text?; normalized_value_ref text?; safe_value jsonb?; extraction_method text!; evidence_ref_ids jsonb?; source_span_ref text? | UQ(audit_run_id,field_key,observation_index); FK run; PRESENT/MISSING/UNREADABLE/CONFLICT; safe_value allowlist only non-sensitive; evidence link list validated run scope, not unrestricted raw paths |
| intelligence.rule_results [I/P] | id uuid PK; audit_run_id uuid!; rule_definition_id uuid!; rule_version_id uuid!; pack_version_id uuid?; result_kind text!; disposition text!; decision text?; reason_code text!; safe_explanation text!; restricted_details_ref text?; timing_ms integer?; finalized_at timestamptz! | UQ(audit_run_id,rule_definition_id); UQ(id,audit_run_id); FK run/rule definition and composite rule version; regular results composite membership of same running pack; routing M0 special; DECIDED iff PASS/FAIL; immutable finalized result |
| intelligence.evidence_refs [X/I] | id uuid PK; audit_run_id uuid!; revision_id uuid!; page_no integer?; region jsonb?; object_locator_ref text?; artifact_file_object_id uuid?; evidence_kind text!; safe_description text? | FK run/revision/file; UQ(id,audit_run_id); composite FK(audit_run_id,revision_id) → audit_runs(id,revision_id); page_no≥1 if present; region unit/coordinates contract 06; artifact policy/scope validated |
| intelligence.rule_result_evidence [I] | rule_result_id uuid!; evidence_ref_id uuid!; audit_run_id uuid! | PK(rule_result_id,evidence_ref_id); composite FK(result_id,run_id) and (evidence_id,run_id); prevents cross-run evidence graft |

**M0 routing special case:** S1 tutarlı EK-1A → EK-1 research scope dışı, çelişki → M0 FAIL. Routing step yetkili/pinned BR-EK1-000 RuleVersion ile run'da kayıtlı; `result_kind = ROUTING`, pack_version_id null olabilir, rule_version_id must equal run.classification_rule_version_id, rule_definition must be BR-EK1-000 (application/constraint trigger), UQ(run,rule_definition_id) M0 double-count önler. Diğer sonuçlar `result_kind = PACK` ve pack_version_id not null, composite FK(run_id,pack_version_id) + FK(pack_version_id,rule_version_id) to rule_pack_entries. M0 SONUCU seçilmiş pack ile uyumlu olmalı, incompatibility → explicit issue. Pack seçildiğinde ilk routing sonucu tekrar üretilmez; full pack evaluation kural sayısını buna göre hesaplar. Bilinmeyen belge için approved EK-1 pack uydurma. Snapshot lifecycle: routing phase sınıflandırması tamamlanınca compatible context bir kez pin; terminal/processing sonrası frozen; later change = new run. S1 M0 çelişkisi sonrası downstream run Q-06.

RuleResult decision enum PASS/FAIL only. Disposition DECIDED/NOT_APPLICABLE/NEEDS_REVIEW/ERROR/NOT_EVALUATED. UNKNOWN, null decision için valid. Normal processing partial at finalization, unmet rules planned ledger'da explicit NOT_EVALUATED veya evaluation expected rows; coverage düşürülmez. S1 ikili akademik metriklerde ayrıca exclusions belirtilir. Validating wrong value (e.g. 11 haneli student number) observation'a yazılabilmeli, DB CHECK ile kaybedilmemeli. Kural sonucu reason ve evidence yetkiyle sunulur.

RuleResult evidence links normalized; field observations evidence ids JSONB MVP yalnız audit read projection, kaynak FK evidence olarak esas alınır ve tüm id'ler aynı run içinde validate edilir. Güçlü relational integrity gerekirse ileride observation_evidence bridge (scope değişikliği ile) eklenir, şimdilik gereksiz tablo yok.

## 10. Data dictionary — Commission

| Tablo [sınıf] | Sütunlar | Constraint / ilişki |
|---|---|---|
| commission.reviews [I/P] | id uuid PK; application_id uuid!; application_version integer!; submission_snapshot_id uuid!; reviewer_id uuid!; phase text!; review_status text!; decision text?; reason_code text?; safe_reason text?; restricted_reason_ref text?; decided_at timestamptz?; decision_scope_ref text? | FK app/snapshot/user; UQ(id,application_id); snapshot composite FK belongs app; review status DRAFT/RECORDED/SUPERSEDED issue/history; decision enum APPROVE/REJECT/REQUEST_REVISION (official permission T); RECORDED needs reason+decision+time |
| commission.review_documents [I] | review_id uuid!; application_slot_id uuid!; revision_id uuid! | PK(review_id,application_slot_id); FK review/slot/revision; exact revision belongs reviewed submit snapshot; cross-table transaction guard |
| commission.review_audits [I] | review_id uuid!; audit_run_id uuid!; revision_id uuid! | PK(review_id,audit_run_id); FK review/run/revision; composite FK(audit_run_id,revision_id); ensure review_documents contains revision; audit result not overwritten |
| commission.revision_requests [I/P] | id uuid PK; application_id uuid!; review_id uuid!; phase text!; status text!; requested_by uuid!; safe_reason text!; due_at timestamptz?; deadline_policy_ref text?; responded_snapshot_id uuid?; closed_at timestamptz? | composite FK(review_id,application_id); FK snapshot/users; immutable request via history, response state changes; deadline source required if due_at not null |
| commission.revision_targets [I/P] | id uuid PK; request_id uuid!; application_slot_id uuid!; revision_id uuid?; rule_result_id uuid?; safe_reason text! | FK request/slot/revision/result; target within same app and revision belongs slot; rule result exact run revision; null revision for missing slot |

Human review and reference label different contexts. Product decision application through guarded command; direct UPDATE applications.status forbidden normal repo path. Approval transaction compares current version, current submission, required plan, revision set and current scope with review. Single/collective official authority T; no fake independent votes or quorum chosen. Commission review immutable recorded decision. SUPERSEDED marker only lifecycle; content/human decision remains. Ret final post-stage semantics Q-02; COMPLETED only authorized positive final decision. Override if official policy permits, reason/source scope; AI result never edited. Final archive/readonly.

## 11. Data dictionary — Research

| Tablo [sınıf] | Sütunlar | Constraint / ilişki |
|---|---|---|
| research.dataset_versions [I] | id uuid PK; dataset_key text!; revision_no integer!; data_policy_version_id uuid!; origin_type text!; manifest_hash bytea!; status text!; provenance_ref text! | UQ(dataset_key,revision_no); data scope synthetic/real separate; immutable published manifest |
| research.dataset_items [I/P] | id uuid PK; dataset_version_id uuid!; revision_id uuid!; origin_group_id text!; split text!; origin_type text!; inclusion_status text!; exclusion_reason_code text?; provenance_ref text? | UQ(dataset_version_id,revision_id); FK dataset/revision; permitted split DEV/BENCHMARK/HOLDOUT; guard same origin_group stays same split for manifest, near-duplicate check and frozen split |
| research.label_set_versions [I] | id uuid PK; label_set_key text!; revision_no integer!; source_kind text!; source_ref text!; dataset_version_id uuid?; protocol_version text!; status text! | UQ(label_set_key,revision_no); FK dataset if applicable; source_kind CONSENSUS_ONLY/SYNTHETIC_GROUND_TRUTH, no inferred independent votes; immutable published labels |
| research.reference_labels [I/P] | id uuid PK; label_set_version_id uuid!; revision_id uuid!; rule_version_id uuid!; reference_decision text?; eligibility text!; consensus_provenance text!; exclusion_reason_code text?; protected_note_ref text? | UQ(label_set_version_id,revision_id,rule_version_id); FK labels/revision/rule; CK eligibility INCLUDED/EXCLUDED/UNKNOWN; included label needs PASS/FAIL; unknown flag not equivalent consensus |
| research.evaluation_runs [I] | id uuid PK; dataset_version_id uuid!; label_set_version_id uuid?; protocol_version text!; target_pack_version_id uuid?; model_profile_id uuid?; status text!; metric_snapshot jsonb?; coverage_snapshot jsonb?; config_hash bytea!; requested_by uuid!; started_at timestamptz?; finished_at timestamptz? | FK refs/user; frozen target protocol, label set missing means unlabeled functional benchmark, not scored human comparison; no mixed real/synthetic metric claim |
| research.evaluation_items [I] | id uuid PK; evaluation_run_id uuid!; dataset_item_id uuid!; rule_version_id uuid!; audit_run_id uuid?; rule_result_id uuid?; reference_label_id uuid?; eligibility text!; exclusion_reason_code text?; evaluated_pair_state text! | UQ(evaluation_run_id,dataset_item_id,rule_version_id); expected denominator row even if prediction/reference missing; target same dataset/run/revision/rule version; FK item/run/result/label; guard exact matching, immutable finalized |

Label join: require evaluation.dataset_version = item.dataset_version; item.revision_id = audit_run.revision_id = reference_label.revision_id; expected rule_version_id = result.rule_version_id = label.rule_version_id. Label set version matches evaluation and reference label. Nullable prediction/reference permitted for coverage/exclusion; if both labels valid/included but AI null, track abstain/ERROR separately. Prediction result if present must belong audit_run (composite FK via rule_results(id,audit_run_id)); require explicit audit_run when result_id not null (CHECK, because composite FK null otherwise bypasses). Prediction/label mismatches cannot contribute confusion matrix. Store inclusion unknown rather than force true. Ground truth synthetic distinct; real metrics holdout separate from dev/ablation. origin_group integrity checked during manifest publish transaction (lock dataset version and consistent split; optional separate group table if measured need). No data copying by default; authorized reference after policy check.

## 12. Data dictionary — Operations and durable jobs

| Tablo [sınıf] | Sütunlar | Constraint / ilişki |
|---|---|---|
| ops.jobs [I] | id uuid PK; job_type text!; audit_run_id uuid?; evaluation_run_id uuid?; request_key text!; state text!; priority integer!; available_at timestamptz!; attempt integer!; max_attempts integer!; lease_owner text?; lease_until timestamptz?; fencing_token bigint!; last_error_code text?; updated_at timestamptz! | UQ(job_type,request_key); FK run/evaluation; CHECK job kind target XOR, attempt≥0, max_attempts>0, attempt≤max_attempts, RUNNING requires lease; token monotonically increments; other job kinds explicit migration |
| ops.idempotency_records [I] | id uuid PK; actor_scope_key text!; command_type text!; request_key text!; fingerprint bytea!; result_ref text?; response_code integer?; state text!; expires_at timestamptz? | UQ(actor_scope_key,command_type,request_key); unique insert/transaction; mismatch conflict; TTL policy T; no response payload PII |
| ops.domain_events [I] | event_id uuid PK; event_type text!; schema_version integer!; aggregate_kind text!; aggregate_id uuid!; aggregate_version integer!; actor_id uuid?; correlation_id uuid!; payload jsonb!; publish_state text!; occurred_at timestamptz!; delivered_at timestamptz? | event identity dedup; restricted allowlisted opaque fields, no raw PDF/PII; transactional outbox/event stream; payload refs validate in service |
| ops.notifications [I] | id uuid PK; event_id uuid!; recipient_user_id uuid!; notification_kind text!; channel text!; safe_template_code text!; resource_ref text?; state text!; seen_at timestamptz? | UQ(event_id,recipient_user_id,notification_kind,channel); FK event/user; in-app first; raw note excluded |
| ops.audit_events [I] | id uuid PK; actor_id uuid?; actor_kind text!; action text!; resource_type text!; resource_id uuid?; result_code text!; correlation_id uuid!; occurred_at timestamptz!; safe_metadata jsonb! | append-only controlled retention; actor FK users if known; event ID and timestamp, no identity/PDF payload; access itself audited |

**Job model:** same logical audit job retries update ops.jobs with new attempt/fencing_token; no new job row merely due to retry. Explicit re-audit new RunId and new request key. Job target check prevents nullable FK from treating an unrelated job as valid. UQ(audit_run_id) WHERE audit_run_id IS NOT NULL for one audit logical job; evaluation jobs likewise when enabled. At-least-once execution with idempotent finalization, not exactly-once external side effects. max_attempts exhausted -> DEAD and linked run PARTIAL/FAILED or unresolved; re-audit intentional request.

## 13. Ana integrity rules ve SQL örnekleri

Bu SQL parçaları **migration tasarım örnekleridir**; bütün bağımlı tabloları içeren runnable migration değildir ve henüz PostgreSQL üzerinde çalıştırılmamıştır. PostgreSQL CHECK yalnız aynı row'a güvenilir constraint uygular, cross-row için FK/UNIQUE/EXCLUDE ve transaction guard kullanılır [R1]. Null CHECK'i geçirebilir; NOT NULL explicit.

| ID | DB/command garantisi | Enforcement |
|---|---|---|
| DBI-01 | PK, required values, code/state constraints, positive version | PK/NOT NULL/CHECK |
| DBI-02 | Operational document slot zorunlu; benchmark slot yasak | docs.documents CHECK + FK |
| DBI-03 | latest document/revision ve current submission aynı owner | Composite FK + atomic update |
| DBI-04 | Immutable revision upload metadata/snapshot/rule version | Repository immutable commands; DB privilege/controlled trigger; retention exception |
| DBI-05 | Bir revision sırası/document, tek result/audit+rule definition | UQ |
| DBI-06 | rule_version its rule_definition, pack membership, AuditRun same pack | Composite FK; routing exception guarded; source pack publish validate |
| DBI-07 | Evidence aynı run/revision | Composite FK/bridge |
| DBI-08 | Decision iff DECIDED; non-decision null | CK + NOT NULL disposition/reason |
| DBI-09 | Submission snapshot/slot ve review exact current revision set | FK + same-app guard + CAS transaction |
| DBI-10 | Approval actor and transition allowed, AI has no approval permission | Application domain guard + DB grants; update history atomic; no generic status endpoint |
| DBI-11 | Research manifest/label revision/rule/version match | FK/unique + scoped transaction checks; mismatch excluded |
| DBI-12 | Claim/lease fencing, one logical run job, retry safe | UQ, CK, CAS, short row lock |
| DBI-13 | No duplicate submit/notification | Idempotency unique insert; notification composite UQ |
| DBI-14 | Real data handling gate and safe ref authorization | Approved data policy + object scope; repository/API, least privilege |
| DBI-15 | New published config no old audit rewrite | Versioned FK + immutable states; migration |
| DBI-16 | Unknown official plan not equated empty required list | plan status check + application guard |
| DBI-17 | Hard delete/retention not silent historical overwrite | Restrict defaults, approved purge transaction/file reconciliation |
| DBI-18 | Role + assignment + resource authorization | API/worker check + DB least privilege; admin role not default human review |

Örnek typed state and pointer constraints (ilgili tablolar oluşturulunca):
```sql
ALTER TABLE internship.applications
  ADD CONSTRAINT ck_app_state CHECK (status IN (
    'DRAFT','SUBMITTED','VALIDATING','REVIEW_PENDING','REVISION_REQUIRED',
    'APPROVED','REJECTED','ADMIN_PENDING','ACTIVE','CHANGE_REQUESTED',
    'POST_INTERNSHIP_REVIEW','COMPLETED','ARCHIVED')),
  ADD CONSTRAINT ck_app_version CHECK (row_version > 0);
ALTER TABLE internship.applications
  ADD CONSTRAINT fk_app_current_submission
    FOREIGN KEY (current_submission_id, id)
    REFERENCES internship.submission_snapshots (id, application_id),
  ADD CONSTRAINT fk_app_approved_submission
    FOREIGN KEY (approved_snapshot_id, id)
    REFERENCES internship.submission_snapshots (id, application_id);
ALTER TABLE docs.documents
  ADD CONSTRAINT fk_doc_latest_revision
    FOREIGN KEY (latest_revision_id, id)
    REFERENCES docs.document_revisions (id, document_id);
ALTER TABLE intelligence.rule_results
  ADD CONSTRAINT uq_run_rule UNIQUE (audit_run_id, rule_definition_id),
  ADD CONSTRAINT ck_rule_decision CHECK (
    (disposition = 'DECIDED' AND decision IS NOT NULL
     AND decision IN ('PASS','FAIL'))
    OR
    (disposition IN ('NOT_APPLICABLE','NEEDS_REVIEW','ERROR','NOT_EVALUATED')
     AND decision IS NULL)
  ),
  ADD CONSTRAINT ck_rule_result_kind CHECK (
    (result_kind = 'PACK' AND pack_version_id IS NOT NULL)
    OR (result_kind = 'ROUTING' AND pack_version_id IS NULL)
  ),
  ADD CONSTRAINT fk_result_pack_membership
    FOREIGN KEY (pack_version_id, rule_version_id)
    REFERENCES intelligence.rule_pack_entries (pack_version_id, rule_version_id),
  ADD CONSTRAINT fk_result_run_pack
    FOREIGN KEY (audit_run_id, pack_version_id)
    REFERENCES intelligence.audit_runs (id, rule_pack_version_id);
```
Columns status/disposition/result_kind mandatory; routing null intentionally bypasses composite membership only with routing service/trigger verifies fixed M0. Target composite UQ defined in dictionary. Cyclic FK nullable pointer set after child insert inside transaction; never create dangling pointer via disable FK option. Schema names and constraints in migrations stable.

Example state CAS:
```sql
UPDATE internship.applications
SET status = :to_status,
    row_version = row_version + 1,
    updated_at = now()
WHERE id = :application_id
  AND row_version = :expected_version
  AND status = :from_status
RETURNING id, row_version;
```
No rows → 409 conflict. Auth and guard evaluated prior inside transaction; lock application row before reading dependent current slot/review snapshot. All revision-affecting writes take same app lock and increment version; avoid window between check and mutation. Insert status_history + event/idempotency record together. No update from arbitrary client status. Lock ordering application → slot → document → revision/review; worker run/job ordering globally consistent; deadlock/serialization retry bounded where idempotent.

## 14. Index stratejisi

Başlangıçta PK/UQ indexes dışında yalnız bilinen query shape. PostgreSQL referenced key PK/UQ indexes otomatik, FK referencing columns automatic index değildir [R1]; join/delete/query patterns için uygun index. Partial index predicate gerçek sorgu filtresiyle uyumlu olmalı [R2]. Plan ve benchmark görmeden her JSON/field için indeks açma.

| Index (öneri) | Query / neden |
|---|---|
| internship.applications(student_id, updated_at DESC) | Öğrencinin başvuru listesi |
| internship.applications(status, updated_at DESC) | Komisyon/operasyon dashboard; auth assignment ile join |
| internship.assignments(user_id, application_id) WHERE revoked_at IS NULL | Yetkili atamalar |
| internship.applications(organization_id) | Kurum ilişkisi sorgusu |
| internship.status_history(application_id, occurred_at, event_sequence) | Timeline |
| internship.submission_snapshots(application_id, sequence_no) UNIQUE | Snapshot geçmişi |
| docs.application_slots(application_id, requirement_entry_id, ordinal) UNIQUE | Belge plan slotları |
| docs.document_revisions(document_id, revision_no) UNIQUE | Revision tarihi/lookup |
| docs.file_objects(sha256) non-unique | Yetkili duplicate candidate; security scope ayrıca filtre |
| intelligence.audit_runs(revision_id, created_at DESC) | Revision geçmişi |
| intelligence.audit_runs(status, created_at) | Queue/status projection |
| intelligence.rule_results(audit_run_id,rule_definition_id) UNIQUE | Madde sonuçları |
| intelligence.rule_results(rule_version_id, disposition, decision) | Benchmark/repor; actual selectivity ölç |
| commission.reviews(application_id,created_at DESC) | Review geçmişi |
| research.dataset_items(dataset_version_id,origin_group_id,split) | Split validation |
| research.reference_labels(label_set_version_id,revision_id,rule_version_id) UNIQUE | Label matching |
| research.evaluation_items(evaluation_run_id,dataset_item_id,rule_version_id) UNIQUE | Coverage/metric |
| ops.jobs(available_at,priority DESC,created_at) WHERE state IN ('QUEUED','RETRY_SCHEDULED') | Claim hazır işler |
| ops.jobs(lease_until) WHERE state='RUNNING' | Expired lease reconciliation |
| ops.domain_events(publish_state,occurred_at) | Outbox |
| ops.notifications(recipient_user_id,created_at DESC) | Kullanıcı görev listesi |
| ops.audit_events(resource_type,resource_id,occurred_at DESC) | Yetkili audit |
| iam.sessions(expires_at) | Expired session cleanup |

FK indexes, composite UQ already-covered duplication check migration review. No arbitrary text/GIN/trigram PII index; model config JSONB GIN only when concrete query. EXPLAIN (ANALYZE, BUFFERS) synthetic seeded load, p50/p95 query/queue lag, index size, writes. Start small; partitioning archived audit events only measured growth and retention need. Query plan overhead may differ tiny dataset; not claim performance from index presence.

## 15. DB queue ve transaction örneği

Queue state QUEUED/RUNNING/SUCCEEDED/RETRY_SCHEDULED/DEAD/CANCELLED. Job ready claim transaction short. PostgreSQL SKIP LOCKED queue-like tables için kullanılabilir fakat tutarlı genel sorgu görünümü değildir [R3]. Claim sırasında model çalıştırma yok.

```sql
WITH candidate AS (
  SELECT id
  FROM ops.jobs
  WHERE state IN ('QUEUED','RETRY_SCHEDULED')
    AND available_at <= now()
    AND attempt < max_attempts
  ORDER BY priority DESC, available_at, created_at, id
  FOR UPDATE SKIP LOCKED
  LIMIT 1
)
UPDATE ops.jobs AS j
SET state = 'RUNNING',
    lease_owner = :worker_id,
    lease_until = now() + :lease_duration,
    attempt = j.attempt + 1,
    fencing_token = j.fencing_token + 1,
    updated_at = now()
FROM candidate
WHERE j.id = candidate.id
RETURNING j.id, j.audit_run_id, j.fencing_token, j.lease_until;
```

Lease expiry reconciliation separate short transaction: lock RUNNING expired rows, CAS token/state change, retry scheduled if attempts remain with backoff, else DEAD + corresponding run unresolved. Reclaim/retry and stale heartbeat/finalize serialize same job row. Finalization:
1. Lock job row, verify state RUNNING, owner, fencing token, lease still valid (server time), relevant run status and pinned config; lock run. No model inside tx.
2. Write results only when unique(run,rule_definition) absent or exact idempotent same result; mismatch not overwrite. Verify pack membership, disposition and expected coverage; PARTIAL if incomplete.
3. Mark AuditRun terminal and job SUCCEEDED or appropriate terminal state; result rows and terminal state same commit. No duplicate notification (outbox + UQ).
4. Old worker cannot write after lease lost or run terminal. Heartbeat owner/token check. Explicit new audit gets new run IDs. Timeout cannot yield PASS.

Transaction isolation initial READ COMMITTED with row locks, CAS and unique/FK; research publication/shadow transactions need locked aggregate (manifest/pack). SERIALIZABLE only measured or correctness justified; bounded retry on serialization/deadlock, no network/long inference transaction. Idempotency record inserted atomic with command event or locked reservation for ongoing stage; response recovery via resource ref. Crash after commit returns original outcome; file vault cross-store reconciliation below.

## 16. Publication, file consistency, redaction, restore

- Rule pack/template/calendar/policy publication: validate source, role/permission, allowed mode, required metadata, no duplicates/cycles, evidence/fixture pass, compatibility, immutable definition hash. One transaction publish new version and approved pointer (pointer belongs versioned policy selection; do not mutate historical pack). Concurrent publish serialize same catalog key. Revert by switching selection back to approved version, not delete rows.
- File two-phase operational flow: authorize/data policy -> stream quarantine/temp -> compute hash/size and safe parse -> atomic rename within same filesystem -> write AVAILABLE revision + pointer + event/lock app in DB. Crash after file move before DB commit means orphan reconcile after safe grace period. Crash before publish retains temp/quarantine; no AVAILABLE document without durable bytes. Object store future adapter uses comparable staging/metadata confirmation, no rename assumption.
- DB and file snapshot consistent backup using paused writes or coordinated manifest with IDs/hash/paths and DB snapshot. Read-only model artifacts hash. Restore validates foreign keys, missing/orphan blobs, integrity hash, rule/label snapshot refs and expired job leases; restore into isolated environment, never real dump in CI.
- Deletion: data policy explicit classification and authorized process. Archived status ≠ delete. Purge content and protected value refs only after approved retention; retain minimal tombstone when allowed, otherwise coordinated deletion of dependent record references with no invented history. Re-run eligibility affected -> unavailable/unknown; previous metrics retention per policy. Secure erasure/backup lifecycle Q-08.
- Access: PostgreSQL service roles app_api, worker, migration_owner, research_read/application service; privileges scoped to schemas and operations, no broad superuser; same DB service account alone cannot prove end-user authorization. Optional RLS later with transaction-local scoped claims/connection pool reset and independent tests; initial backend object checks mandatory; no claim isolation verified before tests. Actual encryption, key storage/rotation/backup policy T; password hash separate, database at rest encryption vs field-level distinct. General telemetry never raw PII, PDF, prompt, image, even when error/trace.

## 17. Migration plan — 6 aşamalı öneri

Alembic revision tree, dependency graph ve DB schema namespace order; autogenerated migration candidate elle reviewed; PostgreSQL DDL changes reviewed, lock/time risk. Exact revision ids implementation'da. Expand → backfill → validate/dual-read if needed → contract after verification. Published data migration preserves version identity and source; no silent destructive overwrite. Migration test on synthetic copy, then approved restore rehearsal. Downgrade destructive ise backup/roll-forward plan, blindly downgrade değil.

| Migration gate | İçerik | Çıkış koşulu |
|---|---|---|
| M1 Foundation | iam, registry, data policy catalogue, enums/checks, ops audit/idempotency | Synthetic login/RBAC/access + schema migration test |
| M2 Domain+documents | types, policy/calendar, requirement plan/entry, application/slot, private file/revision, snapshots/status/assignment; add deferred cross-reference FK after create | Draft/submit, revision integrity, restore FK tests |
| M3 Intelligence | rules/version/packs/entries, model profiles, audit/observation/result/evidence, jobs (ops), publish source fixture | EK-1 25 active entries, constraints & lease test; local model integration later |
| M4 Commission | reviews/review refs, revision requests/targets, state pointer/history FK, re-review guards, notifications/outbox | Stale review blocked, audit history preserved |
| M5 Full lifecycle | admin tasks/change requests/post-stage fields, additional approved policy/catalogs/pack seeding | Real source Q-01/02/09 confirmed before full acceptance |
| M6 Research | dataset/label/evaluation tables; jobs.evaluation_run_id FK extension; synthetic test + approved real dataset import | Exact matching, split isolation, coverage, restore |

Phased FK creation order handles cycles: apps current snapshot, slots/documents current pointers, reviews/application status history decision_ref, jobs evaluation FK. At M3 jobs only audit run kind; M6 adds second target and expands CHECK via migration. Partially deployed version old API/worker compatibility, no disabling FK checks as normal practice. Seed DEMO policy, test contacts and synthetic form metadata; official EK-1 rule pack source S1 after technical validator tests; EK-1A pack remains pending until official rules; no real PII in seed.

## 18. Acceptance test catalogue (taslak; henüz uygulanmadı)

| ID | Given/when | Expected |
|---|---|---|
| DB-T01 | M1–M6 empty synthetic DB migration | Schema create and FK validity; upgrade/rehearse restore |
| DB-T02 | Duplicate (document_id,revision_no) | UQ reject; existing revision unchanged |
| DB-T03 | Latest revision pointer another document | Composite FK reject |
| DB-T04 | Operational doc slot null / benchmark slot present | CHECK reject |
| DB-T05 | Current submission id from another app | Composite FK reject |
| DB-T06 | Duplicate results same run+rule identity; alternate version | UQ reject/idempotent existing exact result |
| DB-T07 | PACK result with rule absent in selected pack | Composite FK reject |
| DB-T08 | DECIDED with null decision; ERROR with PASS | CK reject both |
| DB-T09 | Evidence from another run/revision | Composite FK reject |
| DB-T10 | Concurrent upload + old review approval | Exactly one compatible CAS update; stale reject, timeline history correct |
| DB-T11 | Concurrent two workers claim same ready job | Only one lease/fencing token wins |
| DB-T12 | Lease timeout then stale worker finalization | Old token rejected; new valid owner only |
| DB-T13 | Duplicate command key same payload; different payload | Original ref; conflict on changed payload |
| DB-T14 | Publish pack v2 after v1 completed | v1 snapshot/results unchanged |
| DB-T15 | Unauthorized student reads another document/result | Service denies; test no PII/log leakage |
| DB-T16 | Real file ingest with pending data policy | Blocked before runtime; no real blob leakage |
| DB-T17 | Reference label same doc but different revision/rule | Excluded/unknown; denominator and reason visible |
| DB-T18 | Same origin_group across DEV and HOLDOUT in dataset version | Manifest publish rejects |
| DB-T19 | Missing prediction, missing or unknown inclusion label | No fake PASS/FAIL; coverage/exclusion row exists |
| DB-T20 | File staged then SQL commit fails | Revision not AVAILABLE; orphan reconciliation detects |
| DB-T21 | Archive/delete request without authorized retention | Content not silently deleted; policy issue |
| DB-T22 | Backup + restore under isolated synthetic environment | Hash/references valid, lease recovery, no dangling blob |
| DB-T23 | Unauthorized generic status update or stale snapshot | Domain API/DB grant blocks; no AI-induced APPROVED |
| DB-T24 | Unresolved plan vs known empty optional plan | Unknown cannot satisfy required gate |
| DB-T25 | Job target constraints, result pack routing M0 | XOR target check, routing only pinned BR-EK1-000, no double M0 |

DB checks cannot enforce institutional approval by themselves. Service/transaction checks tested via integration tests on actual PostgreSQL, not SQLite substitute. No test stated as executed.

## 19. Traceability, risks and open decisions

| SRS & invariant group | Schema/constraint | Açık risk |
|---|---|---|
| FR-001–005; INV-01/02/05 | iam, registry, app/snapshot/policy | Q-02 actual authority and registration |
| FR-006–010,013,018,027; INV-03/04/07/22 | docs catalog/slot/revision, submission_slots, modern snapshots | Q-01/02 official packs, multiplicity, upload deadline exception |
| FR-008,011,012,015,021,024; INV-06/08–13/21 | intelligence + calendar + queue + result evidence | Q-05/06/07 hardware, calendar/validator |
| FR-014,019,026; INV-14–16 | commission/review, version CAS/history | Q-02 policy/override/final disposition |
| FR-016/017 | admin task/change requests | Q-02/09 actual coverage and external services |
| FR-022–023/025; INV-14/17/18 | research labels/manifest/evaluation | Q-03/04/08 shared label and consent |
| FR-020/024; INV-19/20 | ops events/notifications, data policy/file vault | Q-08 retention, secrecy, consent |
| NFR-001/004/005/006; NFR-007–009/012/013/014 | local private storage, workers, protected refs, constraints, snapshot, restore | exact storage/encryption/DB role and model implementation after approval |

D-DB-001 normalized relation, version snapshots, same DB: PROPOSED high design confidence; target PostgreSQL stack needs user approval. D-DB-002 55 tables target catalogue phased, no ready migration: PROPOSED; minimize service/relationship count when physical design spike sees unused/redundant concepts, preserve IDs and requirement coverage. D-DB-003 sensitive ref/real-data gate: high need, actual crypto/retention architecture BLOCKED Q-08. D-DB-004 database constraints + service workflow guards: high design confidence; verify DB role grants and actual integration tests. D-DB-005 PostgreSQL lease queue: medium confidence, throughput and contention measurement.

## 20. Definition of Done and references

- [x] 8 schemas, 55 target table definitions, data types, PK/FK/UQ and classification.
- [x] 2 principal ERDs, 18 integrity rules, indexing, transactions, idempotency and job consistency.
- [x] 6 migration gates and 25 database test scenarios.
- [x] Unresolved policy, data privacy, extra document rules and demo/full-scope distinction explicit.
- [ ] Confirm user/target environment and official flow/required documents.
- [ ] Generate SQLAlchemy models and executable Alembic migrations after repo inspection/stack approval; run actual PostgreSQL tests and restore rehearsal.
- [ ] Real PII schema and storage approval; benchmark/actual model selection.

References (official docs checked 26.12.2026; feature claims only, specific version chosen in implementation):
- [R1] PostgreSQL Constraints (unique/FK/check limitations): https://www.postgresql.org/docs/current/ddl-constraints.html
- [R2] PostgreSQL Partial Indexes: https://www.postgresql.org/docs/current/indexes-partial.html
- [R3] PostgreSQL SELECT, locking clause and SKIP LOCKED: https://www.postgresql.org/docs/current/sql-select.html

Sonraki belge: 06-AI-ENGINE-ARCHITECTURE.md. PDF ingestion/render/OCR, VLM extraction, JSON output/validation, evidence, rule runner, model profile CPU/GPU, hata ve coverage protokolü bu DB sözleşmesine bağlanır. Bu dosya tam çalıştırılabilir DDL/migration değil; fiziksel tasarım taslağıdır. Agent implementation aşamasında mevcut repo/stack incelenmeden dosyaları veya DB şemasını değiştirmemelidir.
