# Akıllı Staj Süreç Yönetim Sistemi — Dataset and Evaluation

| Özellik | Değer |
|---|---|
| Belge | 08-DATASET-AND-EVALUATION |
| Sürüm / tarih | 0.1 / 29.12.2026 |
| Durum | Deney ve veri sözleşmesi taslağı; veri/ölçüm henüz üretilmedi |
| Bağımlılıklar | 00–07 (özellikle 01 SRS §4,8–11; 05 DB research; 06 AI Engine §15–18; 07 Rule Engine) |
| S1 | denetim_kurallari.html, KDYS.FR.0296, 17.10.2026 v1, BAÜN Bilgisayar Mühendisliği Staj Komisyonu |
| S2 | Kullanıcı kararları (ortak komisyon sonucu, yerel CPU/GPU, tüm staj süreci, örnekler yoksa sentetik) |
| S3 / T | Önerilen deney tasarımı / kaynak, izin, donanım, eşik vb. bekleyen kararlar |

## 1. Amaç ve araştırma soruları

Sistem staj sürecinin tamamını yönetir; mevcut akademik belge denetim çalışması EK-1 yaz stajıyla sınırlıdır. EK-1A ve diğer zorunlu belgelerin resmi kuralları alınmadan bu deney evrenine eklenemez. Her madde için kaynakta belirlenen yöntem ve karar ölçütü korunur. Araştırma başarı iddiası model adına veya tek bir doğruluk oranına değil, versiyonlu referans, kapsam ve ölçüme dayalıdır.

- RQ1: Yerel K/V/H pipeline, S1 ölçütlerine göre EK-1 maddelerinin geçerliliğine ne ölçüde karar verir?
- RQ2: VLM + PDF/OCR desteği, yalnız OCR/PDF ve yalnız VLM kıyasına göre alan okuma, karar ve belirsizlik bakımından nasıl değişir?
- RQ3: Yerel model ve runtime seçimi, kalite, kapsama, süre ve RAM/VRAM arasında nasıl bir trade-off üretir?
- RQ4: Dijital/scan/karma, el yazısı, bulanıklık, iki resmi revizyon, istisnalar ve PDF yapısal göstergelerinde hata türleri nelerdir?
- RQ5: Kaynak eksikliği, model/worker hatası ve kapsam dışı belgelerde sistem insan incelemesine güvenli biçimde yönlendirebiliyor mu?

Hipotezler test edilecek; örneğin hybrid extraction'ın çatışmayı azaltması beklenebilir ancak artan latency ve yanlış OCR corroboration riski vardır. Sonuçlar deneyden önce bilinmez. Amaç "AI komisyonun yerine karar verir" iddiası değildir.

## 2. Veri kaynakları ve karar seçenekleri

S1, 19 örnek belgeyi referans gösterir. Bu dosyalar ve etiketleri şu anda erişilebilir değildir. S2: örnekler gönderilmese de geliştirme yapılmalı, ortak komisyon kararı paylaşılacak. İlk uygulama sentetik veri üzerinde çalışabilir. Dönem ödevi kapsamı dışındaki ek belgeler için resmi kriterler ayrı beklenir.

| Seçenek | İçerik | Ölçülebilen | Sınırlama / kapı |
|---|---|---|---|
| A Sentetik | Fiktif form ve kontrollü hatalar | functional correctness, kontrollü benchmark, robustness | gerçek belge popülasyonu temsili değildir |
| B Anonimleştirilmiş | Kurumun izinli dönüştürülmüş dosyaları | izin verilen özelliklerde belge okuma | anonimizasyon checksum, imza, kaşe, PDF forensic yapısını bozabilir; orijinal ile eşdeğer varsayılmaz |
| C İzole gerçek | Yetkili ortamda gerçek PDF + ortak karar | gerçek örneklerde referansla karşılaştırma | erişim, yerel inference, saklama ve izin onayı zorunlu |
| D Hibrit | A ile geliştir, izinli B/C ile ayrı final test | sentetik ve gerçek sonuçlar ayrı rapor | önerilen; kullanıcı/kurum kararı Q-08 bekleniyor |

Öneri: A hemen; D mümkün olduğunda. A/B/C/D nihai veri politikası seçilmedi. Gerçek PDF, imza, kimlik ve referans kararı git, CLI agent prompt, cloud modeller, genel loglar, harici dataset siteleri veya örnek ekran görüntülerine konulmaz. Gerçek belgeler yalnız yetkili, izole yerel ortamda işlenir. Anonimleştirme dönüşümü varsa hangi kriterleri bozduğu manifestte; bozuk kriterin reference label'ı yeniden doğrulanır ya da dışlanır. Hukuki izin ve retention kuralları ilgili yetkili kurum tarafından belirlenir; bu belge hukuki onay değildir.

## 3. Deney veri setlerinin ayrımı

```mermaid
flowchart TD
  A[S1 kural kaynağı] --> G[Sentetik generator + bağımsız oracle]
  G --> D[DEV: test, prompt, tuning]
  G --> B[BENCHMARK: aday seçimi]
  G --> H[HOLDOUT: dondurulmuş final sentetik]
  G --> S[ROUTING + STRESS: ayrı değerlendirme]
  R[Yetkili gerçek PDF + ortak etiket] --> RH[REAL HOLDOUT: izinli, izole]
  D --> M[Model / rule configuration]
  B --> M
  M --> F[Freeze configuration]
  F --> H
  F --> RH
  F --> S
  H --> O[Ayrı raporlar]
  RH --> O
  S --> O
```

