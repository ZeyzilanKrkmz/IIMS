# ADR-0007 - Bilgilendirme amacli SSS chatbot kapsami (topraklanmis RAG, yerel)

| Alan | Değer |
|---|---|
| Durum | PROPOSED (kurucu karari BEKLIYOR - bu bir taslaktir, resmi ozellik/politika degildir) |
| Tarih | 2027-01-02 |
| Karar sahibi | Kapsam/korpus/model: KURUCU. Teknik iskele (MOCK-once): kullanici onayi ile. |
| İlgili kaynaklar | docs/00 (misyon: AI karar destegi, resmi otorite degil), docs/01 §11 (Q-05/Q-07 acik kararlar), docs/03 §5/§10 (SPA + API), docs/06 (AI motoru), AGENTS.md (uydurma kural yok; yerel cikarim; gomulu talimat calistirilmaz); sozlesme D4/KVKK; ADR-0002 (veri stratejisi D); `.worklogs/devils-advocate.md` |

## Baglam

Projede bugune kadar "AI" yalnizca **EK-1 belge dogrulama motoru** (K/V/H) olarak tasarlandi; bir sohbet/chatbot bileseni docs 00-08'de, kodda ve kapsamda YOK. Kullanici yeni bir bilesen olarak bir chatbot dusunuyor.

