# SSS asistanı (assistant modülü) - kısa tasarım

| Alan | Değer |
|---|---|
| Tarih | 2027-01-02 |
| Durum | Onay bekliyor (tasarım notu; resmi özellik değildir) |
| Bağlı karar | ADR-0007 (PROPOSED). Bu not ADR'yi ACCEPTED yapmaz. |
| Kapsam | ADR-0007 "MOCK-önce ince dilim" + gerçek korpus (S1) |

## Amaç ve neden

Öğrenci, EK-1 (yaz stajı) formunun kurallarını ("telefon nasıl yazılmalı?", "Cumartesi
çalışma ne demek?") kaynağa dayalı, atıflı ve uydurmadan sorabilsin. Bot resmi otorite
değildir (INV-16). Gerçek yerel model (Q-07) seçilmeden, honesty sınırları ve iskelet önce
kurulur; model sonradan aynı port arkasına takılır.

## Kararlar (kullanıcıdan)

- Yön: A türü (süreç/kural SSS), yerel, topraklanmış RAG (ADR-0007 girişi).
- Korpus: gerçek S1 (`denetim_kurallari.html`, KDYS.FR.0296, 17.10.2026, v1).
- Ham HTML **repoya girmez**. Ingestion betiği dosyayı ayarla verilen yoldan okur.
- Korpusa ikinci kaynak olarak `docs/chatbot/` içindeki yedi form şablonu da girer: staj defteri
  kapak ve sayfa, staj sicil fişi, staj zorunluluk belgesi, KDYS.FR.0296 (EK-1 yaz stajı kabul
  formu), KDYS.FR.0297 (EK-1A dönem içi kabul formu) ve KDYS.FR.0298 (EK-2, işsizlik fonu katkısı
  bilgi formu). Bunlar da ham belge sayıldığı için git'e girmez (aynı "koymayalım" kararı).

## Benim kararlarım (itiraz edilebilir)

- Korpusa yalnız kural maddeleri (0-26), ortak tanımlar ve akademik takvim girer.
  "Değerlendirme yöntemi" bölümü ve "Örnek NN" (19 belgelik inceleme kümesi) atıfları dışarıda.
- Her kural ayrı parça; atıf biçimi "S1 v1, madde N".
- Form şablonları yalnız izin listesindeki yedi dosya adıyla okunur (listede olmayan `.md`
  `CorpusError`), bölüm başlığı başına bir parça olur. Doldurma hücreleri ("……", boş, "[ ]")
  atılır; değeri boş bir alan satırı yalnız alan adıyla listelenir (böylece "formda hangi
  alanlar var?" sorusu cevaplanabilir). Atıf etiketi belgenin tarihini taşır ("Staj Sicil Fişi,
  rev. 15.02.2023"; "Staj Zorunluluk Belgesi, Dekanlık, 04.02.2022"; "KDYS.FR.0296, rev.
  08.07.2026"), böylece eski tarihli kaynak cevapta görünür. Bot form metinlerini olduğu gibi
  aktarır; iki kaynak çelişirse uzlaştırmaya çalışmaz, ikisini de atıfla gösterir.
- Bot, EK-1A (0297) ve EK-2 (0298) formlarının METNİNİ anlatabilir. S1 yalnız EK-1 için denetim
  kuralıdır; bot EK-1A/EK-2 için "denetim kuralı var" iddiasında bulunmaz (S1 ve AGENTS.md ile
  tutarlı). Formlardaki `mfstaj@balikesir.edu.tr` fakülte staj ofisinin kurumsal posta kutusudur,
  kişisel veri değildir ve korpusta kalır; `mailto:` bağlantı sözdizimi temizlenir, metin kalır.
- Korpusa GİRMEYEN satırlar: belge doğrulama kodu, PIN kodu, belge takip adresi, "Bilgi için"
  satırındaki isimli personel ve dahili telefon, evrak sayı numarası. Neden: doğrulama kodu ve PIN
  bir e-imza doğrulama sırrıdır, isim ve telefon kişisel veridir; SSS'nin bunlara ihtiyacı yok.
  Test, gerçek derlemede bu değerlerin JSON'da bulunmadığını doğrular.
- Uç, mevcut DEMO kimliği ister (`X-Demo-Actor`, 401 aktörsüz); herhangi bir rol yeter.
  Neden: sözleşmenin "her uç çağıran kimliğini doğrular" kuralı; kişisel veri taşımaz.
- B/C sınırı (benim başvurum/belgem geçer mi) deterministik desen listesiyle kapsam dışı
  reddedilir. Bu bir sezgiseldir, tam değildir; test ve dokümanda açıkça yazılır.
- Yeni bağımlılık yok: HTML için `html.parser`, sıralama için saf Python BM25.
- Türkçe normalizasyon: `İ/I/ı/i` katlama + ilk 5 harf önek kökü (basit, açıklanabilir).

## Yaklaşımlar

1. **Statik SSS + arama:** sıfır hallüsinasyon, ama korpus (S1) zaten kural metni; elle SSS
   yazmak yeni ve doğrulanması gereken içerik üretir. Elendi.
2. **RAG portları + BM25 + MOCK (ekstraktif) üretici (seçilen):** Q-07'yi beklemez, risk
   gerçek LLM gelene kadar sıfıra yakın, model sonra port arkasına takılır.
3. **Şimdi gerçek yerel LLM:** model/donanım kararı (Q-05/Q-07) açık. Elendi.

## Hedefler / hedef olmayanlar

Hedef: atıflı cevap, bulamazsa ret, "resmi karar değildir", kapsam dışı ret, gömülü talimat
veri olarak işlenir, modül izole.
Hedef değil: B/C türleri, çok turlu hafıza, kişiselleştirme, S1 ile listedeki yedi form dışındaki belgeler
(korpusta yok, bot "bulamadım" der), gerçek model seçimi, ADR'yi ACCEPTED yapmak.
Anti-hedef: kaynaksız cevap üretebilmek; korpusta olmayan bir kuralı "resmi" göstermek.

## Tasarım

```
backend/app/modules/assistant/
  application/ports.py       Retriever, LanguageModel (Protocol)
  application/service.py     AssistantService: kapsam kontrolü -> retrieve -> (boşsa ret) -> generate
  application/models.py      Chunk, Answer, Source (dondurulmuş dataclass)
  adapters/bm25_retriever.py saf Python BM25 + Türkçe normalizasyon, eşik altı = boş
  adapters/mock_generator.py en iyi parçayı kısaltıp atıfla döndürür (deterministik, MOCK)
  corpus/s1_parser.py        HTML -> Chunk listesi (html.parser)
  corpus/form_parser.py      docs/chatbot/*.md (yedi form) -> Chunk listesi
backend/app/api/v1/assistant.py   POST /assistant/query
python -m app.modules.assistant.corpus.build --source HTML yolu -> private-data/assistant-corpus/s1-v1.json
```

- `Settings.assistant_corpus_path` (`IIMS_ASSISTANT_CORPUS_PATH`), yalnız `core/config.py`'de okunur.
  Yol yoksa veya dosya eksikse uç 503 `corpus_unavailable` döner; sahte/varsayılan korpus yok.
- İstek: `{question: str (1-500)}`. Yanıt: `{answer, sources[{id,label}], refused, refusal_reason,
  disclaimer, generator: "MOCK_EXTRACTIVE", corpus: "S1 v1"}`. Stateless, log'a soru yazılmaz (KVKK).
- Cevap üst sınırı 600 karakter. Her yanıtta disclaimer zorunlu (model katmanı değil servis ekler).
- Frontend: `StudentOverview` içinde kapanabilir küçük panel, `DemoBanner` üslubunda DEMO/MOCK
  etiketi, durumlar: boş, yükleniyor, cevap+kaynak, ret, hata (503 dahil), gönder devre dışı
  (boş/aşırı uzun/çift tıklama). `src/lib/api.ts` üzerinden.

## Test ve doğrulama

- Birim: retrieval boş -> üretici çağrılmaz + ret; parça bulundu -> atıflı cevap; B/C deseni -> ret;
  injection içeren fixture parça veri olarak işlenir; kaynaksız `Answer` oluşturulamaz.
- Parser: sentetik mini HTML fixture (`backend/tests/fixtures/assistant/`, DEMO etiketli, git'te);
  "Değerlendirme yöntemi" ve "Örnek NN" dışarıda kalır.
- API: 401, 503, 422 (boş/uzun), 200 cevap, 200 ret. Frontend: vitest durumları.
- `python scripts/gate.py --quick` + `mypy --strict` + `ruff`. Gerçek S1'e karşı elle duman
  testi yerelde koşulur ve sonucu dürüstçe raporlanır (CI'da yok, dosya repoda değil).

## Açık noktalar (sizin kararınız)

1. (Çözüldü) EK-2 = KDYS.FR.0298 formu, `docs/chatbot/` içinde ve korpusta. S1 akademik takvim
   metnindeki "2026-27'de EK-2 takvimine bağlıdır" ifadesi S1'den alıntı olarak kalır; bu
   ifadenin 0298 formuyla aynı belgeye işaret ettiği varsayılmaz, doğrulanmadı.
2. ADR-0007 durumu: PROPOSED kalsın mı, "iskele ACCEPTED, korpus/model bekliyor" notu eklensin mi?
3. Bu not ve sonraki kod için git commit ister misiniz? (İstemedikçe commit atmıyorum.)

## Riskler (Devil's Advocate özeti)

- Gerçek korpus + MOCK üretici, DEMO cevabı "resmi" sandırabilir: etiket ve disclaimer zorunlu.
- S1 komisyona yazılmış; öğrenciye açmak politika kararıdır (kurucu, bu notta onaylı varsayılmıştır).
- B/C deseni kaçırırsa bot yine de yalnız korpus metni döner; kişisel veriye erişimi yoktur.
