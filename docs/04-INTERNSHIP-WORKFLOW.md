# Akıllı Staj Süreç Yönetim Sistemi — Internship Workflow Specification

| Alan | Değer |
|---|---|
| Belge kimliği | WF-001 |
| Sürüm | 0.1.0 |
| Tarih | 26.12.2026 |
| Durum | PROPOSED — resmi süreç ve aktör yetkileri doğrulama bekliyor |
| Bağlı belgeler | 00-PROJECT-CHARTER.md, 01-SCOPE-AND-REQUIREMENTS.md, 02-DOMAIN-MODEL.md, 03-SYSTEM-ARCHITECTURE.md |
| Sonraki belge | 05-DATABASE-DESIGN.md |

## 1. Amaç, kapsam ve değişiklik disiplini

Bu sözleşme, öğrencinin başvuru oluşturmasından stajın kapanmasına kadar olan süreçte aktörlerin hangi komutu hangi durumda, hangi guard koşuluyla verebileceğini tanımlar. Domain modelindeki application, file, AuditRun ve RuleResult durum eksenleri korunur. Asenkron job state de ayrı altyapı eksenidir.

**Kaynaklar:** S1 = hocanın denetim_kurallari.html belgesi (17.10.2026, v1; EK-1 için 25 aktif madde); S2 = kullanıcı kapsam kararları (tüm staj yaşam döngüsü, EK-1A ve diğer zorunlu belgeler, tek bilgisayar/yerel AI, ortak komisyon referansı); S3 = önerilen ürün/teknik tasarım. C=CONFIRMED, P=PROPOSED, T=PENDING.

- Tam staj süreci ve ek belgeler C/S2; EK-1 doğrulama kuralları C/S1.
- Resmi başvuru kabul koşulları, idari/sigorta aşamaları, komisyon yetki modeli, ek belge listeleri, resmi son teslim tarihleri, iptal/itiraz ve staj sonrası kararlar Q-01/Q-02/Q-09 kapsamında T.
- Aşağıdaki geçişler P/S3; resmi üniversite uygulamasının birebir tarifi olarak sunulamaz.
- Workflow policy ve belge planı sürümlü olmalıdır. Kaynağı olmayan şartlar resmi politika olarak yayımlanmaz. Demo policy açıkça DEMO olarak işaretlenir, yalnız sentetik veriye uygulanır; eksik resmi politikayla operasyonel nihai onay verilmez.
- Bu doküman önceki domain modelini genişletir: staj sonrası revizyon ve ret alt durumları, idari takip ve değişiklik talebi alt süreci ayrıntılandırılır. Yalnız bunları destekleyen policy onaylanırsa üretim akışına açılır. Fiziksel şema/endpoint tasarımı sonraki dokümanlara aittir.

## 2. Aktörler ve permission sözleşmesi

| Aktör | Sorumluluk | Statü |
|---|---|---|
| STUDENT | Kendi profil ve başvurusu, belge yükleme, revizyon talebine cevap, süreç durumu | P |
| COMMISSION_REVIEWER | Yetki kapsamındaki başvuru ve kanıtı inceleme, gerekçeli komisyon kararı önerme/kaydetme | P; akademik ortak referans sağlanacak C/S2 |
| COMMISSION_DECISION_AUTHORITY | Onay/ret/revizyon ve nihai kapanış kararı verme yetkisi (role/permission mapping) | T: tek üye mi, ortak karar mı, başkan mı; Q-02 |
| ADMINISTRATIVE_OFFICER | İdari işleri/sigorta durumunu yetkili kayıtla takip | T/Q-02,Q-09 |
| SYSTEM_ADMIN | Kullanıcı ve scope yönetimi, onaylı policy/rule/calendar yayımlama, teknik operasyon | P; idari/komisyon kararı kendiliğinden yok |
| RESEARCH_EVALUATOR | İzinli dataset ve ortak label import, akademik benchmark | P; Q-03/Q-08 |
| SYSTEM_WORKER | Dosya, extraction, denetim ve job durumu; model sonucu kaydı | P; insan kararı yetkisi yok |
| FIRM_CONTACT | Belgede firma/yetkili bilgisi | Portal ve komut erişimi T; varsayılan login/permission yok |

Önerilen permission anahtarları: application.create, application.read_own, application.submit_own, document.upload_own, review.read_assigned, review.record, review.decide, administrative.record, application.complete, application.archive, policy.publish, audit.retry, research.manage, research.evaluate. Permission isimleri teknik adaydır; resmi rol eşlemesi gelene kadar DEMO scope dışına uygulanmaz. Her erişim rol/permission + nesne scope + workflow guard ile doğrulanır.

### Rol/komut matrisi (P; yalnız örnek izin modeli)

| Eylem | Öğrenci | Komisyon | İdari | Sistem admin | Araştırmacı | Worker |
|---|---|---|---|---|---|---|
| Başvuru oluştur / submit | Kendi | — | — | — | — | — |
| Belge yükle / düzelt | Kendi, izinli durum | — | — | — | — | — |
| Belge/AI sonucu görüntüle | Kendi | Atanmış | Minimum gerekli | Teknik metadata* | İzinli dataset* | Job scope |
| İnceleme kaydet | — | Atanmış | — | — | — | — |
| Başvuru onay/ret/revizyon | — | Ek karar yetkisi* | — | — | — | — |
| İdari durum kaydet | — | — | Yetkili* | — | — | — |
| Staj sonrası nihai karar | — | Ek karar yetkisi* | — | — | — | — |
| Policy/flow/rule/calendar publish | — | Onay kaynağı* | — | Ek yayın yetkisi* | — | — |
| AI job retry | —** | Yetkili scope* | — | Teknik scope* | Kendi benchmark* | Lease scope |
| Dataset/label işlemleri | — | Kaynak sağlayabilir* | — | — | İzinli scope* | Job scope |

* Resmî rol/atama, ihtiyaç ve veri izni doğrulanmalı. ** Öğrenciye yeni revision yükle veya denetim talebi UX'i verilebilir; çalışan job'ı sınırsız retry ettiremez. Arşivleme için ayrıca yetki gereklidir. Sistem yöneticisinin geniş teknik rolü gerçek belgeye/karara sınırsız erişim vermez.

## 3. Yaşam döngüsü: ana durum makinesi

