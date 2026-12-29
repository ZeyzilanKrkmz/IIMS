# Akıllı Staj Süreç Yönetim Sistemi — Software Requirements Specification (SRS)

| Alan | Değer |
|---|---|
| Kimlik | SRS-001 |
| Sürüm | 0.1.0 |
| Tarih | 26.12.2026 |
| Durum | Baseline taslağı — doğrulama/Onay bekleniyor |
| İlgili doküman | 00-PROJECT-CHARTER.md |

## 1. Amaç, kaynak ve kapsam
Sistem tüm staj sürecini yönetir (S2). AI denetim alt sistemi için kesin kaynak EK-1 kurallarıdır (S1); EK-1A ve diğer zorunlu belgeler kapsam dahilindedir, ancak resmi şablonları ve denetim kuralları henüz yoktur. Bu nedenle tam dönem ödevi kabulü ile EK-1 vertical slice kabulü farklıdır.

Kaynaklar: S1 = hocanın denetim_kurallari.html, 17.10.2026 v1, KDYS.FR.0296. S2 = kullanıcının yedi kapsam yanıtı, 26.12.2026. S3 = teknik/ürün önerileri. C = CONFIRMED; P = PROPOSED; T = PENDING. P/T, resmi iş kuralı olarak çalıştırılmaz; doğrulanması gerekir. M = dönem kapsamında zorunlu, S = önerilen, W = sonraki karar. Öncelikler planlama önerisidir.

## 2. Aktörler ve sınırlar
Öğrenci, komisyon üyesi ve yönetici rolleri başlangıç adaylarıdır. İdari görevli/firma rolü, SSO ve kurum servisleri PENDING. Öğrenci başvuru ve kendi belgelerini yönetir; komisyon ilgili kayıtları denetler; yöneticinin kural yayımlama/yetki işlemleri ayrı izinlerle korunur. AI hiçbir role ait kullanıcı yetkisini kazanmaz. Nihai başvuru kabulü ile madde kararını birbirine karıştırmamak gerekir.

## 3. Fonksiyonel gereksinimler
Her satırda kabul örneği doğrulama niyetini tanımlar; P maddeleri resmi süreç doğrulanınca güncellenir.