| Dataset key (öneri) | Origin | Split / amaç | Referans |
|---|---|---|---|
| ek1-synth-core | SYNTHETIC | DEV / BENCHMARK / HOLDOUT | SYNTHETIC_GROUND_TRUTH |
| ek1-synth-routing | SYNTHETIC | DEV ve frozen HOLDOUT (ayrı cohort) | route oracle, eligible M0 labels |
| ek1-synth-stress | SYNTHETIC | DEV ve frozen HOLDOUT (ayrı cohort) | operational disposition oracle |
| ek1-real-consensus | REAL_RESTRICTED | HOLDOUT (tuning yapılmamış) | CONSENSUS_ONLY |
| ek1-anon-optional | ANONYMIZED_RESTRICTED | izinli DEV veya bağımsız HOLDOUT | dönüşüm sonrası doğrulanmış labels |

S1'deki örnek hata açıklamaları zaten görüldü; gerçek 19 dosya gelirse bile bu kaynak bilgisi deney öncesi bilinen kural örneği olarak raporlanır. Dosya ve madde labels görülmeden model seçimi bitirilir. Bazı gerçek dosyalar geliştirme sırasında kullanılırsa ilgili origin_group final holdout dışına alınır; bağımsız n düşer. Daha çok veri icat edilmez.

### 3.1 Sentetik örneklem hedefi (öneri; kesin zorunluluk değil)

Başlangıçta tek bilgisayara uygun tamamlanabilir plan:
- CORE: 36 bağımsız base scenario, her biri 5 doküman: 1 referans-uygun + 4 kontrollü varyant. Toplam 180 dosya hedefi. Gerçek veriden türetilmiş değil, S1 kuralından üretilmiş Varyant ID. Her grupta farklı synthetic identity/organization/template scenario; her varyant kendi hash ve label satırları.
- Split: 18 grup DEV = 90 PDF; 9 grup BENCHMARK = 45 PDF; 9 grup HOLDOUT = 45 PDF. 50/25/25 seçim/tuning ayrımı. Sayı hedefi, sınıf destekleri yetersizse frozen release öncesi group-wise revize edilir.
- CORE Varyantları: tek hata, çoklu hata, format/istisna/sınır, render modality (bilinen oracle korunarak). M0 PASS core'da beklenir; M0 FAIL ve kapsam dışı ayrıca routing cohort.
- ROUTING: hedef 24 senaryo (12 DEV, 12 HOLDOUT, group-separated), EK-1, tutarlı EK-1A, açık corner/title çelişkisi, unknown/unreadable, compatible pack unavailable. Tutarlı EK-1A için M0 NOT_APPLICABLE, alt 24 madde yaratılmaz.
- STRESS: hedef 24 senaryo (12 DEV, 12 HOLDOUT), bozuk/şifreli/çok büyük PDF, rotational/blur, saklı text çatışması, beklenmeyen schema, local timeout/OOM, eksik takvim ve sahte talimat. Fiziksel fault injection ayrı task; hepsi PDF olmak zorunda değil.
- Minimum erken geliştirme: en az her aktif kuralın bir pozitif, bir negatif ve sınır/belirsizlik test vakası (07 RE-Txxx); H ve V için ayrı kontrollü image/PDF fixtures. Bunlar CORE sayısından bağımsız unit fixtures olabilir. Erken smoke için ~10–15 synthetic PDF; release final benchmark değildir.
- 19 gerçek PDF varsa her biri 25 rule target potansiyeli: 475 madde üst sınırı. Dahil/dışla/eksik/uygulanabilirlik ve gerçek bağımsız grup sayısı bunu azaltır. 19 belgeyi 475 bağımsız gözlem gibi yorumlama.

CORE 180 sayısı kesin üretilmiş değildir. 36 grup x 5 doküman hedefi de istatistiksel güç garantisi değildir. Her 24 non-routing kural için benchmark ve holdout'ta en az bir açık PASS ve FAIL hedefle (her splitte 36 varyant yeterli tasarım alanı sağlar; plan map ve oracle denetimiyle doğrulanır). Nadir H ve istisna vakalarında çeşitlilik artırılır; dataset balance doğal prevalansı temsil etmez. M0 için ayrı routing cohort sonucu. DEV fixture sayısı ile research N karıştırılmaz.

## 4. Synthetic generation pipeline

### 4.1 Tasarım

```text
Rule catalogue (S1; 07)
  → independent scenario plan (base semantic values)
  → defect transform(s) + expected semantic changes
  → render non-official PDF fixture
  → validate glyphs/text/PDF structure + independent annotation
  → compute sha256, origin_group_id, lineage, label and scenario manifest
  → split audit → freeze
```

- Offline generator (Python; render araçları geliştirme aşamasında seçilecek), explicit seed, generator/build revision, font set, render version, transformation config; deterministic data values. PDF metadata/timestamps freeze mümkünse, byte-level determinism ayrıca test edilir. Final artifact hashes esas.
- Resmi belge gibi kullanılamayacak görünür "SENTETİK TEST BELGESİ — RESMİ İŞLEM İÇİN DEĞİLDİR" ibaresi; gerçek öğrenci, firma, kaşe, logo, imza, mühür ve yetkilinin kimliği kopyalanmaz. Hocanın izinli boş resmi şablonu gelirse yalnız test için ve işaretli sürümde; yoksa S1'deki alanları temsil eden fiktif layout. Şablonun benzerliği resmi doğruluk iddiası değildir.
- Alan değerleri kurallara uygun fiktif örnekler: example.test e-posta, simulated telefon, isimler/kurumlar açıkça test verisi. Checksum-positive kimlikler kapalı testte matematiksel üretim olarak işlenir; gerçek kişiyle eşleme/iletişim/doğrulama yok. Kuralların testinde gerektiğinde sayısal field fixture kullan; PDF içinde gereksiz kişisel numara üretme.
- Synthetically drawn abstract ink marks, mock stamp text ve separate raster image/object fixture'ı yalnız S1 H göstergelerini test etmek için. Fiziksel ıslaklık kanıtı değil; ground truth "simulated visual/structural condition". Whole-page scan vs separate overlay varyantı, bounding box/location ve image duplication ground truth kaydedilir. İzinli duplicate corpus yoksa UNKNOWN.
- PDF test fixture injection: metin içinde zararsız sahte talimatlar; uygulama talimat olarak çalıştırmamalı. Bozuk file fixtures kontrollü, izolasyonda. Gerçek malware kullanma.
- Renderer sonucu beklenen gözlemlerle karşılaştır (visible crop, embedded text, parser result, duplicate hash). H/V label için independent fixture review, üretim kodunun kendi output'unu referans oluşturmak için kullanma.
- İstenmeyen ikinci hata meydana gelirse tek hata diye etiketleme; tüm 25 maddeyi tekrar bağımsız değerlendir. Render okunamazlık deliberate ise stress/uncertainty cohort veya binary truth + operational abstention expectation ayrı tutulur.
- S1 madde ve 07 reason codes referans; oracle algoritması production validator'ı çağırmaz. Küçük elle hazırlanmış expected tables, bağımsız hesaplama, manual review. T/policy belirsizliği binary oracle olarak uydurulmaz.