ApplicationStatus, 02-DOMAIN-MODEL.md §7.1 ile uyumlu 13 ana durum kullanır. CANCELLED, WITHDRAWN, APPEAL gibi yeni resmi terminal durumlar onaylanmadığı için aktif enum'a eklenmez. Bunlara ilişkin talepler ayrı pending request/issue olarak modellenebilir; yetkisiz durum geçişi yapılmaz.

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> SUBMITTED : submit
    SUBMITTED --> VALIDATING : start validation
    VALIDATING --> REVIEW_PENDING : audit ready or issue
    REVIEW_PENDING --> REVISION_REQUIRED : authorized review
    REVISION_REQUIRED --> SUBMITTED : resubmit
    REVIEW_PENDING --> REJECTED : authorized decision
    REVIEW_PENDING --> APPROVED : authorized decision
    APPROVED --> ADMIN_PENDING : begin admin
    ADMIN_PENDING --> ACTIVE : authorized start
    ACTIVE --> CHANGE_REQUESTED : change request
    CHANGE_REQUESTED --> ACTIVE : accepted or declined
    ACTIVE --> POST_INTERNSHIP_REVIEW : post-stage entry
    POST_INTERNSHIP_REVIEW --> POST_INTERNSHIP_REVIEW : request revisions / submit / re-review
    POST_INTERNSHIP_REVIEW --> COMPLETED : authorized final approval
    COMPLETED --> ARCHIVED : archive
