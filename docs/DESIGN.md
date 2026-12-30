# DESIGN.md - Kampüs Rotası Tasarım Sistemi

> **Proje:** Akıllı Staj Süreç Yönetim Sistemi / Dönem Ödevi  
> **Sürüm:** 1.0 | **Tarih:** 30.12.2026  
> **Durum:** Kullanıcıyla seçilmiş tasarım yönü + uygulama önerileri. Resmi kurum iş kuralı, tamamlanmış ürün veya erişilebilirlik sertifikası değildir.

## 1. Agent için başlangıç sözleşmesi

Bu belge UI/UX ve görsel ürün tasarımı için yol gösterir. Önce repo kökündeki `AGENTS.md`, `docs/AGENT_BEHAVIOR_AND_ENGINEERING_STANDARDS.md`, `docs/00`-`08` ve mevcut frontend kodunu oku. Bu dosyanın kullanıcı deneyimi kararları, doğrulanmış S1 kurallarını veya kullanıcının güncel talimatını geçersiz kılmaz. Resmi akışlar, roller, EK-1A ve diğer belgelerin kuralları netleşmemişse uydurma.

1. Mevcut `git status`, branch/worktree, frontend stack, routes, bileşenler, token'lar, Motion sürümü ve diğer agent'ların değişikliklerini incele. Çakışan alanları raporla; kullanıcı çalışmalarını koru.
2. İlk olarak üç temsilî ekran ve yeniden kullanılabilir bileşenleri küçük dilimler halinde uygula. Mevcut mimariyi koru; gereksiz UI framework veya dependency kurma.
3. İki referans DESIGN dosyası ve kullanıcı tarafından sağlanan Bencho kodları erişilebiliyorsa tasarım referansı olarak incele; projede yoksa varmış gibi davranma. Kod/lisansı doğrulamadan üçüncü taraf bileşen kopyalama.
4. Backend erişimi yoksa açık `demo/mock` verisi ve boş/hata durumları kullan. Gerçek öğrenci, kurum, PDF, komisyon kararı veya kişisel veri üretme/commit etme.
5. Kullanıcı seçimine ait kararları `ONAYLI`, teknik ayrıntı önerilerini `ADAY`, henüz karara bağlanmayanları `AÇIK` olarak ele al. Referans ürünlerin görünümünü birebir kopyalama; kendine özgü ürün kimliği üret.
6. Bütün buton ve kontroller belirtilen davranışı gerçekten sağlamalı. İşlev hazır değilse yanıltıcı başarı göstermeden durumu açıkça belirt.

## 2. Ürün ve tasarım karakteri

**Kampüs Rotası**, ürünün kesin adı değil, çalışma konseptidir. Ürün, staj sürecinde öğrenciye yol gösterir; komisyona belgeyi ve AI denetim kanıtlarını inceleme alanı sunar; yöneticiye yetkisi dahilindeki yapılandırma ve izlemeyi sağlar. AI önerisi ile komisyonun ortak kararı ayrı varlıklardır.

**ONAYLI görsel yön:** çağdaş kampüs afişi + teknik çizim / rota + grafik tasarım özeni. Anahtar kavramlar: akademik, grafik, net, hareketli, güvenilir.

- Geometrik şekiller, rota çizgileri, noktalar/düğümler ve belge katmanları.
- Editoryal başlıklar, boşluk, güçlü grid, kontrollü asimetri.
- Bir üniversite tasarım atölyesinin dijital ürünü gibi karakterli; resmi işlem kullanımında ciddi ve açık.
- Kamusal eski otomasyon görünümü, jenerik AI gradientleri, mor/mürdüm ağırlığı, anlamsız etiketler, rastgele dekoratif sayılar, aynı kartların tekrarından kaçın.
- Her panel tek marka dili; detay seviyesi ve yoğunluğu rol/görev bazında farklı.
- Temel UI yalnız şekil/renk ile anlam taşımamalı; gerekli metin ve ikon açık olmalı.

## 3. Rol bazlı hibrit

| Rol | Karakter | Yoğunluk | Öncelik |
|---|---|---|---|
| Öğrenci | katmanlı grafik, sıcak ama profesyonel | ferah | aşama, sıradaki iş, belge durumları |
| Komisyon | hassas teknik, daha az dekorasyon | dengeli/kompakt | PDF, kural bulgusu, kanıt, ortak karar |
| Yönetici | hassas teknik, yapısal | dengeli/kompakt | yetkiye uygun bilgi, tablolar, yönetim işlemleri |