| ID | Gereksinim | Durum / Öncelik / Kaynak | Kabul örneği |
|---|---|---|---|
| FR-001 | Tam staj yaşam döngüsünün yönetimi | C/M/S2 | Başvuru öncesinden kapanışa izlenebilir demo; tüm zorunlu belgeler dahil olmadan tam kabul yok. |
| FR-002 | Kimlik doğrulama ve rol bazlı yetkilendirme | P/M/S3 | Öğrenci A, B'nin başvurusunu okuyamaz/değiştiremez; komisyon atamasıyla erişim sınırlandırılır. |
| FR-003 | Öğrenci profilini yönetme ve başvuruya bağlama | P/M/S3 | Başvuru sahibi ve sürümlü belge ilişkilidir; profil değişikliği geçmiş kaydı sessizce değiştirmez. |
| FR-004 | Firma ve yetkili bilgilerini ilişkilendirme | P/M/S3 | Firma bilgileri başvuruya bağlanır; yetki kapsamı dışından değiştirme reddedilir. |
| FR-005 | Staj türü ve tarih alanlarını yönetme | P/M/S3 | Başvuru bir staj türü ve tarih aralığı taşır; türüne uygun belge kuralları seçilir. |
| FR-006 | PDF belge yükleme ve sürümleme | P/M/S1,S3 | İki yükleme ayrı doküman revision kimlikleri taşır; eski denetim tekrar görüntülenir. |
| FR-007 | Belge türü tespiti ve yönlendirme | C/M/S1,S2 | EK-1A, EK-1 yaz benchmarkına yanlışlıkla dahil edilmez; kendi türünün akışına yönlendirilir. |
| FR-008 | EK-1 kural denetimi | C/M/S1 | BR-EK1-000–022, 025, 026'nın her biri uygun belge için çalıştırılabilir. |
| FR-009 | EK-1A denetimi ve süreç desteği | C/M/S2 | Resmi EK-1A şablonu/kuralları geldiğinde ayrı paket ve kabul testleriyle çevrim tamamlanır; henüz doğrulama BLOKELİ. |
| FR-010 | Diğer zorunlu staj belgelerini yönetme ve denetleme | C/M/S2 | Resmi belge envanteri ve kurallar geldikten sonra her belge türü ayrı şema/testle çalışır; henüz tam kabul BLOKELİ. |
| FR-011 | Madde bazında karar ve gerekçe üretme | C/M/S1 | Her uygun ve tamamlanan madde doğru/yanlış ve gerekçe içerir; hata/eksik referans durumunda uydurma ikili karar verilmez. |
| FR-012 | Şüpheli ve başarısız denetimi incelemeye yönlendirme | P/M/S3 | VLM hata verirse işlem başarısız/inceleme gerekli durumuna geçer; yanlışlıkla onaylanmaz. |
| FR-013 | Belge revizyonu talebi ve yeni yükleme | P/M/S3 | Komisyon gerekçesiyle revizyon ister; yeni dosya eski denetimi değiştirmez. |
| FR-014 | Komisyon değerlendirmesi ve karar kaydı | C/M/S1,S2 (referans); P (ürün akışı) | Ortak madde etiketi, değerlendirme dahil/hariç bilgisi kaydedilir; gerçek iş akışı doğrulanınca başvuru kararı eklenir. |
| FR-015 | Akademik takvim ve tatil referansı | C/M/S1 (EK-1); P (yönetim UI) | Versiyonlu takvim üzerinden madde 26 hesaplanır; eksik yılın sınırı tahmin edilmez. |
| FR-016 | İdari süreç/sigorta durum takibi | P/M/S3 | Yetkili kullanıcı doğrulanmış durumu kaydeder; gerçek sigorta bildirimi yapıldığı iddia edilmez. |
| FR-017 | Aktif staj ve değişiklik yönetimi | P/M/S3 | Başlangıç/bitiş ve değişiklik geçmişi tutulur; resmi onay geçişi doğrulanır. |
| FR-018 | Staj sonrası belge teslimi | P/M/S2,S3 | İlgili zorunlu belge listesi tanımlanınca teslim durumları ve denetimler görünür; kesin liste T. |
| FR-019 | Nihai değerlendirme ve arşiv | P/M/S3 | Yetkili karar ve gerekçe geçmişle ilişkilidir; kapalı başvuru sessizce değişmez. |
| FR-020 | Bildirim ve görev listesi | P/S/S3 | Revizyon/karar olayını hedef yetkili görür; aynı olay tekrarlandığında mükerrer bildirim önlenir. |
| FR-021 | Sürüm kontrollü kural yönetimi | P/M/S2,S3 | Yeni paket v2 yayımlandığında v1 sonucu ve yeniden üretim referansı korunur; validator testleri geçmeden paket etkinleşmez. |
| FR-022 | Ortak komisyon referans etiketlerini içe aktarma | C/M/S1,S2 | Belge ve madde kimliğine bağlanmış etiket; eksik veya uyumsuz etiket işaretlenir. |
| FR-023 | AI/komisyon karar kıyası | C/M/S1,S2 | Sadece uygun ve dahil edilen etiketli maddeler kıyaslanır; kapsama ve dışlama sayısı raporlanır. |
| FR-024 | Denetim geçmişi ve raporlama | P/M/S3 | Belge sürümü, kural/model sürümü, kanıt, gerekçe ve zaman kayıtlı; yetkiye uygun rapor alınır. |
| FR-025 | Sentetik test verisi üretimi/sağlanması | C/M/S2 | Gerçek veri gelmese bile geçerli ve hatalı fixture seti üretilir; gerçek benchmark olarak sunulmaz. |
| FR-026 | İnsan ve AI kararlarını ayrı saklama | P/M/S3 | Komisyon kararı değiştiğinde modelin orijinal sonucu korunur. |
| FR-027 | Kural seti eksik belgeyi uygun şekilde işaretleme | P/M/S3 | Kayıtlı olmayan form veya kural paketi için manuel inceleme etiketi; otomatik geçer not yok. |