```

REJECTED için yeniden açma/itiraz, staj sonrası ret, erken sonlandırma, arşivden dönüş ve idari paralel işlere yönelik nihai politika T. Diyagrama doğrulanmamış otomatik geçiş eklenmemiştir. POST_INTERNSHIP_REVIEW içindeki revizyon döngüsü alt durum olarak kalır; başvuru başlangıç aşamasına dönmez.

### Ana durumların anlamı

| Status | Türkçe UI etiketi (P) | Kullanıcı ne görür? | Durum sahibi / kapı |
|---|---|---|---|
| DRAFT | Taslak | Düzenlenebilir başvuru, gereken evrak listesi, eksik bilgi | Öğrenci; sürümlü plan |
| SUBMITTED | Gönderildi | Gönderim zamanı ve sabit submit snapshot | Application service |
| VALIDATING | Belge denetimi sürüyor | Kuyruk, işleme ilerlemesi, teknik sorunlar | Audit coordinator |
| REVIEW_PENDING | Komisyon incelemesinde | Madde sonuçları / unresolved issues | Komisyon; AI tek başına karar vermez |
| REVISION_REQUIRED | Düzeltme gerekli | Madde ve belge bazında gerekçeli revizyon talebi | Öğrenci |
| APPROVED | Başvuru onaylandı | Yetkili komisyon kararı; staj henüz başlamadı | Komisyon |
| REJECTED | Başvuru reddedildi | Gerekçeli karar, itiraz yolu varsa resmi bilgi | Komisyon |
| ADMIN_PENDING | İdari işlemler bekleniyor | Onaylı idari görevler, eksik durum | Yetkili idari görevli |
| ACTIVE | Staj devam ediyor | Onaylı tarih/kapsam, değişiklik talebi | Yetkili süreç aktörü |
| CHANGE_REQUESTED | Staj değişikliği inceleniyor | Mevcut onaylı plan + ayrı değişiklik önerisi | Yetkili karar |
| POST_INTERNSHIP_REVIEW | Staj sonrası değerlendirme | Teslim listesi, denetimler, final inceleme | Öğrenci + komisyon |
| COMPLETED | Staj tamamlandı | Nihai yetkili değerlendirme, kapanış özeti | Komisyon/kurum (T) |
| ARCHIVED | Arşivlendi | Yetkili geçmiş erişimi; düzenleme kapalı | Yetkili arşiv işlemi |

Tamamlanmış/kabul edilmiş staj ile yalnızca tarih aralığı bitmiş staj aynı şey değildir. Tarih geçmesi APPROVED/ACTIVE/COMPLETED durumuna kendiliğinden geçiş yaptırmaz.

## 4. Workflow guard kataloğu

Guard = deterministik geçiş önkoşulu. Üç değerli değerlendirme: ALLOWED, BLOCKED, PENDING_INFORMATION. Bazı guard'lar yürütme sırasında policy'ye bağlıdır. Tüm guard'lar S3 teknik öneridir; içerdikleri S1/S2 koşulları kaynakla belirlenir.

| Guard ID | Koşul | Bloklama/çözüm |
|---|---|---|
| G-01 | Actor authenticated, permission ve nesne scope geçerli | AUTH_REQUIRED / FORBIDDEN; başka öğrenci verisi açıklanmaz |
| G-02 | Beklenen application version ve geçerli from-state | STALE_VERSION / INVALID_TRANSITION; güncel kayıt al |
| G-03 | WorkflowPolicyVersion aktif ve bağlama uygulanabilir; gerçek süreç için approved kaynak, demo yalnız synthetic | POLICY_NOT_READY; yönetim/hoca doğrulaması |
| G-04 | Başvuru tipi ve required document plan çözülebilir | UNRESOLVED_PLAN; eksik kurallar resmi onaya dönüşmez |
| G-05 | Submit için gerekli doğrulanmış alanlar ve onaylı planın submission gate şartları karşılanmış | MISSING_FIELDS / MISSING_REQUIRED_DOCUMENT; plan gereksinimi bilinmiyorsa unknown |
| G-06 | Yüklenen revision kullanılabilir, yetkili başvuruya bağlı ve güncel review scope'ta | DOCUMENT_UNAVAILABLE / STALE_DOCUMENT |
| G-07 | AuditRun snapshot revision/pack/calendar ile tutarlı; AI job outcome veya unresolved kaydı var | AUDIT_NOT_READY; bekle veya yetkili eskalasyon |
| G-08 | Komisyon karar sahibi atanmış/karar yetkili; official policy'nin ortak/tek karar mekanizması karşılanmış | REVIEW_AUTHORITY_PENDING / FORBIDDEN |
| G-09 | Review application_version ve revision set güncel, karar gerekçeli ve policy'nin zorunlu eligibility koşulları karşılanmış | STALE_REVIEW / APPROVAL_BLOCKED |
| G-10 | Revizyon talebi hedef slot/revision/alan/kural ve gerekçe ile açık | NO_REVISION_REQUEST / REVISION_SCOPE |
| G-11 | İdari görev planı çözülebilir; zorunlu görev durumları kaynakla doğrulanmış | ADMIN_REQUIREMENTS_PENDING / ADMIN_INCOMPLETE |
| G-12 | Onaylı tarih/başlangıç koşulları ve yetkili başlatma doğrulanmış | START_NOT_ELIGIBLE; otomatik saat tetiklemesi yok |
| G-13 | Değişiklik önerisi ayrı snapshot, gerekçeli, yetkili karar ve gerekli re-review planı var | CHANGE_POLICY_PENDING / CHANGE_REVIEW_REQUIRED |
| G-14 | Staj sonrası giriş ve teslim planı resmi policy ile çözülebilir; tarih ve varsa erken bitirme onayı doğrulanmış | POST_STAGE_POLICY_PENDING / POST_STAGE_BLOCKED |
| G-15 | Final teslim yükümlülükleri, güncel review/karar, idari ve staj koşulları onaylanmış | COMPLETION_BLOCKED; eksik item ve issue'lar görünür |
| G-16 | Arşiv yetkisi ve retention/erişim politikası belirli; açık blocking issue/işlem yok | ARCHIVE_BLOCKED / RETENTION_POLICY_PENDING |
| G-17 | Idempotency key, payload fingerprint ve command identity uyumlu; tekrar yan etkisiz | IDEMPOTENCY_CONFLICT; aynı isteğe orijinal sonuç |
| G-18 | Gerçek belge veri sınıfı ile izin/retention/erişim politikası uyumlu; sentetik demo ayrıca işaretli | DATA_POLICY_BLOCKED; gerçek yükleme/işleme başlamaz |
| G-19 | Aktif alan gözlemi M0/şablon/pack applicability ile uyumlu; eksik/çelişkili ise uygun review/unknown | CLASSIFICATION_CONFLICT / RULE_PACK_MISSING |
| G-20 | Worker job lease ve fencing token geçerli; terminal state değişmemiş | STALE_ATTEMPT; terminal kayıt korunur |

G-01, G-02 (uygunsa), G-17 (side-effect oluşturan komutlarda) tüm komutlar için ortak önkoşuldur. G-03 gerçek official karar veren her command için ortak koşul. G-18 yalnız upload değil file access, extraction, research ve export girişlerinde de uygulanır. Teknik işleme başarısı bir guard'ı geçti diye resmi karar hakkı doğmaz.

## 5. Geçiş matrisi (P/S3)

Aşağıdaki tablo minimum 16 ana/alt geçişi tanımlar; event'ler gerçekleşmiş olgudur, istek değildir. Command isimleri 02 ve 03'teki önerilerle uyumludur; ek isimler burada taslak. G-01/02/17 ortak olduğundan tekrarlanmaz.

| Transition ID | From → To | Command / actor | Ek guard | Atomik etki ve event |
|---|---|---|---|---|
| TR-01 | NONE → DRAFT | CreateApplication / öğrenci | G-03, G-04 veya taslak pending plan | Başvuru kimliği, sahip, sürüm; ApplicationCreated. Eksik resmi planla yalnız taslak. |
| TR-02 | DRAFT → SUBMITTED | SubmitApplication / öğrenci | G-03,04,05,06,18 | Submit snapshot + submitted_at + history + audit intent; ApplicationSubmitted. |
| TR-03 | SUBMITTED → VALIDATING | StartValidation / coordinator | G-03,04,06,18 | AuditRun/job intent per uygun current revision; ValidationStarted. |
| TR-04 | VALIDATING → REVIEW_PENDING | FinalizeValidation / coordinator | G-07,20 (worker result için) | Audit summary + unresolved list ve review task; ValidationReadyForReview. |
| TR-05 | REVIEW_PENDING → REVISION_REQUIRED | RequestRevision / karar yetkilisi | G-08,09 (güncel snapshot),10 | RevisionRequest + issue/slot hedefleri + history; RevisionRequested. |
| TR-06 | REVISION_REQUIRED → SUBMITTED | ResubmitApplication / öğrenci | G-03,04,05,06,10,18 | Yeni submit snapshot; eski request yanıtlanmış olarak işaretlenir ama hatalar geçti sayılmaz; ApplicationResubmitted. |
| TR-07 | REVIEW_PENDING → APPROVED | ApplyReviewDecision / karar yetkilisi | G-03,04,07,08,09 | Review kararının referansı + onaylı scope/tarih snapshot; ApplicationDecisionApplied. |
| TR-08 | REVIEW_PENDING → REJECTED | ApplyReviewDecision / karar yetkilisi | G-03,08,09 | Gerekçeli ret; ApplicationDecisionApplied. Ret için resmi koşullar/inclusion T. |
| TR-09 | APPROVED → ADMIN_PENDING | BeginAdministrativeProcessing / yetkili süreç aktörü | G-03,11 (plan çözülebilir) | İdari görev planı; AdministrativeProcessingStarted. |
| TR-10 | ADMIN_PENDING → ACTIVE | StartInternship / yetkili aktör | G-03,11 (tamam),12 | Onaylı ve fiili başlangıç bilgisi; InternshipStarted. |
| TR-11 | ACTIVE → CHANGE_REQUESTED | RequestInternshipChange / öğrenci veya yetkili | G-03,13 (öneri, izinli istek) | ChangeRequest ayrı snapshot; mevcut planı overwrite etme; InternshipChangeRequested. |
| TR-12 | CHANGE_REQUESTED → ACTIVE | DecideInternshipChange / yetkili | G-03,08/13 (karar yetkisi policy), gerekli review | Accepted ise onaylı yeni plan/snapshot; declined ise eski plan korunur; InternshipChangeDecided. |
| TR-13 | ACTIVE → POST_INTERNSHIP_REVIEW | EnterPostInternshipReview / yetkili | G-03,14 | Post-stage task/plan snapshot; PostInternshipReviewOpened. |
| TR-14 | POST_INTERNSHIP_REVIEW → aynı | Submit/RequestRevision/ReReviewPostDocuments / ilgili aktör | G-03,06,07,08,10,14,18 (işlem türüne göre) | Post-stage alt durum geçişi, revision listesi, event; tüm başvuru durumu SUBMITTED'a dönmez. |
| TR-15 | POST_INTERNSHIP_REVIEW → COMPLETED | CompleteInternship / final karar yetkilisi | G-03,08,09,15 | Final karar ve kapanış snapshot, history; InternshipCompleted. |
| TR-16 | COMPLETED → ARCHIVED | ArchiveApplication / arşiv yetkilisi | G-03,16 | Arşiv durumu; ApplicationArchived. Fiziksel silme değildir. |

Önemli ayrım: TR-04 teknik hata varsa da REVIEW_PENDING'e issue ile yönlendirebilir. Bu, TR-07'nin approval eligibility guard'ını geçirmez. Teknik error, resmi rejection değildir; FAIL olan tek madde de kendiliğinden başvuru ret anlamına gelmez. RESUBMIT yeni revision'ları tekrar denetler; eski sonuç invariant gereği korunur.

Başvuru snapshot'ı: application_id/version, process_policy_version_id, document_requirement_plan_version_id, internship_type, approved/proposed date range, gerekli alanların korumalı snapshot ref'i, required slot's chosen revision refs, submission timestamp. Her submit/resubmit ayrı immutable snapshot; upload timestamp ile aynı kavram değildir.

### Henüz etkinleştirilmeyen geçiş talepleri (PENDING)

| Talep | Sorulacak politika | Şimdilik davranış |
|---|---|---|
| Öğrenci iptal/geri çek | Hangi aşama, onay, idari etki? | Talebi kaydetme seçeneği; state değiştirme yok |
| REJECTED itiraz/yeniden açma | Süre, karar verici, gerekçe, yeniden submit? | Appeal request/inquiry, mevcut ret geçmişi korunur |
| APPROVED sonrası evrak/değişiklik | Hangi şartta onay iptal/revalidation? | Onaylı snapshot read-only; yetkili change/review talebi |
| ACTIVE erken sonlandırma / uzatma | Takvim, firma, idari/komisyon iş akışı? | ChangeRequest, yeni tarih onaysız geçerli değil |
| POST_INTERNSHIP_REVIEW olumsuz nihai karar | Ret/eksik gün/telafi/itiraz durumu? | Alt review'da NOT_APPROVED_REVIEW + issue ve next action pending; root COMPLETED olmaz |
| ARCHIVED yeniden açma/silme | Yetki, audit, retention? | Arşiv read-only; fiziksel imha ayrı politika |

Bu adlar ek domain state'lerin resmi karşılığı değildir. Gerekli olursa 02-DOMAIN-MODEL.md ve SRS değişiklik kaydı ile yeni enum/transition eklenir.

## 6. Belge gereklilik planı ve tür çözümleme

Kritik ayrım:
- DocumentType = EK-1, EK-1A veya resmi kaynağı temin edilecek başka evrak türü.
- TemplateVersion = aynı formun revizyonu.
- DocumentRequirement = hangi internship_type/aşamada hangi doc_type zorunlu/opsiyonel, multiplicity, submission/final gate, deadline policy.
- DocumentRevision = dosyayı yükleme örneği.
- RulePackVersion = o tür ve şablon için denetim kuralları.

| Aşama | Plan slotu (örnek) | Durum |
|---|---|---|
| Yaz stajı başvuru | EK-1 | C/S1/S2; M0–22,25,26 |
| Dönem içi staj başvuru | EK-1A | C/S2 kapsam, taslak ve kurallar T |
| Başvuru öncesi/sonrası ek belgeler | approved catalog'dan resolve | C/S2 kapsam, gerçek type ve zorunluluk T |
| İdari | planlı görev/evrak tanımı | T/Q-01/02 |
| Aktif staj değişiklik | planlı revisyon/evrak | T/Q-02 |
| Staj sonrası | teslim planından çıkan belge slotları | C/S2 kapsam, isim/şablon/denetim T |

"Staj defteri, firma değerlendirme formu, sigorta belgesi" olası belge örnekleridir; resmi zorunluluk listesi olarak seed edilmez. Bilinmeyen bir plan boş liste olarak değerlendirilemez.

Önerilen slot veri sözleşmesi (05 veritabanı ve 09 API ile kesinleşir):
```json
{
  "requirement_plan_version_id": "<approved-or-demo-plan-id>",
  "phase": "PRE_INTERNSHIP",
  "slot": {
    "slot_id": "<stable-slot-id>",
    "document_type": "EK-1",
    "mandatory": true,
    "multiplicity": {"min": 1, "max": 1},
    "gate": "PROPOSED_SUBMISSION_GATE",
    "deadline_rule_ref": "BR-EK1-021",
    "current_revision_id": "<revision-id-or-null>"
  },
  "source": "S1,S2 + S3 design",
  "policy_state": "PROPOSED"
}
```
Örnekte multiplicity/gate yalnız modelleme önerisidir; M21 kaynak koşulu belge denetimidir, resmi başvuru engeli olarak otomatik uygulanacağı varsayılmaz. Zorunlu planın durumu UNRESOLVED ise APPROVED/COMPLETED verilemez.

Slot durumları türetilmiş read model (yeni authoritative FSM olmak zorunda değil): MISSING, FILE_UNAVAILABLE, AUDIT_PENDING, REVIEW_REQUIRED, REVIEWED, REVISION_REQUESTED, NOT_APPLICABLE. Slotun REVIEWED olması olumlu resmi karar anlamına gelmez; human decision ve required eligibility ayrı.

## 7. Workflow başına ayrıntılı senaryolar

### WF-01 — Başvuru hazırlığı ve gönderim
**Aktör:** Öğrenci. **Kaynak:** FR-001,003–005,006; S2 kapsam. **Giriş:** authenticated owner, draft, approved/demo scope.
1. Öğrenci başvuru türü, firma ve tarih adaylarını doldurur; profil/kurum snapshot referansları oluşturulur.
2. RequirementResolver policy ve türden gerekli evrak planı üretir. Bilinmeyen tür/eksik plan, eksik resmi bilgi mesajı; kullanıcıya varmış gibi boş belge listesi gösterme.
3. Öğrenci formu yükler. Dosya güvenlik ve format validasyonu yapılır; rejected/quarantined file active slot sayılmaz.
4. Opsiyonel pre-check (P): öğrenci submit etmeden AI denetimi isteyebilir; gerçek veri izin kapısı ve rate limit geçerli. Pre-check sonucu resmi komisyondan onay değildir.
5. Submit allowed ise TR-02; submit snapshot ve atanan revision set sabitlenir. Gecikme veya eksiklik resmi gate ise policy kaynağıyla gerekçelenir.
6. Uygun denetim intent'leri oluşturulur; mevcut aynı snapshot+pack+config run reuse yalnız policy izin veriyorsa. Yeni resmi değerlendirme gerekir ise yeni RunId.
**Çıkış:** SUBMITTED/VALIDATING veya başarısız guard ile DRAFT korunur.

### WF-02 — Belge yükleme, sınıflandırma ve AI denetimi
**Aktörler:** Student/authorized uploader; system worker.
```mermaid
sequenceDiagram
  participant S as Student
  participant A as Backend API
  participant V as File vault
  participant DB as PostgreSQL
  participant W as Worker
  participant L as Local VLM
  S->>A: Upload document
  A->>A: Auth, scope, data policy, limits
  A->>V: Write private temp / validate / finalize file
  A->>DB: Commit document revision + upload time
  A-->>S: Revision id / file status
  S->>A: Submit or request allowed pre-check
  A->>DB: Commit audit intent / run / job
  A-->>S: Accepted / current status
  W->>DB: Claim durable job & lease
  W->>V: Read authorized immutable revision
  W->>W: Parse, raster, OCR, type/pack resolve
  W->>L: Scoped local visual processing
  L-->>W: Untrusted structured output
  W->>W: Validate schema, run K/V/H rules
  W->>DB: Conditional finalize results & dispositions
  S->>A: Query status and allowed results
  A-->>S: Reason and evidence refs, no auto approval