Aynı token ve component'lar, görsel yoğunluk varyantlarıyla uygulanır. İdari yetki matrisi bilinmiyorsa yetki ve mevcut API'yi doğrula; frontend rol görünümü backend authorization değildir.

## 4. Renk sistemi

### 4.1 Kullanıcı tarafından seçilen yön

> **Not:** Aşağıdaki tablo 2026-12-30'a kadar geçerli olan paletti. Yürürlükteki palet §4.1.2'dedir; bu tablo karar geçmişi olarak durur ve `data-theme="campus-neon"` ile hâlâ seçilebilir.

| Token adayı | HEX | Rol |
|---|---|---|
| `brand-ink` | `#304B73` | ana kimlik, güçlü başlık ve navigasyon |
| `brand-cobalt` | `#315CCC` | seçili durum, bağlantı ve etkileşim vurgusu |
| `brand-acid` | `#DDFF33` | küçük grafik vurgu; otomatik uyarı rengi değil (bkz. 4.1.1) |
| `brand-deep-teal` | `#0B5074` | ilişkili yardımcı koyu ton |
| `brand-slate` | `#3A4D5E` | ilişkili nötr koyu ton |
| `surface-canvas` | `#F5F2E9` | sıcak açık ana zemin |
| `text-primary` | `#202B3B` | gövde metni / koyu mürekkep |

#### 4.1.1 Neon revizyonu (2026-12-30, kullanıcı talebi)

Kullanıcı daha neon bir görünüm istedi. Palet kimliği (lacivert / kobalt / asit / teal) korunarak yalnızca **asit sarısı parlatıldı** ve koyu zemine özel iki neon vurgu eklendi. Karar ölçüme dayanır, göz kararına değil — WCAG 2.1 kontrast oranları:

| Renk | krem `#F5F2E9` | mürekkep `#263A5A` | koyu teal `#0B5074` |
|---|---|---|---|
| `brand-acid` eski `#D7E75E` | 1.21 | 8.44 | 6.41 |
| `brand-acid` **yeni** `#DDFF33` | 1.02 | **10.04** | **7.63** |
| `brand-cyan` **yeni** `#2FE3D4` | 1.44 | 7.12 | 5.41 |
| `brand-cobalt-neon` **yeni** `#3A6BFF` | 3.97 | 2.58 | 1.96 |
| `brand-cobalt` (değişmedi) `#315CCC` | **5.31** | 1.93 | 1.46 |

Bundan çıkan kurallar:

- `brand-cobalt` **değiştirilmedi**. Neon mavisi krem zeminde 5.31 → 3.97'ye düşüyor ve AA eşiğini (4.5) geçemiyor; açık zemindeki metin ve küçük etiketler bu yüzden eski kobaltta kalır.
- `brand-cyan` ve `brand-cobalt-neon` **yalnızca koyu zeminde** kullanılır; krem üzerinde metin olarak kullanılmaz.
- Asit zemini üzerindeki koyu metin ölçülerek **iyileşti** (`text-primary` 10.53 → 12.53; `brand-ink` 6.51 → 7.74).
- Parıltı (`--glow-*`) yalnızca dekoratiftir: hiçbir durum bilgisi parıltıya bağlanmaz, metin etiketi her zaman yanındadır (§9.2).

#### 4.1.2 Yürürlükteki palet: Grafit & Zümrüt (2026-12-30, kullanıcı seçimi)

Kullanıcıya üç modern palet seçeneği ölçülmüş kontrastlarıyla sunuldu; **Grafit & Zümrüt** seçildi ve varsayılan oldu.

| Token | HEX | Rol |
|---|---|---|
| `brand-ink` | `#15191C` | ana kimlik, koyu yüzey, navigasyon |
| `brand-cobalt` | `#0F766E` | seçili durum, bağlantı, etkileşim vurgusu |
| `brand-acid` | `#34E39B` | küçük grafik vurgu; otomatik uyarı rengi **değil** |
| `brand-deep-teal` | `#10302C` | ilişkili yardımcı koyu ton |
| `brand-slate` | `#3A4247` | ilişkili nötr koyu ton |
| `surface-canvas` | `#F4F5F3` | soğuk açık ana zemin |
| `surface-raised` | `#FFFFFF` | kart / panel |
| `text-primary` | `#14181B` | gövde metni |
| `text-secondary` | `#49535A` | ikincil metin |
| `text-muted` | `#677178` | etiket / ipucu |