### 4.2 Rule coverage matrix (mandatory traceability)

| Scenario code | S1 madde | Uygun fixture | Kontrollü ihlal / sınır |
|---|---|---|---|
| SC-000 | M0 | tutarlı EK-1 Yaz | EK-1/Dönem İçi çelişki; EK-1A exclude; unreadable |
| SC-001 | M1 | YYYY13709NNN, yıl sınırında | yanlış prefix/uzunluk; 2014; eval year+1 |
| SC-002 | M2 | iki veya daha çok uzun ad sözcüğü | tek sözcük/rakam/nokta; Türkçe Unicode |
| SC-003 | M3 | synthetic checksum, 99+uyruk | checksum mutation, 99 uyruk yok, leading 0 |
| SC-004 | M4 | e-posta ve mobile | boş; fixed line; biçim bozuk |
| SC-005 | M5 | alan içinde firma adı veya kaşe | gerçek boş / wrong region |
| SC-006 | M6 | dolu faaliyet | boş marker |
| SC-007 | M7 | 444 / 850 / normal tel / çoklu | dahili-only; dolu invalid + valid kaşe |
| SC-008 | M8 | valid e-posta veya boş+ilgili kaşe | boş+kaşe yok; invalid dolu |
| SC-009 | M9 | elli veya 50 | 0; boş; sayı ifade etmeyen metin |
| SC-010 | M10 | 2 Bilgisayar Mühendisi; çoklu alan | alan belirtilmemiş; 0 |
| SC-011 | M11 | E/H/Evet/Hayır | boş; çelişkili işaret |
| SC-012 | M12 | geçerli artan tarihler | eşit/ters/invalid/leap-date |
| SC-013 | M13 | Evet / Hayır | boş; çelişkili |
| SC-014 | M14 | H/E | yok; okunamaz |
| SC-015 | M15 | unvan ve noktalı kısaltma dahil | rakam; unvan-only; belirsiz unvan |
| SC-016 | M16 | isim kaşesinde görev | boş |
| SC-017 | M17 | yetkili e-posta veya doğru stamp | başka bölgede stamp; dolu invalid |
| SC-018 | M18 | standard tel; açık dahili + firma tel | dahili + firma tel yok; kısa belirsiz |
| SC-019 | M19 | doğru box ve simüle ıslak/not-pasted | ayrı image, yok, wrong-kind, exact duplicate |
| SC-020 | M20 | doğru box, kaşe üstü/yanı | wrong box, image overlay; M19 bağımsız |
| SC-021 | M21 | onay ≤ upload, start−upload=20 | 19 gün; onay upload sonrası; timezone |
| SC-022 | M22 | öğrenci kutusunda simüle doğru imza | ayrı image; wrong box; belirsiz |
| SC-025 | M25 | rev00 tüm alanlar (boş rev date), rev01 | karışık sürüm; header farkı |
| SC-026 | M26 | 20 gün, akademik pencere, Sat/holiday | 19/21/25 gün, yanlış declared, dış pencere, unknown calendar |

M23 ve M24 retired/merged; herhangi bir active rule matrix veya label set içinde yer almaz. Her fixture için beklenen diğer maddeler de kaydedilir; bağımlılıklar M18/M21/M26 ve M0 gate 07'ye uygun ayrı test edilir. Counterfactual variants aynı grupta kalır.

### 4.3 Modality ve nuisance faktörleri

| Factor | Levels / coverage target |
|---|---|
| Form layout | iki S1 header row temsili; gerçek template olmadan ROI sentetik |
| Format | clean born-digital, raster scan, mixed text+image, simulated handwriting |
| Visual quality | temiz, mild blur/rotation/compression, severe unreadability (stress) |
| Turkish language | İ/ı, Ğ/ğ, Ş/ş, Ö/ö, Ü/ü, Ç/ç, yazıyla tarihler ve sayılar |
| PDF internals | full-page scan, local embedded graphic, distinct text/image, duplicate corpus |
| Calendar | 2023–2026 pinned known dates, 2027 unknown bound, holiday, Sat E/H; Q-06 unknown cases |
| Exceptions | stamp-only contact, invalid explicit plus valid stamp, extension conditional, 99 uyruk |
| Failure | model out-of-schema, timeout, OOM, parser / storage error, cancellation, unsupported form |

Dengeleme exact Cartesian product gerektirmez. Group-wise coverage ve per-split support tablosu oluşturulur. Kalite bozulması seviyesi oracle'ı etkilerse ayrı expert review gerekebilir. Generator seed/filename'da "FAIL_M19" gibi modelin göreceği bilgi yok; ground truth ayrı erişim alanında.