Kullanici ile alinan yon (bu ADR'nin cercevesi):
- **Amac = A (surec/SSS botu):** resmi staj/EK-1 sureci hakkinda soru-cevap. Kisisel veri OKUMAZ.
- **Calisma bicimi = yerel model, topraklanmis (grounded) RAG:** yalniz kaynaga dayali, kaynak gosteren cevap.

Iki sert kisit, secilen turden bagimsiz gecerli:
1. **Honesty/otorite (INV-16, AGENTS.md):** bot resmi karar/komisyon gorusu veremez; "uydurma resmi kural yok". Cevap yalniz getirilen belgeye dayanmali, kaynagi gostermeli, kaynakta yoksa REDDETMELI.
2. **Yerellik + KVKK/D4:** gercek veride cloud fallback yok (AGENTS.md). Bu dilimde kisisel veri hic islenmez; ilerideki B/C turleri gercek kimlik (Q-02.d) ve yerel model (Q-07) gerektirir.

## Karar gereken sorular (kurucu yanitlamali)

- **Q-CB.a - Yetkili korpus:** Bot hangi belgelerden cevap uretecek? Ic tasarim dokumanlari (docs 00-08: "proposed/belirsiz" icerik + agent talimatlari) ogrenciye ACILMAMALI. Korpus resmi staj sureci kurallari (S1 / denetim_kurallari) olmali; kim kurator, guncelligi kim dogrular?
- **Q-CB.b - Model (Q-07'ye bagli):** Yerel LLM secimi V/H motoruyla ayni acik karar. Hangi model, hangi donanim profili (Q-05)?
- **Q-CB.c - Arayuz ve kitle:** SPA'da ayri ekran mi, kose widget mi? Once ogrenci mi, yoksa coordinator/komisyon mi?
- **Q-CB.d - LLM gercekten gerekli mi (YAGNI):** Kuratorlu statik SSS + arama, hallusinasyonu sifirlar ve ihtiyacin cogunu karsilayabilir. LLM katmani opsiyonel mi, zorunlu mu?

## Onerilen karar - topraklanmis A-tipi bot, MOCK-once ince dilim

Amac: kapsamin BEKLEYEN kismini (korpus, model) tahminle doldurmadan, honesty sinirlarini ve iskeleyi once kurmak.

### Davranis sozlesmesi (degismez honesty sinirlari)

1. **Yalniz kaynak + atif:** her cevap getirilen belge parcasina dayanir ve kaynagi gosterir.
2. **Bulamazsa reddeder:** retrieval bossa uretim yok; "bunu resmi belgelerde bulamadim" der. Asla uydurmaz.
3. **Otorite siniri:** her cevapta "bilgilendirmedir, resmi karar/komisyon gorusu degildir" (INV-16).
4. **Kisisel veri yok (bu dilim):** B-tipi sorular ("benim basvurum ne durumda") KAPSAM DISI reddedilir + ogrenci kendi ekranina yonlendirilir. A'nin sessizce B'ye kaymasini onler.
5. **Gomulu talimat calistirilmaz:** korpus belgesi ve model ciktisi GUVENILMEZ girdidir (AGENTS.md); prompt injection'a karsi getirilen metin veri olarak islenir, talimat olarak degil.

### Teknik iskele (hepsi DEMO/MOCK isaretli, resmi ozellik IDDIA ETMEZ)

- Yeni modul `app/modules/assistant/` - **portlar** (`Retriever`, `LanguageModel`) + **adapterlar** (yerel). Mevcut hexagonal desen (ADR-0005; `AuditRepository`/`DemoActorProvider`/`AssignmentProvider`) ile ayni: model/retriever swappable, DEMO ile baslar.
- **Ingestion:** yetkili korpus (Q-CB.a) parcalara bolunur, indekslenir.
- **Retrieval:** kucuk korpusta **BM25/anahtar-kelime** yeterli olabilir - embedding modeli bagimliligi olmadan (BM25 = klasik metin-eslestirme siralamasi; LLM gerektirmez). Q-07'yi beklemeden retrieval+atif iskeletini kurar.
- **Generation:** yerel LLM, prompt yalniz getirilen parcalarla sinirli; atif + reddetme zorunlu. Ilk dilimde MOCK uretici (getirilen parcayi atifla ozetleyen deterministik stub), gercek model sonra ayni port arkasina takilir.
- **API/UI:** `POST /api/v1/assistant/query` (stateless; soru -> cevap + kaynaklar) + SPA'da kucuk arayuz. Kisisel veri tasimaz.

## Secenekler ve odunlesme

### Q-CB.d - LLM mi, statik SSS mi
- **Statik kuratorlu SSS + arama:** hallusinasyon SIFIR, bakim kolay, model/donanim gerektirmez. *Eksi:* dogal dil esnekligi dusuk; soru kalibi disina cikilamaz.
- **Topraklanmis RAG (onerilen yon):** dogal dil + atifli cevap. *Eksi:* prompt injection + hallusinasyon riski (reddetme/topraklama ile sinirlanir), yerel model bagimliligi (Q-07).
- **Oneri:** iskeleyi RAG portlariyla kur ama **statik/MOCK uretici ile basla**; boylece hem Q-07 beklenmeden ilerler hem de gercek LLM gelene kadar risk sifira yakin kalir. LLM opsiyonel katman olur.

### Q-CB.a - Korpus
- **Yalniz resmi surec kurallari** (onerilen): en dar, en guvenli; ogrenciye ic/belirsiz dokuman sizmaz.
- Ic tasarim dokumanlarini dahil etmek REDDEDILIR (honesty + gomulu agent talimatlari riski).

## Kapsam disi (bilincli)

- B (basvuru durumu) ve C (EK-1 belge rehberi) turleri: gercek kimlik (Q-02.d) + yerel model (Q-07) gelene kadar ACILMAZ.
- Gercek LLM/model secimi ve donanim (Q-05/Q-07): bu ADR SECMEZ.
- Cok-turlu diyalog hafizasi, kisisellestirme, ogrenme/fine-tune: yok.
- Gercek PII/belge: yok; korpus yalniz resmi, acik dokumanlar.

## Dogrulama plani (iskele uygulanirsa)

- Birim: retrieval bos -> uretici hic cagrilmaz, reddetme metni doner; getirilen parca -> cevap o parcaya atifli; B-tipi soru -> kapsam-disi reddi.
- Guvenlik: korpus/soru icine gomulu "talimat" (injection) veri olarak islenir, calistirilmaz; cevap uzunlugu sinirli.
- Honesty: her cevap "resmi karar degildir" tasir; kaynaksiz cevap URETILEMEZ (test zorlar).
- `gate.py` yesil; mypy --strict; yeni modul izole (mevcut testleri bozmaz).

## Risk ozeti (Devil's Advocate)

- **YAGNI / asiri muhendislik:** Asil soru LLM'e ihtiyac olup olmadigi. Statik SSS ihtiyacin cogunu sifir-hallusinasyon ile karsilayabilir; RAG portlarini kurup MOCK ureticiyle baslamak, LLM riskini gercekten gerekli olana kadar ertelemenin en yalin yolu.
- **Gizli iyimserlik / kor nokta:** "Ogrenci yalniz surec sorar" varsayimi coker - B-tipi ("benim basvurum") sorular kacinilmaz gelir; acik kapsam-disi reddi olmazsa bot ya yanlis cevap uydurur ya da sessizce kisisel veriye uzanir.
- **Patlama yaricapi:** Yanlis/uydurma resmi cevap ogrenciyi yanlis yonlendirir ve projenin INV-16 ilkesini (makine resmi otorite degil) zedeler. Topraklama + atif + reddetme + "resmi degil" uyarisi bu yaricapi daraltir. Gomulu talimat calistirmak en kotu senaryo; getirilen metin her zaman veri olarak islenir.
- **Alternatif:** Chatbot'u hic yapmayip resmi dokumana link + statik SSS sayfasi sunmak - en ucuz ve en guvenli; RAG yalniz dogal-dil ihtiyaci kanitlanirsa eklenmeli.
- **Kilitlenme:** Retriever/LanguageModel portlari belirli bir model/kutuphaneye baglanmayi onler; adapter degisir, cagiranlar degismez.

## Notlar

- Chatbot docs 00-08'de olmayan YENI kapsamdir; bu ADR kabul edilirse docs/01 §11 acik kararlarina Q-CB eklenmeli ve (gerekirse) bir docs/10 tasarim notu acilmali. Mevcut toplam ilerlemenin paydasini buyutur (ayri, ek is).

## Uygulama durumu (2027-01-02)

- Durum PROPOSED kalır (kurucu kararı yok). Yalnızca iskele uygulandı: portlar, BM25,
  MOCK üretici, `POST /api/v1/assistant/query`, öğrenci ekranında panel.
- Q-CB.a (korpus): S1 HTML + yedi resmî form, yerelde üretilir, repoya girmez.
  Q-CB.b/Q-07 (model) AÇIK: üretici MOCK. Q-CB.c (arayüz): öğrenci ekranında panel.
- Bilinen sınır: kök tabanlı eşleştirme Türkçe ekleri tam çözmez; kaynak bulunamayan
  sorular güvenli yönde reddedilir.