Ölçülen WCAG 2.1 oranları:

| Eşleşme | Oran |
|---|---|
| gövde metni / zemin | **16.32** |
| ikincil metin / zemin | **7.20** |
| silik metin / zemin | **4.56** |
| etkileşim rengi / zemin | **5.00** |
| etkileşim rengi / kart | **5.47** |
| koyu zemin metni | **16.01** |
| vurgu / koyu zemin | **10.61** |
| koyu metin / vurgu zemini | **10.72** |

Bu geçişle birlikte yapılan iki düzeltme:

- `sem-warning` `#A66A08` → `#9D6407`. Eski palette zemin üzerinde **4.00** ile yalnızca büyük metin eşiğini geçiyordu; artık **4.51** (zemin) ve **4.93** (kart) ile AA normal metin eşiğini geçiyor.
- Cam katman dolguları (`--glass-*`) rgba olarak sabitlenmişti ve palet değişince eski renkte kalıyordu; artık `color-mix` ile `--surface-raised` ve `--surface-ink` token'larından türüyor.

Diğer seçenekler `frontend/src/styles/themes.css` içinde durur ve `data-theme` ile açılır: `amber-night` (Gece & Amber), `ink-coral` (Mürekkep & Mercan), `campus-neon` (önceki varsayılan). Tema blokları **yalnızca renk** token'larını değiştirir; ölçü, boşluk, tipografi ve bileşen davranışı aynı kalır.

HEX'ler ilk palet adaylarıdır; tasarım uygulamasında rol bazlı her eşleşmeyi ölç. Asit sarısını seyrek kullan; tek başına semantik hata/uyarı anlamı yükleme. Success/error/warning/info/neutral renkleri marka paletinden ayrı semantik token olarak tanımlanır. Durumlar renk + metin + uygun ikon ile sunulur.

### 4.2 Pisagor ilişkisi: tekrarlanabilir kaynak

Önceki çalışmada `#304B73` standart sRGB'den OKLab'a dönüştürüldü: yaklaşık `L=0.41077083, a=-0.01557282, b=-0.07354396`. Sabit L ile kromatik eksenlerde:

- P0 = `(a, b)` ana renk.
- P1 = `(a - 0.03, b)` → yaklaşık `#0B5074`.
- P2 = `(a, b + 0.04)` → yaklaşık `#3A4D5E`.
- `distance(P1,P2) = sqrt(0.03² + 0.04²) = 0.05`; böylece 3:4:5 dik üçgeni.

Yuvarlama ve renk dönüşüm metodu sonuçları etkileyebilir. Kobalt/asit sarısı bu üçgenden hesaplanmış değildir; ayrı seçilmiş vurgu adaylarıdır. Ek geometri uygulanırsa koordinat, renk uzayı, gamut ve yuvarlama metodunu kaydet; matematiği erişilebilirlik veya estetik garantisi sayma.

Ön hesaplanan normal metin örnekleri: `#304B73 / #F5F2E9 ≈ 7.88:1`; `#315CCC / #F5F2E9 ≈ 5.31:1`; `#202B3B / #D7E75E ≈ 10.53:1`. Bunlar tüm UI uyumunu kanıtlamaz. Tüm metin, yüzey, disabled hariç ilgili kontroller, odak ve durum kombinasyonlarını hedef standarda göre ayrı test et.

### 4.3 Oran ve tema

ADAY: nötr yüzeyler çoğunlukta, mürekkep ikincil, kobalt ve asit sarısı kontrollü vurgu. Bu bir zorunlu sayısal oran değil; görsel ağırlık rehberidir. Açık tema ilk yön. Koyu tema AÇIK; kullanıcı seçmeden ürün geneline zorunlu kılma.

## 5. Tipografi ve ölçek

**ONAYLI:** Manrope display/başlık, IBM Plex Sans arayüz/metin/tablo. Fontların Türkçe `Ç Ğ İ Ö Ş Ü ı`, rakam, gerekli ağırlık ve lisanslarını doğrula; uygun ve lisanslı dosyaları yerel sun. İnference/gerçek belge işleme ortamı için üçüncü taraf CDN'e zorunlu bağımlılık yaratma.