```

Upload acceptance ile audit sonucu farklı. Content fingerprint, server-side actual uploaded_at, original file ve evidence ref. Revision finalized old file overwrite yok. Worker job lease/fencing ve immutable snapshot ile çalışır (03 §7). M0 type gate sonucu audit'teki BR-EK1-000 ile aynı mantıksal sonuç olmalı; tekrar sayılmaz.

Audit procedure: EK-1 için 18 K / 4 V / 3 H; kaynak S1 ve SRS §4. Madde gerekçeleri ve evidence links. Rule pack bilinmiyorsa UNKNOWN / review; M0 tutarlı EK-1A ise EK-1 scope dışı, çelişki FAIL, downstream Q-06. Job tamamlanmazsa unresolved issue. TR-04, komisyon inceleme kuyruğuna eksikliklerle birlikte çıkabilir; model tüm PASS olsa da auto approve etmez.

### WF-03 — Revizyon ve yeniden gönderim
**Aktörler:** Atanmış komisyon ve öğrenci.
1. Komisyon current application version + revision set + AuditRun'ı inceler.
2. Gerekli slot, rule_id (varsa), issue, güvenli gerekçe, talep eden permission ve revision deadline varsa resmi policy ref ile RevisionRequest açar (TR-05).
3. Öğrenci yalnız izin verilen scope'ta yeni dosya/alan düzeltir. Önceki PDF/karar overwrite olmaz.
4. Her yükleme yeni DocumentRevision; upload tarihi korunarak yeni tarih değerlendirilir. Formun madde 21'i yeni revision upload tarihine göre değerlendirildiğinde hangi resmi düzeltme istisnasının uygulanacağı Q-02/Q-06; önceki tarihi yeni belgeye gizlice taşıma yok.
5. Resubmit TR-06, yeni submission snapshot ve denetim job. Request responded; issue'ların çözülmesi ancak denetim/komisyonla doğrulanır.
6. Eski sekme üzerinden review onayı gelirse STALE_REVIEW: yeni belge seti ve karar gerekir.
**Çıkış:** SUBMITTED/VALIDATING → REVIEW_PENDING döngüsü. Retry sayısı ve süre limiti resmi policy T; sonsuz otomatik submit yok.

### WF-04 — Komisyon incelemesi ve onay/ret
Yetkili reviewer yalnız assigned application scope. Review packet: application_id/version, submit_snapshot_id, policy/plan versions, required slot/current revision refs, relevant audit run refs, result/evidence summary, unresolved issues. AI sonucu ve komisyondaki gerçek review kararı ayrı kayıtlardır.

Decision seçenekleri P: APPROVE, REJECT, REQUEST_REVISION. Yetkili kurul/ortak karar mekanizması T; demo mekanizması gerçek komisyon politikası değildir. Her karar actor/ref, decision_id/idempotency, reason, karar zamanı ve reviewed revision snapshot taşır.

| AI / belge durumu | Komisyon ekranı | Sistem davranışı |
|---|---|---|
| Tüm uygulanabilir maddeler PASS | Uygun sinyal, kanıt ve koşullar | İnsan kararı ve plan guard beklenir |
| Bir veya çok FAIL | Madde gerekçeleri, evidence | Otomatik ret yok; revizyon veya resmi karar |
| PARTIAL/NEEDS_REVIEW | Eksik karar ve neden | İnsan incelemesi, re-audit; resmi yetki/policy olmadan bypass yok |
| FAILED/ERROR | Teknik hata | Teknik retry veya eskalasyon; belge uygunsuzluğu ile karıştırma |
| Belge türü/pack unknown | Kaynak eksikliği | Kural/policy tamamlanana kadar onay engeli |
| Güncel olmayan review | Yeni revision uyarısı | ApplyReviewDecision reddi, refresh |

Komisyon insani override/istisna yetkisi onaylanırsa her biri ayrı reason, source ve affected rule_refs ile kaydedilir. AI sonucu üzerinde edit yasak. Research etiketleri farklı akış; ürün kararı doğrudan ground truth veya bağımsız üyelerin oyları sayılmaz.

### WF-05 — İdari işlem ve başlangıç
**Aktör:** Yetkili idari görevli (Q-02).
- APPROVED → ADMIN_PENDING. RequirementResolver'ın idari planı ve görev kayıtları hazırlanır.
- İdari görev durumları P: PENDING, RECORDED, VERIFIED, BLOCKED, NOT_APPLICABLE. Gerekenler ve doğrulama otoritesi resmi politika T.
- Örnek olarak sigorta işlemi durum takibi yapılabilir; harici kurum servisi çağrılmadan “sigorta yapıldı” iddiası yok. VERIFIED yalnız yetkili kayıt/referansla.
- G-11/G-12 sağlanınca TR-10; onaylanan plan ile gerçekleşen başlangıç bilgileri ayrıdır.
- Görevin geç kalması veya başlangıç tarihinin geçmesi otomatik ACTIVE veya REJECTED üretmez; issue ve resmi karara yöneltir.

### WF-06 — Aktif staj ve değişiklik
**Aktör:** Öğrenci ve yetkili karar sahibi.
ChangeRequest: request_id, application_id/version, change_type (tarih/kurum/başka onaylı tür), original approved snapshot, proposed snapshot, reason, requested_by/time, policy ref, decision/review refs.
- ACTIVE → CHANGE_REQUESTED. Onaylanmış tarih/kurum overwrite edilmez.
- Gerekli yeni belge/kural denetimi policy ile resolve edilir. Tarih değişikliğinde uygun akademik takvim, 20 iş günü ve ilgili form kuralları yalnız geçerli belge türünde yeniden çalışır; diğer stajlar için sayı varsayılmaz.
- Accepted: yetkili review, onaylı yeni snapshot, gerekirse idari güncelleme; ACTIVE'e dönüş. Declined: eski onaylı plan ile dönüş. Karar yetkisi ve active process davranışı resmi politika T.
- Erken bitirme/uzatma, fiili katılım değişiklikleri için resmi guard doğrulanana kadar öneri kaydı dışında otomatik etki yok.

### WF-07 — Staj sonrası teslim, nihai değerlendirme ve arşiv
**Aktörler:** Öğrenci, komisyon, arşiv yetkilisi.
POST_INTERNSHIP_REVIEW altında önerilen alt durumlar:
```mermaid
stateDiagram-v2
    [*] --> AWAITING_DOCUMENTS
    AWAITING_DOCUMENTS --> POST_SUBMITTED
    POST_SUBMITTED --> POST_VALIDATING
    POST_VALIDATING --> POST_REVIEW_PENDING
    POST_REVIEW_PENDING --> POST_REVISION_REQUIRED
    POST_REVISION_REQUIRED --> POST_SUBMITTED
    POST_REVIEW_PENDING --> FINAL_APPROVED_REVIEW
    POST_REVIEW_PENDING --> NOT_APPROVED_REVIEW
