# Akıllı Staj Süreç Yönetim Sistemi — Project Charter

| Alan | Değer |
|---|---|
| Belge kimliği | CHARTER-001 |
| Sürüm | 0.1.0 |
| Tarih | 26.12.2026 |
| Durum | Çalışma taslağı — komisyon onayı bekleniyor |
| Proje | Staj Süreç Yönetim Projesi / Dönem Ödevi |
| Kurumsal bağlam | Balıkesir Üniversitesi, Mühendislik Fakültesi, Bilgisayar Mühendisliği |
| Eşlik eden belge | 01-SCOPE-AND-REQUIREMENTS.md |

## 1. Amaç ve problem
Staj sürecinin başvuru öncesinden nihai değerlendirme ve arşivlemeye kadar izlenebilir biçimde yönetilmesi; belge kontrollerinin komisyonun tanımladığı kriterlerle tutarlı, açıklanabilir ve yeniden çalıştırılabilir şekilde yapılması. AI, komisyon kararına destek verir; belgenin özgünlüğünü kesin olarak ispatlayan ya da insanın yerini alan bir otorite değildir.

Ölçülecek problemler: manuel belge kontrol yükü, eksik/biçimsel hatalı belgeler, revizyon döngüleri, tarih çakışmaları, karar tutarlılığı ve ilgili değerlendirme süresi. Mevcut süre/hata oranları bilinmediği için nicel iyileşme taahhüt edilmez.

## 2. Kaynaklar ve karar statüleri
- **S1 — COMP:** Hocanın sağladığı denetim_kurallari.html; 17.10.2026, sürüm 1; KDYS.FR.0296 EK-1 yaz stajı; 25 aktif madde. Bu belge diğer staj evrakları için kural kaynağı değildir.
- **S2 — USER:** Kullanıcının 26.12.2026 tarihli 1–7 yanıtları: tüm staj süreci; EK-1A ve diğer belgeler zorunlu; gerçek örnekler bekleniyor, yoksa sentetik örnekler sağlanacak; ortak komisyon sonucu; tek bilgisayar hedefi, CPU/GPU sunucu ihtimali; teknoloji seçimi açık; kişisel veri yöntemi daha sonra seçilecek.
- **S3 — DESIGN:** Bu dokümandaki tasarım önerileri; hocanın şartı olarak okunmamalı.

CONFIRMED: S1/S2'den belirli kapsam veya davranış. PROPOSED: doğrulanması gereken teknik/ürün önerisi. PENDING: açık bilgi ya da karar; uygulamada sessiz varsayım yapılamaz. Bir kapsamın kesin olması, alt akışlarının veya evrak kurallarının kesin olduğu anlamına gelmez.

## 3. Ürün vizyonu ve kapsam sınırları
| Kapsam | Durum | Açıklama |
|---|---|---|
| Başvurudan kapanışa staj yönetimi | CONFIRMED/S2 | Sürecin tamamı dönem ödevi kapsamındadır. |
| EK-1 denetimi | CONFIRMED/S1 | 25 aktif kural, yerel görsel dil modeli, madde bazında gerekçe. |
| EK-1A ve diğer zorunlu evraklar | CONFIRMED/S2 | Formları ve kuralları PENDING; EK-1 ile aynı kuralların uygulanacağı varsayılmaz. |
| Öğrenci/komisyon/yönetim arayüzleri | PROPOSED | Aktör yetkileri ve ekranlar doğrulanacak. |
| Başvuru revizyonu, idari takip, aktif staj, son değerlendirme, arşiv | PROPOSED | Full lifecycle için ürün taslağı; resmi geçişler ve sorumlular henüz bilinmiyor. |
| Harici öğrenci bilgi sistemi, sigorta, e-imza, firma entegrasyonları | PENDING | Erişim, izin ve sözleşmeler doğrulanmadan gerçek entegrasyon yapılmayacak; demo durum takibi kullanılabilir. |
| Akademik benchmark ve ortak karar karşılaştırması | CONFIRMED/S1,S2 | Bağımsız kararlar sağlanmadıkça komisyon üyeleri arası uyum hesaplanamaz. |