ADAY ölçek; responsive prototipte doğrula:

| Token | Boyut | Rol |
|---|---|---|
| `display-lg` | 40-48px | öğrenci ana başlık |
| `heading-lg` | 30-36px | panel başlık |
| `heading-md` | 22-26px | bölüm |
| `heading-sm` | 18-20px | kart |
| `body-lg` | 16-18px | ana açıklama |
| `body-md` | 14-16px | form/tablo/metin |
| `label` | 13-14px | etiket/ikincil bilgi |

Manrope büyük başlıklarda karakter verir; veri/formlarda IBM Plex Sans, uygun satır yüksekliği ve sayısal hizalama kullan. Görev kritik metinleri okunamayacak kadar küçültme. Kullanıcı font büyütmesinde kırılma/taşmayı kontrol et.

## 6. Layout, spacing ve yüzeyler

ADAY 4px ölçeği: `4, 8, 12, 16, 24, 32, 48px`. Radius adayları: `6, 10, 14, 20px` ve yalnız gerekli kapsüllerde `999px`. Her yeri tek tip kapsül veya kalın siyah çerçeve ile doldurma.

- Öğrencide rota ve birincil görevi vurgulayan asimetrik fakat hizalı kompozisyon.
- Komisyonda PDF ve sonuç paneline geniş alan; veri görevlerinde afişten çok okuma kolaylığı.
- Yöneticide grid, taranabilir tablo, açık durum ve yetkiye uygun özet.
- Katmanlı yüzey ve gölge 3D hissi sağlar; güçlü siyah gölge, aşırı blur veya düşük kontrastla okunurluğu bozma.
- Ana eylem hiyerarşisini koru; gölgeleri yalnız derinlik ve etkileşim ilişkisine hizmet edecek şekilde kullan.

## 7. Ekran bilgi mimarisi

### 7.1 Öğrenci - Genel Bakış

Birinci sorular: süreçte neredeyim, şimdi ne yapmalıyım, belgelerim ne durumda?

- Ürün kabuğu, rol adı ve uygun navigasyon.
- Manrope başlıklı karşılama: gerekli, kısa ve gerçek duruma dayalı.
- Staj rotası: aşamalar veriyle belirlenir; bilinmeyen aşamaya sahte progress atama.
- `Şimdi ne yapmalıyım?`: en önemli ve yapılabilir sonraki işlem.
- Belge kartları: durum + son işlem + geçerli eylem; tüm belgeler için erişilebilir liste.
- Son hareketler: kullanıcı için anlamlı, kısıtlı kayıt.
- Mobil: dar ekrana uygun navigasyon, rota düzeni ve erişilebilir dosya seçimi.

### 7.2 Komisyon - Belge İnceleme

- Başvuru bağlamı ve aktif document revision.
- PDF alanı ile madde sonuçları masaüstünde birlikte; dar ekranda uyarlanabilir paneller.
- S1 kural sonucu ve gerekçesi; PASS, FAIL, NEEDS_REVIEW, ERROR, NOT_EVALUATED gibi durumları ayırt et.
- Seçili maddenin kanıtı varsa doğru sayfa/bölge vurgula; kanıt yoksa yok olarak bildir.
- Görüntülenen revision ile kural sonucu aynı kayda ait olmalı.
- AI bulgusu ve komisyonun **ortak** değerlendirmesi ayrı alanlar; yalnız ortak sonuç verildiğinden bağımsız üyelerin oyunu varsayma.
- Yetki veya geçiş doğrulanmamışsa karar ekranı öneri/mock olarak açıkça belirtilir.

### 7.3 Yönetici - Genel Bakış

- Gerçek ve yetkili kaynaklara bağlı özet ve tablolar; verisiz durumda anlamlı empty state.
- Stacked bars: dönem ve kategori tanımları mevcut backend/raporlama sözleşmesine göre belirlenir.
- Kullanıcı/rol, belge türü, kural/takvim ve sistem ekranları adaydır; yetkiler doğrulanmadan kesinleştirme.
- Kritik yayınlama/rol değişikliği/kalıcı işlemlerde etkisi açık ve sunucu sonucuna dayalı geri bildirim.

## 8. Bileşen sistemi ve durumlar