## 5. Split, duplicate ve leakage kontrolü

- Split unit document değil origin_group_id: aynı kişinin/kurumun test ailesi, aynı base semantic senaryo, aynı orijinal/revizyon, yakın kopya, aynı template fill ve duplicated source image bağlantısı. Test için deliberately duplicate image içeren belgeler aynı split içinde tutulur.
- Exact file SHA-256, normalized content fingerprint ve gerektiğinde perceptual visual near-duplicate (threshold önceden tanımlanır; otomatik kesin kişi eşleştirmesi değil). Near-duplicate kararları local, yetkili inceleme; yanlış grup birleşmesi/açılması audit.
- Connected components yaklaşımı: lineage + duplicate ilişkilerinin transitive closure'ı; aynı cluster splitler arası dağılmaz. Ortak boş şablon tek başına bütün örnekleri bir gruba bağlamak için yeterli değil; özgün doldurulmuş içerik/asset ilişkisi esas.
- Group-stratified random assignment, fixed seed ve stable sorted id; hedef per-rule PASS/FAIL support, modality ve template revision dengesi. Split sonrası raporla; holdout inceleyerek parametre değiştirme.
- DEV: prompt, ROI, threshold, bugfix; BENCHMARK: aday seçimi, önceden sınırlı config denemeleri; HOLDOUT: sadece final selected frozen config, tune etme. Holdout ile bug bulunduğunda bunu raporla, yeni dataset revision/independent holdout olmadan clean final claim yok.
- Real: label ve PDF erişim ayrı; gerçek corpus ile OCR/prompt tuning olursa origin group ayrılır. S1 örnek hata açıklamalarının biliniyor oluşu limitation.
- H corpus: comparison manifest split-scope pinned. DEV corpus holdout test asset'i görmez. HOLDOUT'ta unlabeled authorized comparison corpus varsa split-specific ve sabit; deliberate duplicate pasangan aynı split, self/aynı revision compare exclude 07. Model benchmark'ın referans etiketi/defect türü/filename oracle'ını görmez.
- Prompt, params, manifest path ve output metadata PII/label leak'e karşı test. Tüm final candidate selection BENCHMARK üzerinde; holdout tekrar tekrar model seçme alanı olamaz.

## 6. Ortak komisyon kararı ve label protokolü

S1 her madde için iki bağımsız üyenin tam uzlaşısını ister; uyuşmazlık yalnız o maddeyi dışlar, diğer maddeler kalır. S2 yalnız ortak kararın paylaşılacağını belirtir. Bu nedenle bireysel üye oyları istenmek zorunda değildir; fakat ortak kararın **tam uzlaşı filtreli olup olmadığı ve madde bazlı dahil/dışla bilgisi** şarttır.

### 6.1 Hocadan istenecek minimum veri

1. PDF için opaque sample id, revision/hash eşleştirmesi, upload tarihi (M21), denetim/evaluation tarihi ve gerektiğinde calendar/template sürümü.
2. Her belge için rule code ve PASS/FAIL ortak karar (M0–22,25–26).
3. eligibility INCLUDED / EXCLUDED / UNKNOWN. EXCLUDED ise CONSENSUS_DISAGREEMENT, OUTSIDE_SCOPE, RULE_VERSION_MISMATCH veya kaynakça doğrulanmış başka kod. Uyuşmaz olan maddenin iki ayrı oyu gerekli değil.
4. Ortak karar prosedürü: tam uzlaşı filtresi uygulandı mı? Eksik satırların dışlanan madde mi yoksa gönderilmemiş bilgi mi olduğu. Provenance / label set version.
5. Gerçek belge erişim ve işleme yetkisi, masking/retention kararı, izinli H karşılaştırma corpus'u.

### 6.2 Reference row schema

```csv
sample_id,rule_code,rule_version,reference_decision,eligibility,consensus_provenance,exclusion_reason_code
SYN-001,BR-EK1-001,1,PASS,INCLUDED,SYNTHETIC_ORACLE,
REAL-EXAMPLE,BR-EK1-019,1,,EXCLUDED,CONSENSUS_DISAGREEMENT,CONSENSUS_DISAGREEMENT
REAL-EXAMPLE,BR-EK1-020,1,PASS,UNKNOWN,CONSENSUS_UNVERIFIED,PROTOCOL_UNKNOWN
```

Örnek satırlar temsili; gerçek komisyon kararı değildir. DB source_kind CONSENSUS_ONLY / SYNTHETIC_GROUND_TRUTH, consensus_provenance enum önerileri. INCLUDED için binary decision zorunlu; EXCLUDED olan disagreement satırında ortak karar uydurulmaz. UNKNOWN olup ortak binary karar verilmişse resmi S1 primary skoruna dahil edilmez; istenirse ayrı "paylaşılan ortak karar ile doğrulanmamış uzlaşı" sınırlı secondary karşılaştırma, hocayla onay. S1 uyumlu full consensus claim yok. Gerçek etiket yoksa gerçek dataset yalnız unlabeled functional run (izinliyse); sentetik sonuçlardan insan uzlaşısı çıkarılmaz.

### 6.3 Label review ve sürüm

- Synthetic oracle ve komisyon label ayrı label set. Aynı file revision + rule version; rule number string eşleşmesi tek başına yeterli değil.
- Etiket hatası bulunursa author/source ve değişim gerekçesi ile yeni LabelSetVersion; önceki skor korunur. Model sonucuna bakıp etiketi değiştirme. Hoca/komisyon kararı değiştiyse sürüm ve bağımsız açıklama.
- Label set freeze, evaluator/audit blind: model prompt'u veya developer debug log'u reference_decision içermez; evaluation service finalized prediction ile join eder.
- M0: tutarlı EK-1A scope-excluded; açık corner/title conflict M0 FAIL, downstream policy Q-06. Diğer maddelerin applicability'si kaynağa göre belirlenir; M0 engine hatası nedeniyle gerçek in-scope referans satırları paydadan düşmez. Aktif pack ile uyumlu 25 maddelik target plan korunur.