## 4. EK-1 doğrulama sözleşmesi — kaynak matrisi
S1'deki **25 aktif kural**; M0–M22, M25–M26. M23 iptal, M24 M0 ile birleştirilmiştir. Yöntem: K = model değeri okur, karar kodla (18); V = görsel dil modeliyle karar (4); H = model + PDF incelemesi (3). Her kural CONFIRMED/M/S1; aşağıdaki test örnekleri kaynaktan türetilmiştir.

### Ortak tanımlar
- Boş: hiç değer yok, yalnızca '-' / '—' / 'yok'. Dolu alanın biçimi geçersizse kaşe istisnası geçerlilik sağlamaz.
- E/H: E, H, Evet, Hayır kabul; boş değil.
- Tarih: gün-ay-yıl; nokta, / veya tire; ay yazıyla olabilir; takvimde geçerli tarih.
- E-posta: tek @, ön kısım dolu, alan adında en az bir nokta, boşluk yok.
- Telefon: boşluk, tire, parantez çıkarılır; baştaki +90, 90 veya 0 atılır; kalan 10 hane ve 2/3/4/5 ya da 850 başlangıcı; veya 444 ile başlayan 7 hane. Öğrenci telefonu yalnızca 10 haneli 5 başlangıçlı cep telefonu.
- Kaşe istisnası: ilgili bölümde kaşe varsa ve gerekli telefon/e-posta kaşede yazılıysa alan boş kalabilir. Dolu alan yine kendi kuralına uyar.
- Islak: kaynağın görsel mürekkep/çizgi, kenar, basınç ve alttaki matbu içerikle üst üste binme göstergeleri incelenir.
- Yapıştırılmamış: düz dikdörtgen zemin yok; keskin kenar yok ve çözünürlük belgeyle tutarlı; PDF içinde ayrı eklenmiş resim değil; başka belgelerde birebir aynı görüntü yok. Bunlar denetim göstergesidir, fiziksel özgünlüğü kesin kanıtlamaz.