| Bileşen | Varyantlar / zorunlu durumlar |
|---|---|
| AppShell / Navigation | role-based görünüm, aktif route, görünür rol; mobil menü; backend authorization ayrı |
| Button | primary / secondary / ghost / destructive; hover, pressed, focus, disabled, loading, error |
| Rota gönderme kontrolü | özgün çizgi/düğüm; ready, sending, success/error; sonucu sunucu belirler |
| Input / form | label, hint, empty, filled, focus, valid/invalid, disabled; validation doğru zamanda |
| StatusBadge | success/error/warning/info/neutral; metin + ikon + renk |
| Card | bilgi, öne çıkan işlem, belge; yalnız tıklanabilir kartta interaktif hover |
| DocumentStack | belge türleri; sürükleme yanı sıra önceki/sonraki ve klavye; liste alternatifi |
| TaskStack | süreç bilgilendirme; kritik bilgi destenin arkasına saklanmaz |
| VersionStack | aktif/geçmiş sürüm, tarih, ilişkili audit; güncel sürüm açık |
| Table | arama, sıralama, filtre, column visibility uygun olduğunda; sticky header/columns, selection, URL sync |
| Upload | buton + drag/drop, preview, progressing/success/error; dosya yükleme ≠ AI/komisyon onayı |
| SidePanel / Dialog | aç/kapa, semantic heading, focus yönetimi, escape ve focus return |
| StackedBars | veri semantiği/etiket, dönem, tooltip + keyboard + erişilebilir tablo alternatifi |
| Skeleton / EmptyState | yükleme / içerik yok / filtre sonucu yok / hata / yetki yok ayrı |
| Toast / Undo | gerçek işlem sonucu; yalnız gerçekten desteklenen geri alma |
| RouteLine / RouteNode | süreç verisine dayalı; metin + durum, yatay/dikey, reduced motion |

Tekrarlı sahte kontroller oluşturma. Kaydırma, sıralama, filtre ve seçim gerçekten çalışmalı; aksi yalnız statik maket olarak açıkça belirtilmeli. İlgili bulk action'lar kapsam/yetki doğrulanmadan uygulanmaz. URL durumuna kişisel veri koyma.

## 9. 20 UI/UX standardı - uygulanabilir kontrol listesi

1. Role uygun dinamik navigation ve backend object-level authorization.
2. Görünür rol bağlamı; renk tek gösterge değil.
3. Progressive disclosure; önemli işlem gizlenmez.
4. Bağlamsal primary/secondary/destructive eylem hiyerarşisi.
5. Akıllı tablo; arama, filtre, sıralama, erişilebilir sütun tercihleri.
6. Bulk selection ve yalnız yetkili/geçerli bulk action; kısmi hata açıklanır.
7. Uzun listelerde sticky header ve gerçekten faydalı sticky sütun; küçük ekranda içerik kapatmaz.
8. Semantik rozet; metin/ikon/renk birlikte.
9. Inline validation; gerçek kural, anlaşılır mesaj, uygun zamanlama.
10. Auto-save `unsaved/saving/saved/error`; sunucu onayı olmadan saved değil.
11. Drag/drop + seçme butonu, preview, tür/boyut hata durumu; gerçek veri server'da doğrulanır.
12. Skeleton görünümü; loading ve sonuç ayrılır.
13. Empty state: neden boş ve uygunsa sonraki eylem.
14. Undo yalnız desteklenen işlemlerde, yıkıcı işlemde uygun confirmation.
15. Design tokens, component consistency, varyant ve durum dokümantasyonu.
16. Filtre/sayfalama için gerektiğinde URL state sync, kişisel veri sızdırmadan.
17. Optimistic UI yalnız geri alınabilir/düşük riskli işlerde; kritik karar sunucu sonucu gelmeden kesinleşmez.
18. WCAG AA hedefi: renk, metin, odak ve ilgili kriterler test edilir; test edilmemiş uyum iddia edilmez.
19. Klavye navigasyonu, odak sırası, modal focus trap/return, görünür focus.
20. Responsive/adaptive öğrenci, komisyon, yönetici ekranları; zoom ve yatay taşma testleri.

## 10. Hareket ve 3D derinlik

**ONAYLI tercih:** Motion / Framer Motion ile fizik hissi, 3D derinlik, katmanlı gölge ve anlamlı etkileşim. Mevcut projede kullanılan paket/sürümü önce kontrol et. Kullanıcının istediği teknik tercihi değiştirmen gerekirse sebep ve alternatif belirt. Performansı ölçmeden en hızlı/en iyi iddiasında bulunma.