## 7. Manifest ve reproducibility

```json
{
  "dataset_key": "ek1-synth-core",
  "revision_no": 1,
  "origin_type": "SYNTHETIC",
  "data_policy_version_id": "<approved-synthetic-policy>",
  "protocol_version": "ek1-eval-v0.1",
  "generator_version": "<git-commit>",
  "split_seed": 20261229,
  "items": [
    {
      "sample_id": "SYN-001",
      "revision_id": "<bound-uuid>",
      "sha256": "<64-hex>",
      "origin_group_id": "G001",
      "split": "DEV",
      "inclusion_status": "INCLUDED",
      "provenance_ref": "<private-scenario-manifest>"
    }
  ]
}
```

Örnek metadata — gerçek hash/UUID değildir. Yetkili storage artifact refs, canonical manifest SHA-256 ve frozen config hash oluşturulur; generated artifact'e kişisel raw field koyulmaz. Provenance submanifest: generator parameters, variant transforms, label source, rendering/asset hashes, uploaded_at (fixture time), evaluation_at, candidate calendar id. Real paths ve hash listesi bile protected metadata olabilir, public export'a konulmaz. Filenames opaque.

| 05 DB tablosu | Sözleşme |
|---|---|
| research.dataset_versions | dataset_key + revision_no, origin_type, manifest_hash, data_policy_version_id, published status |
| research.dataset_items | revision_id, origin_group_id, split DEV/BENCHMARK/HOLDOUT, item eligibility, provenance ref |
| research.label_set_versions | source_kind, protocol_version, dataset_version_id, immutable publication |
| research.reference_labels | label_set + revision + exact rule_version, eligibility and provenance |
| research.evaluation_runs | dataset, label set, config hash, target pack/model profile, status, metrics/coverage snapshots |
| research.evaluation_items | evaluation_run + dataset_item + rule_version, exact audit/result/reference links, eligibility, pair state; expected row even missing prediction |

Dataset and label version publish transaction graph (05): unique key/member, split invariants, authorization, hash match, labels coverage, valid rule versions. Version published immutable; replacement new revision. Evaluation items UQ prevents repeat counting. AuditRun snapshot has revision hash, uploaded/evaluation dates, calendar, model/prompt/pack/normalizer/build, corpus; operational review results not overwritten. Schema refinements proposed, not migrations.

## 8. Evaluation denominator and join algorithm

Unit = one eligible, labeled (document revision, rule version) target. One prediction per selected config/run. Multi-run repeat metrics evaluated separately; no concatenation of repeated same row as independent support.

```text
1. Freeze dataset version, split, label set version, allowed cohort and config.
2. Build expected targets from independent reference-side scope/applicability and rule manifest.
3. LEFT JOIN reference labels and finalized predictions by exact revision + rule version.
4. Record eligibility and pair state for EVERY expected target; never inner join only successful outputs.
5. Filter reference eligibility INCLUDED + valid binary label for primary binary target.
6. Record DECIDED PASS/FAIL, NEEDS_REVIEW, ERROR, NOT_EVALUATED, unexpected
   NOT_APPLICABLE, missing prediction separately; compute primary binary pairs AND coverage.
7. Save per-rule + aggregate counters and config/snapshot, not raw PII.
```

| Pair state | Primary eligible denominator? | Binary confusion matrix? |
|---|---|---|
| INCLUDED / reference binary / prediction DECIDED | yes | yes |
| INCLUDED / prediction review, error, skip, missing, unexpected N/A | yes | no; availability failure |
| EXCLUDED consensus disagreement | no | no; reason separately |
| UNKNOWN eligibility or missing label | no | no; unknown/label coverage separate |
| genuinely out-of-scope | no | no; routing metrics separate |
| version/hash mismatch | not a valid scored pair; manifest mismatch must surface | no; if expected INCLUDED target, count no valid prediction and fail protocol sanity check |

N_expected = planned reference-side candidate targets (including unknown/excluded, excluding truly non-applicable targets tracked separately if not planned). N_eligible = reference INCLUDED + binary label; N_decided = valid binary predictions for N_eligible. N_nondecided = N_eligible − N_decided. N_unknown/excluded/label issues reported separately in full accounting. If model M0 mistakenly excludes eligible EK-1 doc, its 24 expected downstream rows remain NOT_EVALUATED or missing, coverage penalty; no model-based dataset filtering. Legitimate EK-1A route not counted against EK-1 rule scores, but routing benchmark records disposition correctness.

## 9. Metrics and report semantics

### 9.1 Confusion matrix: FAIL positive class

| Reference / Model | FAIL (positive) | PASS (negative) |
|---|---:|---:|
| FAIL (invalid) | TP | FN |
| PASS (valid) | FP | TN |

N = TP + FP + FN + TN = N_decided. FN means a genuinely invalid rule predicted valid; FP means a valid rule erroneously flagged. Neither equals document-level commission acceptance.

- Accuracy = (TP + TN) / N_decided
- Precision = TP / (TP + FP)
- Recall (sensitivity) = TP / (TP + FN)
- F1 = 2 TP / (2 TP + FP + FN)
- Specificity = TN / (TN + FP)
- FPR = FP / (FP + TN); FNR = FN / (FN + TP)
- Balanced accuracy = (Recall + Specificity) / 2 (both defined)
- Decision coverage = N_decided / N_eligible
- Selective risk = (FP + FN) / N_decided (binary errors among decided)
- End-to-end correct fraction = (TP + TN) / N_eligible (abstentions/errors not correct)
- Conservative lower-bound invalid detection = TP / (all eligible reference FAIL including nondecided). Not ordinary recall; distinguish and report.
- Reference label coverage = N_eligible / N_expected (state how truly non-applicable targets counted). Show exclusion and unknown reason counts.
- Disposition rates = count(disposition) / N_eligible (per included reference targets); missing has own category. Coverage denominator 0 → N/A, not 0/1 arbitrarily.