| Gereksinim ID | Yöntem | Kaynak koşulu | Pozitif / negatif kabul senaryosu |
|---|---|---|---|
| BR-EK1-000 | V | Sağ üst EK-1 ve başlık ZORUNLU STAJ KABUL FORMU (Yaz stajı). EK-1A/Dönem İçi belge çalışma dışı; iki ibare çelişirse yanlış. | EK-1 ve Yaz stajı → doğru; EK-1 + Dönem İçi → yanlış; tutarlı EK-1A → EK-1 benchmarkı dışında. |
| BR-EK1-001 | K | 12 rakam, YYYY13709NNN; giriş yılı 2015 ile değerlendirme yılı dahil arasında. | 202313709045 → doğru; 201213709045 veya 11 hane → yanlış. |
| BR-EK1-002 | K | Öğrenci adı dolu; yalnızca harf (Türkçe dahil) ve boşluk; en az 2 sözcük, her sözcük en az 2 harf. | Ayşe Yılmaz → doğru; A. Yılmaz / Ayşe2 Yılmaz → yanlış. |
| BR-EK1-003 | K | 11 rakam, ilk rakam sıfır değil. 10. hane = ((tek konum 1,3,5,7,9 toplamı ×7) − (çift konum 2,4,6,8 toplamı)) mod 10; 11. hane = ilk 10 toplamı mod 10. 99 başlangıcında uyruk zorunlu; '/ T.C.'/'Türk' gibi ekler kabul. | Matematiksel fixture ve 99+uyruk → doğru; checksum bozuk veya 99+uyruk yok → yanlış. Kimlik sahibi doğrulaması değildir. |
| BR-EK1-004 | K | Öğrenci e-postası ve cep telefonu ikisi de dolu, ortak biçim + cep telefonu kuralı. | Geçerli e-posta + 5xx... → doğru; telefon eksik/sabit → yanlış. |
| BR-EK1-005 | K | Firma adı boş değil; bilgisayar, el yazısı veya alana basılmış, firma adı içeren kaşe kabul. | Firma adı kaşede → doğru; boş/yok → yanlış. |
| BR-EK1-006 | K | Faaliyet alanı boş değil; el/bilgisayar/kaşe olabilir; içerik denetlenmez. | Dolu faaliyet → doğru; boş → yanlış. |
| BR-EK1-007 | K | Firma telefonu ortak biçim; kısa/dahili yanlış; çoklu numarada en az biri geçerli; kaşe istisnası. | 0850 222 07 24 veya 444 1 234 → doğru; yalnız 612 1400 → yanlış. |
| BR-EK1-008 | K | Firma e-postası uygun biçim; ilgili kaşede e-posta varsa boş olabilir. | Boş + kaşede e-posta → doğru; boş + kaşe yok → yanlış. |
| BR-EK1-009 | V | Çalışan sayısı dolu ve 0'dan büyük sayıya karşılık gelir; yazıyla/rakamla olabilir. | elli → doğru; boş/sıfır → yanlış. |
| BR-EK1-010 | V | Mühendis sayısı 0'dan büyük ve alanı belirtilmiş olmalı. | 2 Bilgisayar Mühendisi → doğru; yalnız 18 → yanlış. |
| BR-EK1-011 | K | Yurt dışı stajı E/H kuralı. | Hayır → doğru; — → yanlış. |
| BR-EK1-012 | K | İki tarih dolu, biçimi doğru, başlangıç bitişten kesin önce. | 03.08.2026–28.08.2026 → doğru; aynı gün/31.02.2026 → yanlış. |
| BR-EK1-013 | K | Cumartesi E/H; E/Evet ise M26 iş günü hesabına cumartesi dahil. | Evet → doğru; boş → yanlış. |
| BR-EK1-014 | K | Ücret E/H. | H → doğru; boş → yanlış. |
| BR-EK1-015 | K | M2 temel ad-soyad şartları; unvan ve noktalı tek harf kısaltması kabul; bilgisayar/el/isim kaşesi. | Doç. Dr. Hüseyin Güneş veya H. Alper Yılmaz → doğru; rakam içeren ad → yanlış. |
| BR-EK1-016 | K | Görev unvanı boş değil; bilgisayar/el/kaşe. | Daire Başkanı kaşede → doğru; yok → yanlış. |
| BR-EK1-017 | K | Yetkili e-postası biçimi; yetkili bölümündeki kaşede e-posta varsa boş kabul. | Geçerli e-posta → doğru; boş ve kaşede yok → yanlış. |
| BR-EK1-018 | K | Yetkili telefonu ortak biçim; firma telefonu form/kaşede yazılıysa dahili kabul; kaşe istisnası. | Firma telefonu yazılı + 10116 dahili → doğru; boş ve kaşede yok → yanlış. |
| BR-EK1-019 | H | İmza/Kaşe kutusunda firma veya isim+unvan kaşesi; ıslak; yapıştırılmamış. Üçü birlikte. | Görsel/PDF kriterlerine uygun fixture → doğru; yapıştırılmış veya kaşe yok → yanlış. |
| BR-EK1-020 | H | Yetkili imzası İmza/Kaşe kutusunda (kaşe üstü/yanı olabilir), ıslak, yapıştırılmamış. | Uygun fixture → doğru; ayrı yapıştırılmış imza → yanlış. |
| BR-EK1-021 | K | Öğrenci onay tarihi geçerli, yükleme tarihinden sonra değil; yükleme staj başlangıcından en az 20 gün önce (iş günü değil). | Yükleme 14.07.2026, başlangıç 03.08.2026, onay 14.07 → doğru; yükleme 15.07 → yanlış. |
| BR-EK1-022 | H | Öğrencinin Onayı kutusunda ıslak ve yapıştırılmamış imza. | Uygun fixture → doğru; yapıştırılmış imza fotoğrafı → yanlış. |
| BR-EK1-025 | V | 5 başlık alanı aynı geçerli şablon revizyonuna ait; karışamaz. | No KDYS.FR.0296, ilk yayın 19.03.2025, rev. tarih boş, rev. no 00, sayfa 1/1 → doğru; 01+boş rev. tarih → yanlış. |
| BR-EK1-026 | K | Formda 20 gün; iki tarih arasındaki dahil iş günü tam 20; resmi/dini tatiller hariç; cumartesi E/Evet ise dahil; bahar bütünleme sonrası ve sonraki güz başlangıcından önce. | 03–28.08.2026, cumartesi H → doğru; 20.07–21.08.2026 25 iş günü → yanlış. |