ADAY başlangıç motion token'ları: instant `100ms`, fast `160ms`, base `220ms`, expressive `400ms`; gerçek testle ayarla. Kullanıcı beklentisi canlı bir arayüzdür; her öğeyi aynı oranda sallama. Öğrenci paneli daha karakterli, diğer ikisi daha sakin.

- Card: hafif kaldırma, perspektif ve katmanlı gölge; yalnız etkileşimliyse hover.
- Button: hover, pressed, focus, loading; başarı sunucu yanıtına bağlı.
- Navigasyon: aktif rota noktası kısa hareket; focus aktif durumdan ayrı.
- Route: durum değişiminde çizgi/düğüm, sürekli gereksiz hareket yok.
- CardSwap: fiziksel ve katmanlı; otomatik döngü kapalı, keyboard/önceki-sonraki.
- Stacked bars: gerçek veri değişiminde geçiş, seçili sütun ve tooltip; okunabilir tablo karşılığı.
- PDF ve kural paneli: seçili madde/kanıt bağı; belge içeriğini örten dekoratif hareket yok.
- Form, upload, save, toast: gerçek olay/durum temelli net geri bildirim.
- Öğrenci başlığında sınırlı animated gradient text (ink/cobalt/teal); tüm karelerde contrast test, reduced motion için sabit renk. Her metinde gradient yok.
- Scroll kenarında progressive blur yalnız kritik metin/kontrol/odak örtülmeden; desteğe/performance'a göre sade fallback.
- Özgün rota temalı gönder butonu; başkasına ait ayırt edilemez tasarımı yeniden üretme.

Animasyon prensipleri: squash/stretch, anticipation, staging, pose-to-pose, follow-through, ease-in/out, arc, secondary motion, timing, gerektiğinde abartı, katman/derinlik, appeal. İşlev ve bağlama uygun olanı seç; pahalı sürekli hareketler yerine transform/opacity gibi uygulanabilir seçenekleri ölçerek kullan. `prefers-reduced-motion: reduce` ile animasyonları azalt veya kaldır; veri/işlev kaybı yaşatma. Hover olmayan dokunmatik ve klavye ortamında eşdeğer erişim.

## 11. Referans kullanımı ve sınırlar

- Kullanıcının sağladığı iki referans: Dala (`DESIGN.md`) ve Linear (`DESIGN (1).md`) - güçlü tipografi/boşluk ve hassas çalışma alanı olarak yorumla. Bunlar dış referans; kendi marka, renk, içerik veya arayüzlerini birebir kopyalama. İki dosya projede farklı adlarla tutulmalı; bu `DESIGN.md` ile karıştırma.
- Bencho Card Swap ve Stacked Bars: kullanıcı tarafından verilen kaynaklar varsa proje token ve erişilebilirlik ihtiyaçlarına uyarla, kod içindeki anlamlı açıklamaları ve uygun lisans bildirimlerini koru. Stacked Bars'ın verilen örneği Motion dependency'si ve örnek veri kullanır; gerçek metrik yerine geçmez.
- Magic UI Animated Gradient Text ve Progressive Blur: verilen kod örnekleri fikir ve uyarlama kaynağıdır; mevcut framework/styling ile uyumu, lisansı, kontrastı ve davranışı doğrula. Gradient örneğinde `speed` değişkeni arka plan genişliğiyle ilişkili; doğrudan süre sanma. Progressive Blur örneğinde `children` tanımlı ancak render edilmiyor; API'yi kullanmadan düzelt/uyarla.
- Scrolltide send-button: yalnızca eyleme hazır olma fikrinden yararlan; özel görünüm/kodu/efekti birebir veya ayırt edilemeyecek biçimde yeniden üretme. Kullanıcıya ait/izinli başka varlık verilirse kapsamını doğrula.
- HorizonX, Libraries.dev, Bencho, BoardUI: örnek ve fikir kaynakları; belirli UI kitini kurma, lisans veya ödeme koşullarını önceden varsayma. İhtiyaç varsa lisans/uyumluluk ve kullanıcı tercihini değerlendir.

## 12. Durum yönetimi, içerik ve güvenlik