Kapsam dışı (ilk sürüm önerisi): AI modelini sıfırdan eğitme, resmi elektronik imza doğrulama servisi yerine geçme, başka kurumlara otomatik veri aktarımı, otomatik sigorta bildirimi, denetlenmemiş belge kurallarına göre kesin onay/ret. Bunlar tüm dönem ödevi kapsamını daraltmaz; gerçek entegrasyon ve ek yetenek kararlarını ayırır.

## 4. Paydaşlar ve sorumluluk önerisi
| Aktör | Muhtemel yetki/sorumluluk | Statü |
|---|---|---|
| Öğrenci | Kendi başvurusu, belge yükleme, revizyonu görme ve düzeltme | PROPOSED |
| Staj komisyonu | Kuralları ve değerlendirme referansını doğrulama; nihai karar | PROPOSED; ortak referans S2 |
| İdari görevli | İdari ve staj/sigorta durum takibi | PENDING |
| Sistem yöneticisi | Yetki ve referans konfigürasyonu, operasyon | PROPOSED |
| Akademik danışman/hoca | Kapsam, kural revizyonu, ödev kabul kriterleri | PROPOSED |
| Geliştirme ekibi | Uygulama, benchmark, test, dokümantasyon | PROPOSED |
| Firma/işveren | Formda yetkili bilgisi; portal erişimi olup olmadığı | PENDING |

## 5. Başarı ve kabul hedefleri
| Hedef | Doğrulama | Hedef durumu |
|---|---|---|
| Kaynak izlenebilirliği | Her 25 aktif EK-1 maddesi bir gereksinim ve pozitif/negatif testle eşleşir; 23 ve 24 aktif değildir. | CONFIRMED kaynak + PROPOSED test yöntemi |
| Yerel işleme | Örnek PDF yüklemeden rapora, dış modele veri göndermeden çalışır; ağ ve log incelemesi. | CONFIRMED |
| Yaşam döngüsü | Başvuru, belge, revizyon, komisyon kararı ve kapanış demo akışı; EK-1A/diğer evrak kuralları temin edilmeden tam kabul yoktur. | CONFIRMED kapsam, PROPOSED demo |
| Uzmanla kıyas | Ortak etiketler üzerinde madde bazlı rapor; insan uyumsuzlukları varsa kapsam dışında. Sentetik/gerçek ayrı. | CONFIRMED |
| Donanım | Tek hedef bilgisayarda kurulum, belgelerin başarıyla işlenmesi; CPU/GPU benchmark. | CONFIRMED hedef; süre/RAM eşiği PENDING |
| Güvenlik | İzinsiz erişim, hassas veri loglama ve harici gönderim testleri. | PROPOSED; yerellik CONFIRMED |

Doğruluk, latency, throughput, bellek, erişilebilirlik ve test kapsamı için sayısal hedefler baseline ölçümü ve hoca beklentisiyle belirlenecektir. Sahte garanti verilmez.

## 6. Teknik yön ve alternatifler (öneri, kilitli karar değil)
- Modular monolith + arka plan denetim işçisi: tek bilgisayarda kurulum ve domain izolasyonu için ilk aday. Alternatif microservices: bağımsız ölçekleme ancak ek operasyon; ilk fazda gerekçesiz kullanılmayacak. Yük/ekip ölçümleriyle yeniden değerlendirilir.
- Hybrid extraction + deterministic validators + local VLM + PDF incelemesi: S1 karar tiplerini korur; salt LLM yaklaşımı deterministik kuralları güvenilmez hale getirebilir. Model sağlayıcı arayüzü, yapılandırılmış çıktı doğrulaması, başarısızlık ve insan eskalasyonu önerilir.
- Kural ve şablon sürümleme; yeni kurallar için mevcut sonuçları bozmayan ekleme/migrasyon; eski denetim kayıtları değişmez. Yürütülebilir validator kodu test edilir, kullanıcıdan gelen rastgele kod çalıştırılmaz.
- Veritabanı, framework, OCR/VLM modeli, runtime, kuyruk ve dosya deposu seçimi henüz yapılmadı. CPU/GPU profilleri ve demo donanımı benchmark ile seçilecek.