Madde 25 ikinci geçerli şablon: KDYS.FR.0296, ilk yayın 19.03.2025, revizyon tarihi 08.07.2026, revizyon no 01, sayfa 1/1. İlk şablonun boş revizyon tarihi bir hata değildir.

### Takvim referansı (S1 anlık kopyası)
| Yıl | Uygun dönem (dahil) |
|---|---|
| 2023 | 08.07–01.10.2023 |
| 2024 | 15.06–08.09.2024 |
| 2025 | 21.06–21.09.2025 |
| 2026 | 15.07–13.09.2026; 15 Temmuz tatildir |
| 2027 | 03.07.2027 itibarıyla; bitiş PENDING (2027–28 akademik takvimi) |

S1'deki Kurban Bayramı aralıkları: 2023 27.06–01.07, 2024 15.06–19.06, 2025 05.06–09.06, 2026 26.05–30.05, 2027 15.05–19.05. 15 Temmuz/30 Ağustos ile dönem içindeki diğer resmi tatiller takvim referansına işlenir. 28 Ekim yarım günün hesabı, yurt dışı takvim uygulanması, yaz öğretimi ile çakışmanın ayrı bir ret koşulu olup olmadığı, 'Evet' normalizasyonu ve yeni akademik takvimler hoca ile doğrulanmalı. S1'de yaz öğretimi bilgisi listelenmekle birlikte ayrı ret kuralı açıkça yazılmamıştır. Eksik takvimde M26 için sessiz varsayım yapılmaz. Yıl hesaplamasında değerlendirme tarihi kaydedilerek yeniden üretilebilirlik sağlanır.

### Denetim işlem sözleşmesi (P/S3)
- Girdi: document_id, revision_id, belge türü, yükleme tarihi, değerlendirme tarihi, kural paketi ve takvim sürümü; daima gerekli alanların kaynağı (metin, sayfa/region, kaşe, PDF nesnesi).
- Normalize edilmiş extraction çıktısı: alan adı, ham değer, normalize değer, kanıt; okunamaz/boş ayrımı korunur. VLM çıktıları güvenilmeyen girdi olarak şema ve semantik kontrolünden geçirilir.
- Madde kararı: PASS veya FAIL, gerekçe ve kanıt; operasyon durumları NOT_APPLICABLE / NEEDS_REVIEW / ERROR ayrı. S1 ikili değerlendirme talep eder; bu ek durumlar yanlış ikili hüküm üretmemek için operasyonel öneridir, araştırma metriğinde ayrı raporlanır. Kapsam dışı veya başarısız maddeler otomatik PASS sayılmaz.
- Belge türü çelişkisi M0'da FAIL, tutarlı EK-1A EK-1 çalışması dışında. Hoca, M0 FAIL olduğunda diğer maddelerin işlenip işlenmeyeceğini doğrulamalı.
- Kural bağımlılıkları: M26 ← M12/M13 + gün sayısı ve takvim; M18 ← firma telefonu; M21 ← yükleme/staj başlangıcı; H maddelerinde görsel çapraz belge karşılaştırması mevcut yetkili veri kümesiyle sınırlı.