- UI metinleri Türkçe, açık ve eylem odaklı; proje i18n sözleşmesi varsa kullan. Teknik identifier ve code İngilizce.
- Belge yükleme, AI denetimi ve komisyon kararı birbirinden ayrı durumlar.
- Gerçek backend yoksa “demo / örnek” açık; sonuçları local UI state olarak kaydetmek gerçek sunucu kaydı değildir.
- MISSING ve UNREADABLE farklı; AI ERROR veya NEEDS_REVIEW otomatik PASS/FAIL ya da komisyon onayı değil.
- Kişisel bilgi, gerçek PDF, imza, özel evidence veya gerçek kayıtları mock, screenshot, log veya harici agent'a taşıma.
- Loading/empty/error/offline/permission denied/partial durumlarını tasarla.
- Rol göstergesi yönlendirmedir; backend uygun kullanıcı + kaynak düzeyinde yetkilendirme uygular.

## 13. Test ve kabul

Örnek kontrol matrisi, testler yürütülmedikçe tamamlanmış sayılmaz:

- [ ] Üç panelde ortak token ve rol bağlamı korunuyor; kullanıcı görevi önde.
- [ ] Öğrenci rotası ve sonraki adım gerçek/mock kaynağa bağlı ve açık işaretli.
- [ ] Komisyon: seçili belge sürümü, AI sonucu, kanıt ve ortak karar ayrımı doğru.
- [ ] Yönetici: yetkiye uygun bilgi, boş durum ve örnek değerlerin açık ayrımı.
- [ ] 20 UX standardının ilgili ekranlarda kapsamı ve eksikleri raporlandı.
- [ ] Klavye, görünür focus, modal focus return, drag alternatifi test edildi.
- [ ] Reduced motion, mobil/dar ekran, zoom ve yatay taşma kontrol edildi.
- [ ] Kritik renk çiftleri ve semantik durumlar uygun kontrastla test edildi.
- [ ] Upload, error, autosave, loading, empty ve gerçek sonuç durumları doğru.
- [ ] Motion kaynak bütçesi / düşük kapasiteli cihaz davranışı ölçüldü; ölçülmeyen alanlar belirtildi.
- [ ] Mock/gerçek veri ayrımı, PII ve yetki sınırları korundu.
- [ ] Lint/typecheck/unit ve mümkünse tarayıcı etkileşim testleri gerçekten çalıştırıldı.
- [ ] Üçüncü taraf kod/font lisansları ve ilgili bildirimi kontrol edildi.

## 14. Coding-agent uygulama sırası ve handoff

1. Repo keşfi; mevcut agent işlerine ve ayrı branch/worktree sınırlarına saygı.
2. Mevcut token/bileşenleri yeniden kullan, eksikleri minimal ekle; font ve renk kaynaklarını belgele.
3. Ortak shell, navigasyon, tipografi, buton, kart ve semantik durumları uygula.
4. Öğrenci genel bakış, komisyon belge inceleme, yönetici genel bakış için birer temsilî ekranı entegre et.
5. Üç Card Swap varyantı, rota, dosya, form, tablo, grafik ve hareket sistemini görev kapsamında ve gerçek bağlantı durumunu açıklayarak dilimlendir.
6. Responsive/a11y/reduced-motion ve testleri çalıştır; yetkiler, gerçek içerik, API ve kural belirsizliklerini açıkla.
7. Handoff: değişen dosyalar; gerçek komut/test sonuçları; backend/agent ile sözleşme; mock kalanlar; referans/lisans; risk ve sonraki dar görev. Kullanıcı yetkilendirmeden push/merge/destructive işlem yok.

## 15. Açık kararlar

- Nihai ürün adı/logo; dark theme; kesin semantik HEX ve kontrast doğrulaması.
- Hangi gerçek sayfalar, rol yetkileri, resmi belge listesi, komisyon işlem geçişleri.
- Gerçek API bağlama ve grafikte ölçülecek metriklerin tanımı.
- Mevcut repo/framework/Motion sürümü; Bencho ve diğer varlıkların fiilen uygunluğu.
- Öğrenci/komisyon/yönetici ekranlarının kullanıcının geri bildirimiyle son görsel onayı.

Bu belge mevcut bir frontend uygulamasının bütün gereksinimleri tamamladığı veya testlerin çalıştığı iddiasını taşımaz. Kullanıcının yeni referansları geldikçe bu sözleşme sürümlenerek güncellenebilir.