```
FINAL_APPROVED_REVIEW, root seviyesinde TR-15 için adaydır; aynı transaction/guard ile nihai karar uygulandığında COMPLETED. NOT_APPROVED_REVIEW, resmi olumsuz sonuç/itiraz/telafi geçişi belirlenene kadar root POST_INTERNSHIP_REVIEW altında açık issue. Gizli final ret veya otomatik tekrar başlatma yok. Sonrası teslim listesi Q-01; staj defteri, firma değerlendirme formu gibi olası evraklar örnek olup resmi şablon/kurallar gelmeden "required verified" kabul edilmez.

G-15 final guard: current approved internship scope, final plan çözülmüş, gereken belge incelemeleri ve idari durumlar, final decision ve güncel revision set. Arşiv kapısı G-16; archiving fiziksel delete değildir, retention/erasure Q-08'e bağlı. Final history ve review reference erişim politikasına göre korunur; kullanıcı geçmişi sessizce değiştirilemez.

### WF-08 — Akademik benchmark (operasyonel yaşam döngüsünden ayrı)
**Aktör:** Yetkili research evaluator. Permission ve veri politikası G-18.
```mermaid
flowchart LR
    D["DatasetManifestVersion"]
    L["ReferenceLabelSetVersion"]
    A["AuditRun: same revision/rule context"]
    M["Label matcher: eligibility + provenance"]
    E["EvaluationRun: metrics + coverage"]
    D --> A --> M
    L --> M --> E