## 5. Önerilen yaşam döngüsü (FSM taslağı, resmi onay değil)
`DRAFT → SUBMITTED → VALIDATING → REVIEW_PENDING → APPROVED → ADMIN_PENDING → ACTIVE → POST_INTERNSHIP_REVIEW → COMPLETED → ARCHIVED`

Alternatif geçişler: VALIDATING hata → REVIEW_PENDING (operasyon hatası kayıtlı); REVIEW_PENDING → REVISION_REQUIRED → SUBMITTED; REVIEW_PENDING → REJECTED; ACTIVE → CHANGE_REQUESTED → yetkili kararıyla ACTIVE; POST_INTERNSHIP_REVIEW → revision/rejection/completion (kurallar T). İptal, itiraz, yeniden açma ve son karar yetkileri T. Her geçiş aktör, guard, zaman, gerekçe ve versiyon ile kaydedilir. Paralel idari aşamalar gerekiyorsa ayrı alt durum makineleri kullanılır. AI bitişi başvuru onayı değildir. İmzalı belge yüklemesi başlı başına gerçek sigorta bildirimi değildir.

## 6. Mantıksal veri varlıkları (P)
User, Role, StudentProfile, Organization, InternshipApplication, ApplicationStatusHistory, DocumentType, TemplateVersion, DocumentRevision, RuleDefinition, RulePackVersion, CalendarVersion, AuditRun, RuleResult, EvidenceReference, CommissionReview, ReferenceLabel, DatasetManifest, EvaluationRun, AuditEvent, Notification. Her ilişki ve erişim politikası sonraki domain/ERD tasarımında doğrulanır. Kural sonucu document revision + rule version + audit run kimliğine bağlıdır. Dosya içeriği ve PII genel logdan ayrılır.

## 7. Fonksiyonel olmayan gereksinimler
| ID | Gereksinim | Durum | Doğrulama |
|---|---|---|---|
| NFR-001 | Yerel inference; belge ve kişisel veri kurum dışına çıkmaz. | C/S1 | Ağ erişimi sınırlandırılmış yerel denetim ve trafik incelemesi. |
| NFR-002 | Tek bilgisayar kurulumu; CPU/GPU seçenekleri araştırılır. | C/S2 | Hedef donanımda gerçek inference ile demo; minimum RAM, süre ve model T; mock ayrı etiketlenir. |
| NFR-003 | Yetki ve kullanıcı izolasyonu. | P | Rol ve nesne düzeyi negatif testler. |
| NFR-004 | Veri erişimi, şifreleme, sır yönetimi ve saklama. | P/T | Seçilen veri politikası, yetkisiz erişim ve log redaksiyon testleri; gerçek veri izin kararı olmadan kullanılmaz. |
| NFR-005 | Güvenli belge işleme. | P | Boyut ve format sınırı (eşikler T); bozuk/şifreli PDF, zararlı içerik, sandbox kaynak sınırı, dosya yolu manipülasyonu testleri. |
| NFR-006 | Model girdisi güven sınırı. | P | PDF içindeki prompt injection metni talimat olarak çalıştırılamaz, modelin harici araç erişimi yok; çıktı doğrulanır. |
| NFR-007 | Tekrarlanabilirlik ve izlenebilirlik. | P | Dosya hash'i, audit run, model/runtime/config, prompt/kural/takvim versiyonları; deterministik kurallar aynı girdiyle aynı sonuç. |
| NFR-008 | Idempotency ve dayanıklılık. | P | Aynı job yeniden denendiğinde mükerrer kayıt/karar oluşmaz; timeout ve worker durması güvenli şekilde raporlanır. |
| NFR-009 | Genişletilebilirlik. | P/S2 | Yeni belge paketi ve validator eklenmesi eski paket testlerini bozmaz; rollback paketi ve geçmiş korunur. |
| NFR-010 | Performans ve kapasite. | P/T | p50/p95 süre, peak RAM, VRAM, belge/saat, hata oranı, kuyruk bekleme; donanımla baseline ölç; kabul eşikleri T. |
| NFR-011 | Kullanılabilirlik ve erişilebilirlik. | P | Türkçe, hata gerekçeleri, klavye erişimi, durum/ilerleme; öğrenci ve komisyon senaryosu testleri. |
| NFR-012 | Operasyonel gözlemlenebilirlik. | P | Job id, aşama süreleri, hata kategorisi, model başarısızlığı; ham PII ve PDF loglanmamalı. |
| NFR-013 | Backup/restore. | P | Demo veri/failover geri yükleme testi; RPO/RTO ve saklama süreleri T. |
| NFR-014 | İnsan denetimi ve belirsizlik. | P | Okunamayan/eksik kanıtlı madde manuel incelemeye; kanıtsız başarı yok. Islak imza göstergeleri kesin özgünlük kanıtı değildir. |

