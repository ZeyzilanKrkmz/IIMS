# ADR-0006 - Q-02: Yetkilendirme kapsami (atanmis okuma) ve komisyon karar yetki modeli

| Alan | Değer |
|---|---|
| Durum | Katman 1 ACCEPTED (2027-01-01, teknik iskele uygulandi, DEMO). Katman 2 (resmi politika) PROPOSED - kurucu/yetki otoritesi karari BEKLIYOR. |
| Tarih | 2027-01-01 |
| Karar sahibi | Resmi rol/atama/karar mekanizmasi: KURUCU. Teknik iskele (Katman 1): kullanici onayi ile. |
| İlgili kaynaklar | docs/04 §2 (rol/permission + erisim matrisi, satir "Atanmis"), §4 (G-01/G-08/G-09), §6 (TR-07/08); docs/02 §3 (BC-01/06), access "Yalniz sahibi/atanan komisyon"; ADR-0005 (workflow/auth omurgasi); sozlesme D4; `.worklogs/devils-advocate.md` |

## Baglam

Okuma tarafi su an **yalnizca sahip-okuma**: `guards.check_read_access` `APPLICATION_READ_OWN` + `owner_id == actor.id` ister (TASK-021). Sonuc olarak:

- `COORDINATOR`'in hicbir okuma izni yok (`VALIDATION_RUN` var ama read yok); dogrulama yapacagi basvuruyu okuyamaz.
- `COMMISSION_REVIEWER`/`COMMISSION_DECISION_AUTHORITY`'de `REVIEW_READ_ASSIGNED` izni var ama **"atanmis" iliskisi hic modellenmedi**; kime hangi basvurunun atandigini tutan bir kayit yok.
- Bu yuzden komisyon/yonetici ekranlari gercek veriye baglanamiyor ve tum komisyon-yonlu is kilitli.

docs/04 erisim matrisi (satir "Belge/AI sonucu goruntule") resmi tasarimda **"Atanmis"** kapsamini ongoruyor; ancak **kim atar, nasil atar** ve **komisyon karar mekanizmasi (tek uye / ortak karar / baskan)** acikca `T/Q-02` olarak yetki otoritesine birakilmis (docs/04 §2, satir COMMISSION_DECISION_AUTHORITY ve G-08). AGENTS.md: "uydurma resmi kural yok". Bu yuzden bu kararlar tahminle doldurulamaz.

## Karar gereken sorular (kurucu/yetki otoritesi yanitlamali)

- **Q-02.a - Atama modeli:** Bir basvuruyu hangi aktor okuyabilir? Atamayi kim yapar (SYSTEM_ADMIN mi, koordinator mu, otomatik donem/kapsam mi)? Atama birimi nedir (tek basvuru / donem / program)?
- **Q-02.b - Komisyon karar mekanizmasi (G-08):** Onay/ret tek uye karariyla mi, ortak (corum/oylama) kararla mi, yoksa baskan onayiyla mi gecerli? Tek `COMMISSION_DECISION_AUTHORITY` yeterli mi?
- **Q-02.c - Idari rol:** `ADMINISTRATIVE_OFFICER` kapsami ve sigorta/idari asama yetkileri (docs/04, T/Q-02/Q-09).
- **Q-02.d - Gercek kimlik dogrulama:** SSO/oturum/parola modeli. Teknik bir secim ama hangi kimlik saglayicisinin yetkili kabul edilecegi kurum kararina baglidir.

## Karar (2027-01-01, kullanici=kurucu rolu onayi)

- **Q-02.a = A (acik atama).** Katman 1 iskelesi acik atama iliskisini destekler; bir aktor belirli basvurulara atanir. En dar erisim, sonradan genisletilebilir.
- **Q-02.b = mevcut davranis korunur.** Karar mekanizmasi secilmedi; UI "resmi karar verilemez" kalir, makine sonucu otomatik onaya donmez (INV-16). Ek oylama/corum modeli eklenmedi.
- **Q-02.c (idari rol) ve Q-02.d (gercek kimlik/SSO): ERTELENDI.** Katman 1 kapsami disi; DEMO `X-Demo-Actor` header kullanilmaya devam eder.

**Uygulanan (Katman 1, hepsi DEMO isaretli):** `APPLICATION_READ_ASSIGNED` izni (koordinator + iki komisyon rolune verildi, sahip-okuma izninden ayri); `AssignmentProvider` port'u + `DemoAssignmentProvider` (surec-ici, sentetik, enjekte edilebilir); `check_read_access` = sahip VEYA (atanmis-okuma izni + gecerli atama), tek genel safe-denial; `ApplicationQueryService` atamayi saglayicidan cozer; `create_app(assignment_provider=...)` enjekte edilebilir, varsayilan saglayici bos (rol tek basina hicbir basvuruyu okuyamaz). Atama kaliciligi (SQL tablo/migration) ve atama olusturma ucu Katman 2'ye birakildi.

## Onerilen karar - iki katmanli ayrim

Amac: politikanin BEKLEYEN kismini tahminle doldurmadan, kilidi acan teknik iskeleyi simdi kurmak.

### Katman 1 - simdi kurulabilir teknik iskele (resmi politika IDDIA ETMEZ)