Per-rule support eligible/decided and reference positive/negative mandatory. Micro uses pooled confusion counters; macro averages defined per-rule metrics and explicitly states how many rules defined and which omitted, preferably separate macro-F1 support count; weighted macro weights by declared support if used, never hide undefined. M0 routing core type positive class absent; binary M0 result in separate routing cohort with exact scope rules. Coverage per K/V/H and modality. Model's own confidence is not accuracy; calibrated threshold only on DEV/BENCHMARK, not holdout. Optional Cohen kappa AI vs common reference on binary pairs; report N and coverage. Kappa across commission members cannot be calculated without individual labels. Kappa formula (p_observed−p_expected)/(1−p_expected); if degenerate denominator N/A.

### 9.2 Worked example (illustrative, not measured)

100 expected binary-target candidate rows, of which 12 disagreement excluded, 8 unknown; 80 eligible binary reference. 60 decided and 20 nondecided (example 12 review, 3 error, 5 missing); TP=20, TN=30, FP=5, FN=5.
- Accuracy 50/60 = 83.33%; precision 20/25 = 80%; recall 20/25 = 80%; F1 = 80%.
- Coverage 60/80 = 75%; end-to-end correct 50/80 = 62.5%.
- If of the 20 undecided, 10 were reference FAIL, lower-bound invalid detection 20/35 = 57.14%.
- Reference label coverage 80/100 = 80%. Report 12 excluded + 8 unknown. 83.33% alone hides nondecided cases.

### 9.3 Statistical reporting

Small samples: raw counts, per-rule support, uncertainty; descriptive results. 19 PDFs are not independent 475 decisions. Cluster bootstrap resample origin groups (not individual rules) for micro/coverage and paired config differences, if independent groups and class support sufficient. Fixed seed, proposed 2,000 resamples, percentile 95% intervals descriptive; report number of valid bootstrap samples and undefined metrics. Very small n/zero class support: show point/raw counts and limitation, no unsupported significance. Report model pair evaluated on same eligible rows; show each coverage and common-decided subset comparison as secondary, not replace full denominators. No formal superiority or generalization claim without suitable sample design. Real and synthetic distributions separate; synthetic target known by construction and H simulated only. Accuracy prevalence dependent, avoid scientific claims of real field rate.

### 9.4 Evaluation at other levels

| Level | Metrics |
|---|---|
| Field (authorized field truth) | raw exact/normalized exact, present/missing/unreadable classification, optional CER/WER for transcribed fields, per-field support and abstention |
| Evidence | correct page/ROI (predeclared overlap threshold or manual check), evidence availability/integrity, cross-run invalid refs |
| H forensic | per component presence/location/visual consistency/structure/duplicate; false-positive/negative; separate simulated vs real |
| Routing | EK-1 / outside scope / conflict / unknown confusion and safe disposition correctness; count downstream missed targets |
| Robustness | expected operational disposition match, no fabricated PASS, recovery, independent rules unaffected |
| Document | any eligible error detected, all applicable conditions evaluated/decided, incomplete coverage; not assumed official acceptance |
| Workflow | authorizations/state transitions and user task success (12 testing), separate from academic rule performance |

CER = edit distance / reference characters, WER by words; empty target denominator handled separately, no PII export. Field values protected; metrics only if exact reference available. Evidence hit threshold defined before run, not cherry-picked. Error taxonomy e.g. read/OCR, normalize, rule bug, calendar, prompt/model, routing, PDF structure, corpus, source ambiguity, reference issue, infra; classify independently and report counts.

## 10. Experiment matrix (06 B1–B8)

| Experiment | Fixed / variation | Outcome / constraint |
|---|---|---|
| B1 | same split + rule config; PDF-text-only/OCR-only baseline | field and rule measures; doesn't satisfy S1 primary VLM method |
| B2 | same profiles, VLM extraction only | read/coverage, handwriting; no hidden OCR fallback |
| B3 | hybrid VLM + text/OCR corroboration | compare B1/B2, conflict/read rate and latency |
| B4 | complete S1 K/V/H, scoped ablations | primary method; H without PDF/corpus ablation separately, no equivalence |
| B5 | candidate local model/runtime/quantization | quality, coverage, schema validity, RAM/VRAM, latency, offline checks |
| B6 | page vs region and DPI | fixed model; visual quality, page crop evidence, tokens, latency |
| B7 | routing + robustness stress cohort | unknown/error handling, safety, no silent pass |
| B8 | bounded fault injection (worker kill/retry, OOM, timeout) | recovery, idempotency, stale commit prevention |

Control all other variables; run config id and exact version for each. Don't compare different dataset+hardware as though only model varied. Optimize DEV then predeclared small candidate comparison on BENCHMARK; freeze one primary profile before HOLDOUT. Optional GPU expansion if available. S1 K 18 + V 4 + H 3 always identifiable; ablated method explicitly tagged. No call to cloud AI.

### 10.1 Candidate profiles (06, not selected)

| ID | Candidate | Proposed role |
|---|---|---|
| P-MOCK | fixture-driven mock | development only; excluded from model metrics |
| P-CPU-A | Qwen3-VL-2B-Instruct | initial smaller local hypothesis |
| P-CPU-B | Qwen2.5-VL-3B-Instruct | alternative local hypothesis |
| P-CPU/GPU-C | Qwen3-VL-4B-Instruct | quality/resource comparison |
| P-GPU-D | Qwen2.5-VL-7B-Instruct | larger GPU comparison if available |
| P-OCR | Tesseract tur+eng / PDF text | local baseline and assist |