```
1. Sentetik/izinli gerçek veri manifest version, split ve origin group. Benchmark için gerçek öğrenci başvurusu oluşturma.
2. Ortak label set import; aynı revision ve rule_version, inclusion flag/provenance. Etiket geldiyse ama tam uzlaşı flag yoksa UNKNOWN; bağımsız üye inter-rater metriği hesaplanmaz.
3. Local audit run ve label matcher; eksik/dışlanan/abstention ayrı coverage. FAIL pozitif sınıf. Gerçek ve sentetik ayrı sonuç.
4. Benchmark raporu yalnız araştırma scope; operasyonel başvuru kararına yazmaz. Real corpus izin yoksa blocked; sentetik rapor gerçek başarı değildir.

## 8. State machine'ler arası koordinasyon

ApplicationStatus, PostInternshipStage (yalnız root POST_INTERNSHIP_REVIEW), AdministrativeTaskState, ChangeRequestState, DocumentFileStatus, AuditRunStatus, RuleResultDisposition ve JobState ayrı tutulur. İlk ikisi ve alt task state'leri P; tek fiziksel tablo/enum zorunluluğu yok.

| Olay | Application'a etkisi | Yapılmaması gereken |
|---|---|---|
| DocumentRevisionCreated | Slot current revision değişir; review stale olabilir (izinli edit aşaması) | APPROVED/COMPLETED snapshot'ı overwrite |
| AuditRequested | Uygun snapshot için audit/job oluştur | HTTP accepted ile COMPLETED |
| AuditCompleted | Review için result projection; coordinator guard ile TR-04 | AI PASS → APPROVED |
| AuditPartiallyCompleted / AuditFailed | Unresolved review issue | Teknik hata → REJECTED |
| RevisionRequested | TR-05 veya POST alt akışı | Yeni revision yüklemesini eski dosya adıyla overwrite |
| CommissionReviewRecorded | Review kaydı; eligible ise ayrı yetkili ApplyReviewDecision | Stale review ile root status yazma |
| AdministrativeStatusRecorded | İdari görev projection | Dış kurum entegrasyonu olmadan yapılan işlem iddiası |
| ReferenceLabelSetCreated / EvaluationCompleted | Yalnız research/read model | Öğrenci state veya komisyon kararını değiştirme |

Bir denetim başvurunun gereken slotlarının hepsini temsil etmeyebilir. Coordinator, submission snapshot'taki relevant current revisions için her birinin outcome'ına veya açık unresolved issue'ya sahip olduğunu doğrulamadan "denetim hazır" oluşturmaz. Eksik/uygulanamaz slotlar gerekçeli listelenir; status VALIDATING sonsuza kadar kaldığında watchdog issue oluşturur. Job deadline/süreler teknik profil ile onaylanır; otomatik resmi ret yok.

### Reject-by-default geçiş motoru (pseudocode)

```python
def handle_command(command, actor):
    authorize(actor, command.action, command.resource)
    validate_data_policy(command, actor)
    with transaction():
        prior = find_idempotent_result(command.scope, command.key)
        if prior:
            require_same_payload(prior, command)
            return prior.result
        app = load_current_aggregate(command.application_id)
        require_expected_version(app.version, command.expected_version)
        policy = resolve_pinned_policy(app, command.context)
        transition = resolve_allowed_transition(policy, app.status, command.kind)
        guards = evaluate_guards(transition, app, command, actor)
        if not all_allowed(guards):
            return deny_with_safe_reason(guards)
        new_state, domain_events = apply_validated_transition(app, command)
        persist_with_compare_and_set(app, new_state, domain_events)
        save_idempotent_result(command, new_state)
    dispatch_post_commit(domain_events)
    return new_state