## 7. Teslimat kapıları (takvim içermeyen yol haritası)
| Kapı | Teslimat | Çıkış koşulu |
|---|---|---|
| G0 — Gereksinim | Charter + SRS, kaynak matrisi | Açık konular ve kaynak önceliği görünür; kullanıcı incelemesi |
| G1 — Domain ve teknik tasarım | Yaşam döngüsü FSM, ERD, API, ADR, tehdit modeli | Resmi akış belirsizlikleri açık; teknoloji benchmark planı |
| G2 — EK-1 vertical slice | Yerel ingestion, extraction, 25 kural, karar raporu | Pozitif/negatif fixture ve uçtan uca demo |
| G3 — Full lifecycle | Başvuru, komisyon, revizyon, kapanış; EK-1A ve diğer zorunlu belgeler | Gerçek kurallar ve resmi iş akışları temin edilip kabul testleri geçilir |
| G4 — Evaluation | Ayrı sentetik ve gerçek test raporu, hata analizi | Referans etiket, provenance ve kapsam dışı örnekler kayıtlı |
| G5 — Teslim | Tek bilgisayar kurulumu, demo senaryoları, teknik rapor | Kurulum tekrarı, kritik fonksiyon ve güvenlik testleri; hoca ölçütleri |

G2 tek başına dönem ödevi bitişi değildir. G3 için ek belge kuralları kritik bağımlılıktır.

## 8. Riskler ve eskalasyon
| Risk | Etki | Önlem ve tetikleyici |
|---|---|---|
| EK-1A/diğer formların gecikmesi | Yüksek | Şablon kayıt altyapısı; kuralsız belgeye kesin sonuç yok; G3 öncesi hocaya eskale. |
| Orijinal PDF veya ortak etiket yokluğu | Yüksek | Sentetik fixture; gerçek performans iddiası yok; veri talebi. |
| Komisyon uzlaşma bilgisinin eksikliği | Yüksek | Ortak etiketi kaydet, uzlaşma filtresinin uygulanabilirliğini açıkça raporla. |
| CPU üzerinde VLM yavaş/yetersiz | Yüksek | Küçük model/quantization benchmark; kuyruk ve insan değerlendirmesi; gerektiğinde GPU. |
| İmza/kaşe yanlış güven | Yüksek | Görsel/PDF göstergelerini kanıtla, şüpheli örnekleri komisyona ilet; özgünlük garantisi yok. |
| Kişisel veri açığa çıkması | Yüksek | Gerçek belge kullanımı izin/strateji kararı olmadan başlamaz; sentetik geliştirme, erişim/log denetimi. |
| Akademik takvim/kurallar değişir | Yüksek | Versiyonlu referans ve kural paketi; eksik takvimle kesin karar verme. |
| Dönem süresinin aşılması | Yüksek | Önce vertical slice; bütün zorunlu belgelerin kurallarını erken talep et; opsiyonel entegrasyonları ayır. |

## 9. Onay ve açık kararlar
- Kullanıcıdan: Charter/SRS kapsam onayı, hedef demo bilgisayar özellikleri, dönem teslim tarihleri, ekip ve sorumluluklar.
- Hocadan: örnek formlar/PDF, tüm zorunlu belgeler ve kuralları, resmi aktörler/durumlar, ortak karar formatı ve dışlanan maddeler, nihaî değerlendirme ve teslim koşulları.
- Geliştirmede: sentetik/anonim/izole gerçek/hibrit veri politikası; saklama ve erişim; ölçüme dayalı stack/model seçimi.
- Bu taslak kurumsal yetki veya onay belgesi değildir; değişiklikler kaynak, gerekçe, etkilenen ID ve sürüm ile kaydedilir.