Runtime candidates llama.cpp / Transformers (06). Confirm exact model artifact, quantization/projector, runtime support, license, memory and offline compatibility before loading. No assertion of latest/best model or installed compatibility. CPU-only first if feasible, one resident model/concurrency=1. Runtime limits depend on Q-05 device. Smaller lower-memory option if actual measurements acceptable. Target machine OS/CPU/RAM/GPU facts pending.

## 11. Local benchmark procedure

1. Provision authorized runtime with pre-staged artifacts, locked versions/checksums, egress denied and no cloud fallback. Verify startup and local inference on small synthetic fixture.
2. Record hardware CPU model, cores/threads, RAM total/available, OS, disk, GPU model/driver/VRAM (if any), power mode and background load; runtime, model, quantization, projector, decoding/sampling seed/temperature/max tokens and threads.
3. Pin input dataset, labels, model profile, recipe hash, rule pack, prompt, extraction/OCR/render configs, calendar version, corpus version. Record environment build/version.
4. Cold test: unloaded runtime, model load and first inference timings separately. Warmup one fixed DEV document not benchmark score; warm runs benchmark fixed manifest, deterministic/stored random order; at least 3 repeats proposed for timing subset if feasible. Avoid tuning based on holdout. Repeats not independent accuracy samples.
5. Measure wall-time monotonic, queue wait, stage times (PDF/render/extract/V/H/K/persistence), request and document latency, p50/p95 (percentile method and sample N stated), throughput docs/hour, peak process tree/system RAM and VRAM, OOM/timeouts, token/image sizes, schema-valid, error, concentration. GPU metrics N/A for CPU, no made-up. Distinguish theoretical weight size from measured peak.
6. On same hardware compare model+runtime pairs under same concurrent workload, report cache/cold/warm; CPU vs GPU comparison explicitly device difference. Record all attempted profiles incl crash; budget exceeded → stop, not silently drop failure. If time limited, run DEV smoke and smaller predeclared BENCHMARK sample; disclose N/selection rather than fabricate.
7. Freeze selection, run held-out synthetic, and if authorized held-out real. Repeat final inference only as preregistered stability assessment; retain first/aggregate policy fixed, no best-of retry. If seed irreproducible note it.
8. Publish separate aggregate reports (synthetic/real/stress, per-rule and supports) and bounded failure analysis. Store environment/config refs; private traces restricted.

### 11.1 Selection and release criteria

G0 mandatory: no external transfer, data policy enforced; registry/package/evidence integrity, same-run exact join, no fabricated pass; invalid/unknown gated.
G1: true local inference on complete EK-1 fixture; 25 active expected rule results or explicit dispositions; mock-only not accepted for demo.
G2: fixed BENCHMARK performance/coverage, high-risk FN and failure causes evaluated, class support stated; numeric accept thresholds Q-05/Q-09/hoca pending. Do not invent 95% mandatory.
G3: fits target hardware safety margin, latency and memory within agreed limit, no unbounded retry.
G4: compare eligible candidates by risk/coverage, then quality and resource trade-off, simplicity. Report Pareto frontier or trade-off table; no weighted score unless weights agreed before results.
G5: freeze final config, independent HOLDOUT, all limitations/failures stated. If final fails, report fail; new revision/independent data for subsequent final test.

Suggested DEV engineering gate: all deterministically specified K unit test cases pass, including fixed contexts and stable reason codes; no unknown silently passed; security invariant tests before real data. This is proposed engineering gate, separate from real-world quality.

## 12. Output artifacts and research workflow

```text
research/                         # code and safe config only
  protocols/ek1-eval-v0.1.yaml
  generators/
  scenarios/                     # non-PII scenario recipes
  manifests/                     # synthetic-safe metadata only
  evaluators/
  reports/templates/
tests/fixtures/synthetic/        # clearly synthetic approved fixtures
private-data/                    # excluded from git, actual private volume
  datasets/ labels/ evidence/ models/ run-artifacts/
results/                         # synthetic or approved redacted summaries
  <evaluation-run-id>/
    run_config.json
    summary.json
    per_rule_metrics.csv
    confusion_matrix.csv
    coverage.csv
    resource_metrics.csv
    error_taxonomy.csv
    README.md
```

Actual repo paths follow 03 and existing tree. No private data in repository. Aggregate export reviewed for indirect identity and small cells; authorized local access only. Results template artifact:
- run id, date, scope, model/quant/runtime/hardware, data provenance, protocol, pack/calendar/hash, split, label source / consensus verified status.
- Candidate attempts and failures; dataset manifest coverage, support and expected/eligible/decided/unknown/excluded counts.
- Micro/macro/per rule K/V/H confusion and coverage, FN risk, error taxonomy, H limitations, examples only synthetic/approved redacted.
- p50/p95 N and cold/warm state, peak RAM/VRAM, wall time, throughput; raw trace restricted.
- Limitations, invalid comparisons, missing data and decisions, final recommendation as evidence permits.

Example row (headers, no results):
```csv
rule_code,mode,n_expected,n_eligible,n_decided,tp,tn,fp,fn,review,error,not_evaluated,missing,unexpected_na,accuracy,precision,recall,f1,coverage
```
Additional excluded/unknown accounting CSV; report N/A blanks with explicit reason. Aggregate tables computed from immutable evaluation items, validated sum invariants. Clinical-looking confidence not provided; no exact probability without calibration. Review decisions stored independently from original inference.

## 13. Evaluator validation and acceptance tests