```

Pseudocode yetki tekrar kontrolü, row race ve file/DB recovery gerçek implementasyonda tasarlanır. resolve/guard hiçbir AI tool çağırmaz. Draft ve araştırma gibi root application kullanmayan komutlara ayrı handler; create başlangıç/none vakası özel. Uzun inference veya PDF processing transaction içinde tutulmaz. post_commit event reliability gerekiyorsa aynı transaction'daki durable job/outbox kaydı kullanılır (03 ADR-004), salt process-memory event ile zorunlu işi kaybetme.

## 9. Evidence, deadlines, snapshot ve concurrency

- S1 M21: onay tarihi geçerli ve yüklemeden sonra değil; belge yükleme, staj başlangıcından en az 20 **takvim günü** önce. Application submitted_at, worker started_at ve revision uploaded_at farklı. Deterministik değerlendirme için recorded uploaded_at + start date + evaluation context. UI timezone Europe/Istanbul öneri; timestamp UTC + yerel takvim tarihi dönüşümü. S1 day semantics ve revizyon istisnaları Q-06/Q-02; timestamp'ı kullanıcının düzenlemesine izin verme.
- S1 M26: yalnız EK-1 için 20 iş günü, tatiller ve cumartesi tercihleri, akademik takvim sınırları. Tüm staj türlerine yayılmaz. Missing 2027 bitiş takvimi PENDING; “müsait” diye onaylanmaz.
- Revizyon talebi/başvuru/final evrak teslim süreleri S1 dışında bilinmiyor. Deadline policy ref, actor, due_at ve timezone kaydedilebilir; kaynak yoksa otomatik gecikme yaptırımı/yasal sonuç yok.
- Her submit/resubmit belge slotlarının seçilmiş revision setini dondurur. Kural/model/calendar migration sonrası explicit re-audit; eski AuditRun ve review immutable. Policy change var olan onayı otomatik düşürmez veya yükseltmez; kurum migration/reevaluation kararı gerekir.
- Uygun olmayan dosyada upload zamanı kaydı audit trail olabilir ama AVAILABLE revision olarak işleme alınmaz. Yeni upload gerçek yeni tarih taşır.
- Review ve approval snapshot mismatch => 409/STALE_REVIEW. Job result eski revision'a geçerli history olarak saklanabilir; güncel başvuru projection'ını değiştirmez. Retry aynı RunId/attempt lease; explicit re-audit farklı RunId.
- Race: öğrenci revision gönderirken komisyon approve; optimistic version + current revision check aynı transaction. Biri başarı, diğeri 409; hiçbir stale approval yok.
- Duplicate submit/decision/notification: scoped idempotency key + fingerprint; aynı key farklı payload conflict. Notification failure business transaction'ı geri almaz; durable retry/issue; notification teslimi resmi tebliğ yerine geçmez.

## 10. Hata ve istisna davranışları

| Code (öneri) | Kullanıcı mesajı ilkesi | Recovery / aktör |
|---|---|---|
| AUTH_REQUIRED / FORBIDDEN | Yetkisiz bilgi sızdırmadan erişim reddi | Yeniden login / doğru scope; admin |
| DATA_POLICY_BLOCKED | Veri işleme izni/politikası hazır değil | Kurum/kullanıcı Q-08; synthetic |
| POLICY_NOT_READY / UNRESOLVED_PLAN | Resmi plan henüz tanımlanmadı | Hoca/approved policy |
| INVALID_TRANSITION | Mevcut aşamada bu işlem yapılamıyor | Güncel state/policy; yetki |
| STALE_VERSION / STALE_REVIEW | Belge/başvuru güncellendi | Refresh ve yeni review |
| DOCUMENT_UNAVAILABLE | Dosya uygun değil veya işlenemedi | Yeni güvenli yükleme, technical issue |
| CLASSIFICATION_CONFLICT | Belge türü/başlık bilgisi çelişkili | M0 gerekçesi, komisyon |
| RULE_PACK_MISSING / CALENDAR_UNKNOWN | Resmi referans eksik | Yetkili kaynak import; unknown |
| AUDIT_PENDING / AUDIT_TECHNICAL_ERROR | Denetim bekliyor / teknik sorun | Bounded retry, human issue |
| APPROVAL_BLOCKED | Onay şartları karşılanmamış veya bilgi eksik | Yetkili review, gerekçeli düzeltme |
| ADMIN_REQUIREMENTS_PENDING | İdari görev şartları doğrulanmamış | Yetkili idari kayıt/policy |
| CHANGE_REVIEW_REQUIRED | Yeni staj planı için değerlendirme gerekli | Ayrı change review |
| COMPLETION_BLOCKED | Final şartların tamamı doğrulanmamış | Post-stage list ve review |
| IDEMPOTENCY_CONFLICT | Önceki istek ile yeni içerik uyuşmuyor | Yeni bilinçli command key |

Hata detayında ham PDF, imza/kaşe görüntüsü, TC, iletişim bilgileri veya başkasına ait kayıt açıklanmaz. Evidence görünümü nesne yetkisine tabidir. Teknik hata, kullanıcı alanı gerçekten yanlış veya boş olmadığı sürece o kuralın resmi FAIL kararı olarak etiketlenmez.

## 11. Notification ve task read model (P)

| Event | Recipient scope | Önerilen görev/bildirim |
|---|---|---|
| ApplicationSubmitted/Resubmitted | Gönderen öğrenci | Başvuru alındı; kabul değildir |
| ValidationReadyForReview | Atanmış komisyon | Review task + güncel revision set |
| RevisionRequested | Başvuru sahibi | Hedef belge/alan ve güvenli gerekçe |
| ApplicationDecisionApplied | Başvuru sahibi + yetkili süreç aktörü | Onay/ret sonucu, varsa takip görevi |
| AdministrativeProcessingStarted | İdari görevli | Yetkili görev listesi |
| InternshipChangeRequested | Atanmış yetkili | Değişiklik incelemesi |
| PostInternshipReviewOpened | Başvuru sahibi | Resmi plan varsa teslim listesi |
| InternshipCompleted | Öğrenci ve yetkili | Final değerlendirme status |
| AuditFailed/lease recovery exhaustion | Teknik operatör + yetkili reviewer | Teknik issue, raw PII yok |

Task completion kaydı, official status geçişinin yerine geçmez. Notification dedup key = event_id + recipient scope + channel/notification kind. Başlangıçta in-app; e-posta/SMS/harici iletişim entegrasyonu T ve gizlilik kararı gerekir.

## 12. Uçtan uca test sözleşmesi

Bu senaryolar uygulama testlerine dönüştürülecek **taslak**, henüz çalıştırılmamıştır.

| Test ID | Given / When | Then / beklenen | SRS/Domain |
|---|---|---|---|
| WF-T01 | Pinned DEMO plan ve synthetic öğrenci; submit eligible | TR-02 snapshot + audit intent; no approval | FR-001,005; INV-16 |
| WF-T02 | Plan veya required slot bilgisi yok; submit/approve | UNRESOLVED_PLAN; resmi onay bloke | FR-009,010; INV-22 |
| WF-T03 | Öğrenci başka başvuruya upload/submit | 403 veya güvenli scoped not-found; mutation yok | FR-002; INV-02 |
| WF-T04 | Yeni job, tüm 25 EK-1 kuralları PASS | REVIEW_PENDING; otomatik APPROVED yok | FR-008,014; INV-16 |
| WF-T05 | Worker timeout / VLM malformed | PARTIAL/FAILED, issue+retry/manual; ret değil | FR-012; INV-10 |
| WF-T06 | Telefon eksik, revizyon talebi + yeni upload | Revision2, RunB; eski RunA/FAIL korunur | FR-013; INV-03 |
| WF-T07 | Eski revision'la açık review, yeni submit | STALE_REVIEW; güncel inceleme gerekir | FR-013,019; INV-15 |
| WF-T08 | Aynı submit veya command replay | Bir mantıksal transition/event; duplicate effect yok | NFR-008; INV-09 |
| WF-T09 | Geçerli EK-1A veya unknown type | EK-1 benchmark dışı; EK-1A kaynak yoksa blocked | FR-007,009,027; INV-07 |
| WF-T10 | M0 EK-1 + Dönem İçi çelişki | M0 FAIL; kalan maddeler Q-06 policy | BR-EK1-000 |
| WF-T11 | M21 20 gün önce ve 19 gün önce upload fixture | Doğru/yanlış ayrı; submit zamanı kullanılmaz | BR-EK1-021; INV-04 |
| WF-T12 | M26 2027 güz sınırı eksik | NEEDS_REVIEW/unknown, PASS yok | BR-EK1-026; INV-13 |
| WF-T13 | Başvuru APPROVED ama idari görevi incomplete | ADMIN_PENDING; ACTIVE yok | FR-016; G-11 |
| WF-T14 | Başlangıç tarihi geldi ama yetkili start yok | Status değişmez | FR-017; G-12 |
| WF-T15 | ACTIVE değişiklik talebi, rejected change | Eski onaylı scope korunur | FR-017; G-13 |
| WF-T16 | ACTIVE değişiklik önerisi approved ancak yeni belge review eksik | BLOCKED; onaysız plan uygulanmaz | FR-017; INV-15 |
| WF-T17 | POST aşamasında eksik final belge, revision | POST_REVISION_REQUIRED; root POST_INTERNSHIP_REVIEW | FR-018,019 |
| WF-T18 | Final review yetkili ve tüm approved requirements karşılanmış | TR-15 COMPLETED, snapshot | FR-019; G-15 |
| WF-T19 | Staj tarihleri geçti ama final review yok | COMPLETED olmaz | FR-019; G-15 |
| WF-T20 | Admin root state'i doğrudan APPROVED yapmaya çalışır | Permission/transition guard reject | FR-002,014; INV-16 |
| WF-T21 | Research evaluation, ortak label inclusion unknown | Coverage/unknown; product state aynı; inter-rater metric yok | FR-022,023; INV-14/18 |
| WF-T22 | Gerçek PDF, data policy seçilmemiş | Blocked; no inference/no external transfer | NFR-001,004; INV-20 |
| WF-T23 | Arşivleme ve sonradan edit isteği | Read-only, retention ayrı; edit reject | FR-019; G-16 |
| WF-T24 | Rule pack v2 publish, v1 snapshot incelemesi | Eski karar korunur; explicit re-audit | FR-021; INV-06 |

Test fixture'larında henüz gelmemiş resmi formlar DEMO-ONLY synthetic slot/rule olarak etiketlenir. Bu testlerden geçmek tüm resmi EK-1A/ek belgelerin doğrulandığı anlamına gelmez; SRS TS-04 ayrı kabul kapısıdır.

## 13. Traceability ve sonraki veri tasarımına giriş

| Workflow alanı | FR / NFR | BC / saklanacak domain kayıtları |
|---|---|---|
| WF-01 başvuru | FR-001–006 | BC-01/02/03/04: application, snapshot, policy, required plan |
| WF-02 upload/audit | FR-006–012,015,021,024,027 | BC-04/05: document revision, uploaded_at, audit run, rule results, job/evidence |
| WF-03 revizyon | FR-013,026 | BC-03/04/05/06: revision request, target slot, new submission/review |
| WF-04 komisyon | FR-014,019,026 | BC-06/03: CommissionReview, decision/ref snapshot, history |
| WF-05 idari | FR-016,020 | BC-03/08: approved admin task plan, task statuses, notifications |
| WF-06 aktif/değişiklik | FR-017,015 | BC-03/06: ChangeRequest, old/new snapshots, decision |
| WF-07 son aşama | FR-018,019,010 | BC-03/04/05/06: post-stage, required deliveries, final review, archive |
| WF-08 benchmark | FR-022,023,025 | BC-07/05: manifest, label set, audit run, evaluation and coverage |
| Ortak security/ops | FR-002,020,024; NFR-001,003–009,012–014 | BC-01/08 + tüm modül scope, idempotency, audit |

05-DATABASE-DESIGN.md girdileri: proposal root ApplicationStatus ve post-stage substate, ProcessPolicyVersion, DocumentRequirementPlanVersion, submission snapshot & slot bindings, DocumentRevision, AuditRun/job lease, CommissionReview and decision snapshot, RevisionRequest (target issue), AdministrativeTask, ChangeRequest, final review/archival refs, state history/notification/audit event, research dataset+reference labels+evaluation. Tüm kavramlar tablo olmak zorunda değil; read projection, relational model ve constraints ayrı değerlendirilecek.

## 14. Karar ve açık soru kaydı

| ID | Soru / karar | Bloklanan resmi davranış |
|---|---|---|
| WF-Q01 / SRS Q-01 | Her staj türü ve aşamasının resmi belge listesi, şablonları, sayıları, denetimleri? | TR-02/07/09/13/15 ve TS-04 |
| WF-Q02 / Q-02 | Gerçek başvuru durumları, rol/atama, komisyon karar yetkisi, ortak karar/quorum, ret ve istisna? | TR-05/07/08/15 |
| WF-Q03 / Q-02,09 | İdari/sigorta görevleri, sahibi, gerçek entegrasyon ve start yetkisi? | TR-09/10 |
| WF-Q04 / Q-02 | Aktif staj değişiklik, erken bitirme, uzatma ve yeniden belge inceleme? | TR-11/12/13 |
| WF-Q05 / Q-01,02 | Staj sonrası ret, eksik gün/telafi/itiraz ve kapanış kararı? | Post-stage olumsuz final |
| WF-Q06 / Q-02,08 | İptal, itiraz, yeniden açma, arşivleme ve retention politikası? | Yeni state/transition; TR-16 |
| WF-Q07 / Q-06 | M21 revision upload tarihi istisnası, M0 conflict downstream, M26 takvim ayrıntıları? | Denetim/eligibility |
| WF-Q08 / Q-03,04 | Ortak etiket inclusion/exclusion ve gerçek belgelerin kullanım izni? | WF-08 gerçek benchmark |
| WF-Q09 / Q-08,09 | Veri izinleri, resmi teslim süreleri ve bildirim usulü? | Operasyonel belge işleme, deadlines, harici notification |

Gereksinim onayı gelince state/transition/policy değişiklik ref'i, etkilenen source ve ID, migration, mevcut open applications davranışı ve regression test belirlenir. Yeni policy eski başvurularda sessizce etkinleşmez. Bu dokümanı takip eden agent, Q satırlarını otomatik doldurmaz; explicit demo seed veya unavailable durumuyla ilerler.

## 15. Definition of Done

- [x] 13 ana application status; 16 transition; 20 guard ve 8 uçtan uca workflow tanımlandı.
- [x] 24 workflow test senaryosu, aktör/authorization ve hata sözleşmesi hazırlandı.
- [x] AI, insan ürün kararı, research label, upload/audit/job state ve revision snapshot ayrıldı.
- [x] Resmi bilgi eksikleri açık; EK-1A/diğer belgeler zorunlu kapsamda tutuldu.
- [ ] Hoca/kullanıcı resmi workflow ve aktör yetkilerini doğrular.
- [ ] 05 ERD ve transaction/constraints, workflow state migration ve 09 API command contract tamamlanır.
- [ ] Testler gerçek implementasyon ve yerel inference ile yürütülür; ilgili veri izinleri/ek kurallar sağlanır.

Bir sonraki dosya 05-DATABASE-DESIGN.md, bu state machine ve immutable snapshot tasarımını relational schema, PK/FK ve unique constraints, index, transaction, job lease, audit/data retention ve migration kararlarına bağlayacaktır.