## 8. Dataset ve değerlendirme protokolü
S1: Aynı belgeler iki üye tarafından bağımsız denetlenir ve yalnızca tam uzlaşılan maddeler kıyaslanır; uyuşmazlık yalnız o maddeyi dışlar. S2: bize yalnız ortak sonuç paylaşılacak. Bu iki konuyu uyumlu hale getirmek için üye bazlı karar zorunlu tutulmadan ortak etiket yanında inclusion/exclusion işareti istenir. Bilgi verilmezse 'tam uzlaşı filtreli' iddiası yapılamaz ve üyeler arası metrik hesaplanmaz.

- Gerçek referans yoksa sentetik dataset ile fonksiyonel ve kontrollü test yapılır; gerçek belge genelleme başarısı iddia edilmez.
- Development, synthetic benchmark ve ayrılmış real-world holdout ayrı manifestlerle korunur. Aynı orijinalin revizyonları ve yakın kopyaları splitler arasında bulunmamalı; prompt tuning, final holdout ile yapılmaz.
- Önerilen sınıf: FAIL pozitif (hatalı madde); TP=AI FAIL ve referans FAIL. Accuracy=(TP+TN)/N; Precision=TP/(TP+FP); Recall=TP/(TP+FN); F1=2PR/(P+R). Payda sıfırsa N/A ve destek sayıları raporlanır.
- Madde bazında, mikro/makro ortalama, confusion matrix, örnek sayısı ve dışlanan maddeler; abstention/error sayısı ve coverage = ikili karar verilen / uygun etiketli madde. Yalnız başarılı kararların metriğiyle birlikte kapsam mutlaka sunulur; eksik kararlar ayrı hata/abstention analizinde görünür.
- Cohen's kappa AI ve ortak etiket arasında ek metrik olarak mümkün; iki üye arasındaki kappa bağımsız etiket olmadan mümkün değil.
- Sentetik ve gerçek sonuç, donanım, model versiyonu, quantization, prompt, takvim, kural paketi, inference parametreleri ve süreler ayrı raporlanır. Üretilmiş sahte kimlik fixture'ları gerçek kişilerle ilişkilendirilmez; gerçek belge taklidi resmi işlem amacıyla kullanılmaz.

## 9. Veri politikası — ertelenen karar
| Seçenek | Kullanım | Risk/önkoşul |
|---|---|---|
| A Sentetik | Geliştirme ve kontrollü benchmark | Gerçek dağılımı tam temsil etmez. |
| B Anonimleştirilmiş | İzinli geliştirme | İmza, kimlik checksum, PDF nesneleri değişebilir; anonimlik doğrulanmalı. |
| C İzole gerçek | İzinli final test | Yetkilendirme, erişim, saklama ve ortam izinleri gerekir. |
| D Hibrit | Sentetik geliştirme + izinli izole gerçek test | Öneri; henüz seçilmemiş; dataset yönetimi gerekir. |