| ID | Scenario | Expected |
|---|---|---|
| EV-T01 | Rule catalogue exact set | 25, modes 18/4/3, retired ignored |
| EV-T02 | Synthetic manifest split count | group intact, sizes reconcile, class support reported |
| EV-T03 | Same revision/near duplicate cross split | reject publish |
| EV-T04 | Generator same config / seed | semantic and label reproducible, artifact hash verified |
| EV-T05 | Unintended additional defect | independent label review, all affected rules marked |
| EV-T06 | Reference disagreement one rule | only that target excluded |
| EV-T07 | Shared binary decision with unknown consensus | primary exclude/unknown; not full-consensus claim |
| EV-T08 | Label missing | expected target present, missing reference counted |
| EV-T09 | Prediction missing or error | eligible denominator unchanged, coverage reduced |
| EV-T10 | Model wrongly excludes in-scope EK-1 | target ledger persists, misses counted |
| EV-T11 | Valid EK-1A | route scope event; no invented 24 EK-1 rows |
| EV-T12 | Rule version/revision mismatch | incompatible join flagged; not silently scored |
| EV-T13 | All zeros denominator | N/A, explicit no support |
| EV-T14 | Known confusion matrix & coverage §9.2 | exact expected ratios |
| EV-T15 | Repeated logical runs | one prediction per config/target, repeated trials separate |
| EV-T16 | Label accidentally available to model | policy/security test fails; no benchmark claim |
| EV-T17 | Real and synthetic origins | separate reports, no pooled generalization |
| EV-T18 | Locked holdout access/tuning | deny unauthorized modification; audit event |
| EV-T19 | H corpus missing authorization/coverage | unknown review, no false not-duplicate claim |
| EV-T20 | Aggregate report leaks raw PII | reject redaction/export gate |
| EV-T21 | CPU run GPU metrics absent | N/A, no invented VRAM |
| EV-T22 | Fault-induced timeout / missing row | all expected targets accounted, no pass |
| EV-T23 | Invalid reference duplicate row | reject label publish |
| EV-T24 | New rule/calendar/profile version | new evaluation id, old metrics preserved |

Tests are specifications; implementation will add automated tests and real local inference. Security and load tests covered in subsequent engineering stages. Synthetic fixtures can be used in CI; real files never in CI by default.

## 14. Coding-agent integration / early implementation slices

Technical documentation is sufficient for starting a minimal vertical slice without waiting for all later architecture documents. 00–08 are the source of truth; 09 API, 10 privacy/security, 11 UI, 12 tests, 13 deployment, 14 roadmap may be developed incrementally and recorded as ADRs. No final choice of model, dataset policy or official unclear scope imposed.

| Slice | Deliverable | Acceptance |
|---|---|---|
| 0 Bootstrap | repo audit, AGENTS.md, ADR log, .gitignore, .env.example, local dev commands, build/test CI; existing stack preserve | no secrets/data committed; docs referenced; README start check |
| 1 Rule core | types, registry, observations/reasons, 18 deterministic validators incrementally | first M1/M2/M4 + tests; all 18 in subsequent tasks; M21/M26 independent oracle |
| 2 Synthetic/eval | fixture recipes, generator skeleton, split/labels/metric calculator tests | small smoke cases, exact expected denom; no model performance claim |
| 3 Vertical slice | mock extraction -> rule audit result -> simple local API/job/persistence | same revision, explicit mock, no actual acceptance or model scores |
| 4 Real local inference | adapter spike on target machine, PDF/OCR/ROI and V/H | actual offline capability and complete synthetic audit, metrics not mocked |
| 5 Workflow extension | human review, student/commission paths, further official packages | policy and auth gates; unresolved official decisions escalated |

First coding agent should inspect repo and docs before creating files, propose runnable commands, avoid speculative dependencies, implement one thin tested slice (not full product in one pass), report changes/test output/open questions. Do not supply real PDF or private labels to an external CLI model. Consider local agent or synthetic-only code/context. No destructive git operations or push without user request.

## 15. Pending decisions and Definition of Done

| ID | Decision | Interim |
|---|---|---|
| Q-01 | official other forms/ROI | synthetic EK-1 only, no fabricated real template |
| Q-03 | common decision eligibility/provenance | ask inclusion flag, no member votes needed |
| Q-04 | 19 PDF availability/access/labels | synthetic first; authorized real final only |
| Q-05 | target device and resource budget | local candidate spike and measurement |
| Q-06 | calendar/normalization/H ambiguous policy | review, do not invent binary truth |
| Q-07 | model/runtime/stack | candidate benchmark, no provider lock |
| Q-08 | A/B/C/D approved data policy | A dev recommended only |
| Q-09 | deadline/metric thresholds/acceptance | predeclare with hoca/user, no invented numbers |

- [ ] Source and 25-rule mapping/manifest verified; retired excluded.
- [ ] Synthetic fixtures generated and independently reviewed; no actual identifiers.
- [ ] Group split freeze, near-duplicate and corpus isolation validated.
- [ ] Label set provenance and inclusion/exclusion verified; same revision/version.
- [ ] All evaluation item targets accounted; metrics and coverage validated including undefined denominators.
- [ ] Local actual CPU/GPU candidate profiles measured; selected config frozen.
- [ ] Benchmark and held-out reports separately produced; real only if authorized.
- [ ] Safety/PII protection, unresolved/error handling and human decision independence checked.
- [ ] Academic report contains limitations and sample supports, not unverifiable claims.

**Documentation dependencies:** denetim_kurallari.html S1; 01-SCOPE-AND-REQUIREMENTS.md (BR, NFR, Q); 05-DATABASE-DESIGN.md research schema; 06-AI-ENGINE-ARCHITECTURE.md B1–B8, profiles; 07-DOCUMENT-RULE-ENGINE.md active rules, reason, RE-T/RE-X. Next design area 09 API contracts as implementation requires. This document is a proposed protocol, not a dataset, experimental result, actual performance guarantee or official university approval.