1. **Atama bir iliskidir, aggregate'e gomulmez.** Ayri bir `Assignment(application_id, assignee_actor_id | assignee_role, scope)` kaydi + `AssignmentProvider` port'u. DEMO saglayici (`DemoAssignmentProvider`) sentetik, dev-only; ADR-0005'teki `DemoActorProvider` ile ayni desen. **Neden:** atama resmi modeli degisince yalniz saglayici degisir, cagiranlar degismez; atama verisi basvurunun degismez snapshot'ina karismaz.
2. **`check_read_access` genisletilir, safe-denial korunur.** Okuma izni = sahip (mevcut) **VEYA** (atanmis-okuma izni + atama iliskisi gecerli). Eksik/sahipsiz/atanmamis/izinsiz hepsi ayni genel `FORBIDDEN` 403 (404 degil); kaynak/atama varligi yine sizmaz.
3. **Koordinatore okuma izni eklenir.** `VALIDATION_RUN` bir basvuruyu okumayi gerektirir; `COORDINATOR`'a atanmis-okuma izni verilir (yine atama scope'una bagli).
4. **Hepsi DEMO isaretli.** Yeni permission/atama haritasi `docs/04 §2` "teknik aday" statusunde; sentetik veri disina uygulanmaz; prod'da gercek kimlik+resmi rol eslemesi gelene kadar acilmaz.

### Katman 2 - kurucu karari bekler (resmi model)

Q-02.a-d yanitlaninca: `Role`/`Permission` enum + atama kaynagi + `check_read_access`/G-08/G-09 guard'lari + gerekli migration + regression revizyonu. Bu ADR bu kismi ONERMEZ, yalnizca acar.

## Secenekler ve odunlesme - atama modeli (Q-02.a)

- **A) Acik atama (bir aktor atar).** SYSTEM_ADMIN veya koordinator, basvuruyu belirli komisyon uyelerine atar. *Arti:* en dar erisim (minimum gerekli, D4 ile hizali). *Eksi:* atama UX/is yuku; atama verisi modeli gerekir.
- **B) Donem/kapsam bazli otomatik.** Bir donemin tum basvurularini o donemin komisyonu gorur. *Arti:* atama UX gerekmez, basit. *Eksi:* en genis erisim; "minimum gerekli" ilkesini zayiflatir, KVKK kapsami genisler.
- **C) Hibrit.** Varsayilan donem-kapsam okuma + hassas islemler (karar) icin acik atama. *Arti:* denge. *Eksi:* iki mekanizma, daha fazla karmasiklik.

**Oneri:** Katman 1 iskelesini **A'yi destekleyecek sekilde** (acik atama iliskisi) kur, cunku en dar/guvenli olanı sonradan genisletmek, genisi daraltmaktan kolaydir. Kesin secim kurucunundur.

## Komisyon karar mekanizmasi secenekleri (Q-02.b, G-08)

- **Tek yetkili:** mevcut `COMMISSION_DECISION_AUTHORITY` tek basina karar. Basit; ama "ortak karar" resmi ise yanlis.
- **Ortak/oylama:** N uyeden corum/cogunluk. Gercekci olabilir; ek model (oylar, corum) gerekir.
- **Baskan onayi:** uyeler oneri, baskan nihai. 

**Oneri:** Karar verilene kadar **mevcut davranis korunur**: makine sonucu asla otomatik onay degildir (INV-16) ve UI "resmi karar verilemez" (kaydet devre disi) olarak kalir. Mekanizma secilince bayrak/config ile acilir; bu ADR resmi mekanizmayi secmez.

## Kapsam disi (bilincli, durustluk sinirlari)

- Gercek kimlik dogrulama (SSO/oturum) bu ADR'de karara baglanmaz (Q-02.d ayri); Katman 1 hala DEMO header ile calisir.
- Resmi atama politikasi, karar mekanizmasi ve idari rol yetkileri SECILMEZ; yalnizca secenek/odunlesme sunulur.
- Gercek PII/belge yok; tum atama verisi sentetik.

## Dogrulama plani (Katman 1 uygulanirsa)

- Birim: atanmis aktor okur (200); atanmamis/izinsiz/sahipsiz hepsi 403 (404 degil, kaynak/atama sizmaz); sahip hala okur.
- Entegrasyon: komut handler ile ayni repository; atama saglayici enjekte edilebilir.
- `gate.py` yesil; mypy --strict; safe-denial komut tarafiyla birebir.

## Risk ozeti (Devil's Advocate)

- **En yalin alternatif:** Atama modelini hic kurmayip her komisyon uyesine her basvuruyu acmak (Secenek B) daha az koddur ama D4/KVKK "minimum gerekli" ilkesini zayiflatir; geri almak zordur (erisim genisledikten sonra daraltmak cekismeli).
- **Gizli varsayim:** "Atanmis" kavraminin resmi surecte var oldugu docs/04'ten okunuyor, ama atama MEKANIZMASI varsayim degil - kurucu karari; bu yuzden Katman 1 politikayi degil, yalnizca teknik port'u kurar.
- **Patlama yaricapi:** Okuma yetkisini yanlis genisletmek bir ogrencinin verisini baska aktore acabilir (KVKK/D4 ihlali). Bu yuzden safe-denial ve en-dar-varsayilan korunur; Katman 1 olmadan komut tarafi etkilenmez.