Geçici geliştirme önerisi: sentetik fixture ve gerçek PII içermeyen placeholder. Gerçek belge işleme stratejisi, kurumun ilgili yetkileri/prosedürü doğrulanınca seçilir.

## 10. Kabul testi planı
| Test paketi | Gereksinimler | Kapı |
|---|---|---|
| TS-01 | FR-007, 008, 011 + tüm BR-EK1 | 25 kural için pozitif/negatif, boş alan/istisna, sınır/bağımlılık, 23/24 hariç |
| TS-02 | FR-006, 012, 024, 026, 027; NFR-005,006,008 | Bozuk PDF, yanlış tür, şifreli PDF, model timeout, güvensiz belge talimatı, eksik paket ve tekrarlı job |
| TS-03 | FR-001–006, 013–020 | Yetkili başvuru ve revizyon, sonrası değerlendirme, yetkisiz geçiş, history; resmi workflow doğrulaması |
| TS-04 | FR-009,010 | EK-1A ve bütün zorunlu belge paketleri — kaynak yokluğu nedeniyle henüz BLOKELİ |
| TS-05 | FR-021,015; NFR-007,009 | Eski/yeni kural ve takvim sürümü, eksik takvim, rollback/audit |
| TS-06 | FR-022,023,025; NFR-002,010 | Dataset ayrımı, referans dahil/hariç, model performansı, CPU/GPU profili |
| TS-07 | FR-002; NFR-001,003,004,011–014 | Rol izolasyonu, local inference, log güvenliği, erişilebilirlik, restore, operatör incelemesi |

## 11. Açık karar kaydı
| ID | Soru | Sahip adayı | Etkilenen gereksinim |
|---|---|---|---|
| Q-01 | EK-1A ve diğer zorunlu evrak envanteri, şablonları, resmi kriterleri? | Hoca/komisyon | FR-009,010,018 |
| Q-02 | Tam staj sürecinin aktörleri, son teslim tarihleri, durum/itiraz/ret/onay geçişleri? | Hoca/komisyon | FR-001–005,013–020 |
| Q-03 | Ortak etiket formatı ve tam uzlaşı/dışlama bilgisi paylaşılacak mı? | Hoca/komisyon | FR-022,023 |
| Q-04 | 19 örnek belge ve etiketlerin erişimi, kullanım izni, veri saklama? | Hoca/komisyon | FR-025, NFR-004 |
| Q-05 | Hedef bilgisayar RAM/CPU/GPU/OS ve beklenen demo süresi? | Geliştirme ekibi | NFR-002,010 |
| Q-06 | Takvim yarım gün/yurt dışı/yaz öğretimi, M0 çelişki sonrası karar, telefon ve ünvan normalization edge case'leri? | Hoca/komisyon | BR-EK1-000,007,015,018,026 |
| Q-07 | OCR/VLM, framework, DB, storage, queue; ölçüm kriterleri? | Geliştirme ekibi | NFR-002,010 |
| Q-08 | A/B/C/D veri politikası ve izin/retention/audit prosedürleri? | Kullanıcı + yetkili kurum | NFR-004 |
| Q-09 | Teslim tarihi, değerlendirmenin performans eşikleri, zorunlu idari entegrasyonlar? | Hoca | FR-001,016, NFR-010 |

Yeni kaynak geldiğinde her değişiklik için kaynak, doküman sürümü, etkilenen ID, değişim nedeni, test ve migrasyon etkisi kaydedilir. Kaynağı olmayan yeni kurallar CONFIRMED olarak işaretlenmez. Bu SRS henüz uygulama yapılmış veya testler geçmiş anlamına gelmez.
