# Changelog

Bu dosya kullanıcıya veya sözleşmeye (davranış/kontrat) etkisi olan
değişiklikleri izler. Biçim [Keep a Changelog](https://keepachangelog.com/)
esinlidir; sürümleme [SemVer](https://semver.org/) önerisidir.

## [Unreleased]

### Added
- TASK-027: **rol kapısı (görünüm kapısı)**. Rol seçim ekranı (`/giris`) aynen kalır;
  seçilen rol `sessionStorage`'da tutulur ve yalnızca o rolün paneli açılır. Rol yoksa
  panel adresleri `/giris`'e, başka rolün paneli istenirse kendi panele yönlendirir; yasak
  panelin içeriği hiç render edilmez, menüde yalnızca seçilen rolün durağı ve "Rol değiştir"
  görünür. **Bu bir kimlik doğrulama ya da yetki sınırı DEĞİLDİR** (parola/oturum yok,
  tarayıcıdan değiştirilebilir); gerçek sınır backend D4 denetimidir, FR-002 ve Q-02 açık.
  API istekleri hâlâ sabit öğrenci DEMO kimliğiyle gider (ayrı iş). Vitest 124/124,
  Playwright 15/15 (3 yeni rol kapısı testi).
- TASK-026 / ADR-0007: **SSS asistanı iskelesi** (ADR PROPOSED kalır; yalnız iskele
  uygulandı). `app/modules/assistant/`: `Retriever` ve `LanguageModel` portları, saf Python
  BM25 (etiket indekslenir, idf ağırlıklı kapsam eşiği), **MOCK** ekstraktif üretici, her
  cevapta kaynak atfı + "resmî karar değildir" uyarısı, kaynak yoksa reddet (model
  çağrılmaz), başvuruya özel soru kapsam dışı. `POST /api/v1/assistant/query` (DEMO kimlik,
  500 karakter sınırı, soru loglanmaz ve yansıtılmaz). Korpus repoda YOKTUR: S1 HTML ve
  `docs/chatbot/` formlarından `python -m app.modules.assistant.corpus.build` ile
  `private-data/` altına üretilir (`IIMS_ASSISTANT_CORPUS_PATH`; yoksa 503
  `corpus_unavailable`). Doğrulama kodu, PIN, takip adresi ve isimli iletişim kişisi
  korpusa alınmaz. Öğrenci ekranında kapanabilir `AssistantPanel` (görsel tasarım ayrı
  oturumda). Backend 465 passed+2 skipped, mypy --strict + ruff temiz. Playwright
  e2e: 7 yeni asistan testi (gerçek backend + commit'li sentetik DEMO korpus), toplam 12/12.

- **Paneller sekmelere bölündü; sekmeler sol rayda listelenir.** Öğrenci,
  komisyon ve yönetici ekranlarında arka arkaya dizilen bölümler artık ayrı
  sekmelerde: `/student/{ozet,rota,belgeler,hareketler}`,
  `/commission/{maddeler,karar,kapsam}`,
  `/admin/{ozet,kirilim,basvurular,yapilandirma}`. Sekme listesi yalnızca
  **etkin durağın** altında açılır; adres parçasız geldiğinde ("/student")
  ilk sekme açılır ve rayda da o etkin görünür (ekran ile ray aynı
  çözümleyiciyi kullanır: `lib/panelTabs.ts`). Ray daraltıldığında sekmeler
  kaybolmaz, içeriğin üstünde yatay bir şeride düşer. Bölümlerin içeriği
  **olduğu gibi taşındı**; hiçbir alan, uyarı veya veri çıkarılmadı.
  Ray, sekmeleri taşıdığı için artık varsayılan olarak **açık** gelir
  (kullanıcı daralttıysa tercihi korunur).
- Yeni testler (`__tests__/tabs.test.tsx`, `__tests__/panelTabs.test.ts`):
  sekme listesi yalnızca etkin durakta çıkar, etkin sekme `aria-current=page`
  bildirir, parçasız adres ilk sekmeye düşer, ray daraltılınca sekmeler
  erişilebilir kalır.

### Honesty / bilinen sınır

- Başvuru durumu **"Özet" sekmesinde de** görünür: başlığın altında aynı durum
  rozeti ve en son hareketin kısa hali durur, böylece gönderim yapılan yerde
  sonuç tek bakışta okunur. Rozet iki sekmede iki kopya DEĞİL, tek bir
  değişkendir (`statusIndicator`) — aksi hâlde ekran durum hakkında iki farklı
  şey söyleyebilirdi. Tam rota "Rota", tam hareket listesi "Hareketler"
  sekmesinde kalır. Durum yoksa (403 safe-denial) Özet'te de rozet
  uydurulmaz; testlerle doğrulanır.
- Komisyon "Karar" sekmesi, makine denetim kaydı yoksa boş durum gösterir ve
  bunun **maddelerin uygun olduğu anlamına gelmediğini** açıkça yazar.

- TASK-024 / ADR-0006: **Q-02 yetkilendirme kapsamı** - reviewer/coordinator
  **atanmış-okuma** iskelesi (Katman 1, hepsi DEMO işaretli). Kurucu kararı:
  Q-02.a = A (açık atama), Q-02.b = mevcut karar davranışı korunur; Q-02.c/d
  ertelendi (DEMO header kalır).
  - `app/core/auth.py`: yeni `APPLICATION_READ_ASSIGNED` izni - bir aktörün
    **atandığı** başvuruyu okuması (sahip-okumadan ayrı). `COORDINATOR` ve iki
    komisyon rolüne verildi; öğrenci almaz (yalnız sahip-okuma), `SYSTEM_ADMIN`
    hiç okuma izni almaz.
  - `app/modules/workflow/application/ports.py`: `AssignmentProvider` port'u -
    atama aggregate'e gömülmez, ayrı ilişki; gerçek politika-destekli sağlayıcı
    aynı şekli sonradan doldurur (Katman 2).
  - `app/modules/workflow/adapters/demo_assignment_provider.py`:
    `DemoAssignmentProvider` - süreç-içi, sentetik, dev-only açık atamalar
    (`DemoActorProvider` deseni). Resmî atama politikası İDDİA ETMEZ.
  - `guards.check_read_access`: artık **sahip VEYA (atanmış-okuma izni + geçerli
    atama)**; eksik/sahipsiz/atanmamış/izinsiz hepsi aynı genel `FORBIDDEN` 403
    (404 değil) - varlık/sahiplik/atama sızmaz. `assigned` çağıran tarafça çözülür,
    varsayılan `False` (reject-by-default).
  - `ApplicationQueryService`: atamayı sağlayıcıdan çözer; atama yalnızca var olan
    başvuru için sorgulanır (yok olan başvuru sağlayıcıyı hiç yoklamaz).
  - `app/main.py`: `create_app(assignment_provider=...)` enjekte edilebilir
    (audit_repository ile simetrik); varsayılan DEMO sağlayıcı **boş** - rol tek
    başına hiçbir başvuruyu okuyamaz. Atama SQL kalıcılığı/migration ve atama
    oluşturma ucu Katman 2'ye bırakıldı (bilinçli kapsam).
  - Doğrulandı: backend 369 passed + 2 skipped (+16 test: guard owner/assigned
    birim, query service atama-çözümü, izin haritası, atanmış-okuma API 200 ve
    yanlış-atama/yanlış-aktör 403), mypy --strict temiz (92 dosya), ruff temiz.
    `gate.py` tam mod: PASS=9 / 1 NOT_CONFIGURED.
- TASK-023: öğrenci **başvuru formu** - gönderimde `internship_type` ve
  `organization_name` artık sabit DEMO değil, öğrenci girer (backend G-05 guard
  bu alanları zaten zorunlu kılar).
  - `frontend/src/components/TextField.tsx` (+ `.module.css`): `NumberField` ile
    aynı erişilebilirlik sözleşmesini taşıyan (label/`aria-invalid`/
    `aria-describedby`/`role="alert"`, görünür `:focus-within` odak) tek satırlık
    kontrollü metin girişi.
  - `frontend/src/lib/submitRevision.ts`: `submitRevisionToCommission(input)` artık
    `{ internshipType, organizationName }` alır; `DEMO_ORG`/`DEMO_INTERNSHIP_TYPE`
    sabitleri kaldırıldı. İdempotency gereği başvuru bir kez oluşunca ilk girilen
    değerler kalıcıdır (kod içi not + formda uyarı).
  - `frontend/src/screens/StudentOverview.tsx`: "Sıradaki iş" kartına kurum adı +
    staj türü alanları; boş/aşırı-uzun iken gönder butonu devre dışı (client UX),
    sunucu G-05 otorite. **Staj türü serbest metindir**: resmî tür enum'u PENDING
    (docs/02) olduğu için uydurma liste sunulmaz, alan notu bunu açıkça söyler.
  - Doğrulandı: frontend 72 vitest PASS (+1: boş→buton devre dışı; submit ve
    e2e testleri form dolduracak şekilde güncellendi), tsc + build temiz,
    Playwright 5/5 PASS. `gate.py` tam mod: PASS=9 / 1 NOT_CONFIGURED.
- TASK-022: öğrenci ekranı açılışta başvuru durumunu backend'den **geri okur**
  (TASK-018'in ertelenen "B yolu"); artık sayfa yenilense de durum sıfırlanmaz.
  - `frontend/src/lib/api.ts`: `getApplication(applicationId)` - sahip-okuma
    (`GET /api/v1/applications/{id}`, DEMO aktör header'ı).
  - `frontend/src/lib/useApplicationState.ts`: TanStack Query hook'u. Backend
    safe-denial `403`'ü **hata değil** "durum yok" (null) olarak çözer -> ekran mock
    akışına düşer; ağ/5xx gibi diğer hatalar gerçek hata olarak yüzeye çıkar (sahte
    durum uydurulmaz). `staleTime: Infinity` + tek açılış okuması.
  - `frontend/src/screens/StudentOverview.tsx`: durum artık oturum-içi `useState`
    yerine bu sorgudan gelir (tek gerçek kaynak). Gönderim sonrası sunucunun
    döndürdüğü gerçek durum `setQueryData` ile aynı cache anahtarına yazılır (ek istek
    yok). `DEMO_APP_ID` `submitRevision.ts`'ten paylaşılır (okuma ve yazma aynı kimlik).
  - `StudentOverview`: açılış geri-okuması **403 dışı** bir hatayla düşerse (ağ/5xx)
    artık sessizce geçiştirilmez; rota kartında hata tonlu `StatusBadge` + `role="alert"`
    dürüst bir uyarı gösterilir ("Başvuru durumu sunucudan şu an okunamadı ... gösterilen
    akış güncel durumu yansıtmayabilir"). Uyarı, başvurunun ilerlediğini/onaylandığını
    veya maddelerin uygun olduğunu **iddia etmez**. `403` (durum yok) bu uyarıyı tetiklemez.
  - Doğrulandı: frontend 71 vitest PASS (+6; 3 hook + 3 ekran), tsc + build temiz,
    Playwright 5/5 PASS (yeni `status-readback.spec.ts`: gönder -> yenile -> durum
    gerçek backend'den geri okunur). `gate.py` tam mod: PASS=9 / 1 NOT_CONFIGURED.
- TASK-021: workflow okuma ucu `GET /api/v1/applications/{id}` (sahip-okuma).
  - `app/modules/workflow/application/query_service.py`: `ApplicationQueryService`
    (CQRS okuma tarafı); komut handler'ıyla **aynı repository'yi** paylaşır, böylece
    bir okuma komutların yazdığını görür. Yetkilendirme komutlarla aynı D4 şeklinde:
    kimlik + izin (`APPLICATION_READ_OWN`) + nesne scope (sahiplik).
  - `app/modules/workflow/guards.py`: `check_read_access` - eksik/sahipsiz/izinsiz
    hepsi aynı genel 403 reddi (varlık veya sahiplik ifşası yok), komut tarafındaki
    safe-denial ile birebir.
  - `app/api/v1/applications.py`: `GET /applications/{id}` (401 aktörsüz, 403 safe-
    denial, 200 başarı); `app/main.py` `_build_workflow` handler + query service'i
    tek repository ile kurar. Yalnızca sahip-okuma; reviewer/coordinator okuma ve
    atama scope'u bilinçle ertelendi (uydurma resmi kural yok).
  - Doğrulandı: backend 353 passed + 2 skipped (6 yeni test), mypy --strict + ruff
    temiz, `gate.py --quick` PASS=5.
- TASK-020: readiness ucu `GET /ready` eklendi (docs/03 §13).
  - `app/core/readiness.py`: saf `evaluate_readiness(engine)`; veritabanı için
    gerçek `SELECT 1` koşar. Hata halinde yalnızca SQLAlchemy hata sınıfı
    raporlanır (ör. `OperationalError`), ham mesaj değil - böylece DSN/şifre asla
    yanıta sızmaz. Engine yoksa (in-memory dev adapter) durum açıkça `in-memory`
    etiketlenir ve genel sonuç ready olur (dış bağımlılık yok).
  - `app/main.py`: `GET /ready` 200 (ready) / 503 (not_ready) döndürür; liveness
    (`/health`) DB düşse bile fail etmez. `create_app` artık tek paylaşılan engine
    kurar (audit + workflow + readiness aynı pool). Durable worker ve AI/VLM runtime
    readiness'i bilinçle kapsam dışı (ayrı yetenek).
  - `app/modules/intelligence/adapters/sql/engine.py`: PostgreSQL DSN'lerine 5sn
    `connect_timeout` (SQLite'a dokunmaz), böylece readiness probe'u dahil her
    bağlantı açma çağrısı sınırlı.
  - Doğrulandı: backend 347 passed + 2 skipped (5 yeni test), mypy --strict + ruff
    temiz, `gate.py --quick` PASS=5. Gerçek koşu: throwaway PostgreSQL'de `/ready`
    200/ok, erişilemez DB'de 503/not_ready, şifre yanıtta yok.
- TASK-019: opt-in PostgreSQL smoke testi workflow deposunu da kapsayacak şekilde
  genişletildi ve gate'in db kontrolü dürüstleştirildi.
  - `backend/tests/integration/test_postgres_smoke.py`: migrate head sonrası audit
    round-trip'ine ek olarak workflow create→submit (gerçek
    `UPDATE ... WHERE version=?` compare-and-set, idempotent replay, stale-version
    reddi) migrated şema üzerinde round-trip eder, sonra downgrade base ile temizler.
    PostgreSQL olmayan URL'i reddeder (SQLite'ı asla düşürmez); `IIMS_TEST_DATABASE_URL`
    yoksa atlanır.
  - `scripts/gate.py`: `db-migrations` kontrolü artık yanıltıcı "no migrations/ yet"
    demiyor; gerçeği bildiriyor (alembic migration sayısı; offline backend-tests ile
    SQLite'ta doğrulandığı; PG smoke'un opt-in olduğu).
  - Offline doğrulandı: smoke doğru atlanır (backend 342 passed + 2 skipped),
    `python scripts/gate.py` tam mod PASS=9.
  - **Gerçek PostgreSQL'e karşı KOŞULDU (2026-12-31)**: throwaway `postgres:16-alpine`
    (WSL docker, `localhost:55432`) üzerinde `IIMS_TEST_DATABASE_URL` ile iki smoke
    testi de **2 passed** (audit round-trip + workflow spine CAS/idempotent/stale);
    PostgreSQL 16.15; container sonrasında silindi.
- TASK-018: gönderim sonrası gerçek workflow durumu öğrenci ekranına yansıtıldı
  (oturum-içi).
  - `frontend/src/lib/submitRevision.ts`: `SubmitRevisionOutcome` artık sunucunun
    bildirdiği gerçek `ApplicationState`'i de taşır (hata halinde `state=null`).
  - `frontend/src/lib/status.ts`: `applicationStatus()` 13 backend durumunu
    tone+etiket+glyph'e çevirir; bilinmeyen değerde ham kodu gösterir. Resmi geçiş
    tanımı PROPOSED olduğu için bu bir süreç iddiası değil, sunucu durumunun TR
    etiketidir.
  - `frontend/src/screens/StudentOverview.tsx`: gönderim sonrası rota kartında
    gerçek durum rozeti ("Başvuru durumu: ... · sürüm N"), `commission` aşama
    notu sunucu durumunu taşır (aşama durumu repaint edilmez), "Son hareketler"e
    gerçek bir kayıt düşer. Hata halinde mock korunur.
  - Testler: `submit-revision.test.ts` `state` dönüşünü, `screens.test.tsx`
    gönderim testi rozet+hareket yansımasını, E2E rota rozetini doğrular.
  - `npx playwright test` 4/4 PASS; `python scripts/gate.py` tam mod PASS=9;
    65 vitest PASS.
- TASK-017: "Revizyonu komisyona gönder" butonu gerçek workflow API'sine bağlandı.
  - `frontend/src/lib/api.ts`: `createApplication` / `submitApplication`; dev-only
    `X-Demo-Actor: demo-student:STUDENT` header'ı (gerçek login yok, Q-02).
  - `frontend/src/lib/submitRevision.ts`: create→submit orkestrasyonu, tek-başvuru
    (sabit demo id). Sonuç **sunucudan** gelir: başarı (SUBMITTED + sürüm),
    "zaten gönderildi" veya hata; **sahte onay üretilmez**. Makine denetimi FAIL
    bulsa da submit engellenmez (INV-16: makine sonucu kapı değildir, karar komisyonun).
  - `StudentOverview`: sabit `ok:false` onSend yerine gerçek `submitRevisionToCommission`.
  - `submit-revision.test.ts` (4 vitest): başarı + submit'in doğru sürümle çağrılması,
    zaten-gönderildi, workflow hatası (reason_code), ağ hatası; `screens.test.tsx`
    gönderim testi gerçek sunucu-sürümlü başarıyı doğrular. E2E `submit-revision.spec.ts`
    gerçek backend'e yazar (DRAFT→SUBMITTED), bağlantı hatası olmaz.
  - `npx playwright test` 4/4 PASS; `python scripts/gate.py` tam mod PASS=9;
    65 vitest PASS.
- TASK-016: Playwright uçtan uca (E2E) smoke testi + gate entegrasyonu.
  - `frontend/playwright.config.ts`: `webServer` hem backend'i (uvicorn `:8000`)
    hem frontend'i (Vite `:5173`) başlatır, hazır bekler ve kapatır; test kendi
    kendine yeterli ve tekrarlanabilir.
  - `frontend/e2e/audit-read-path.spec.ts` (3 test): öğrenci ekranı canlı
    özet + veri-güdümlü FAIL başlığı; komisyon ekranı 32 haneli gerçek run_id +
    "Uygun değil" filtresi → 1 madde; `page.route` ile API iptal edilince
    **dürüst "sonucu şu an alınamadı" hatası, sahte veri yok**.
  - `npm run test:e2e`; `vite.config.ts` vitest'ten `e2e/**` hariç tutuldu;
    `@playwright/test` dev bağımlılığı; `.gitignore` Playwright artefaktları.
  - `scripts/gate.py` tam moduna `frontend-e2e` eklendi; Playwright veya tarayıcı
    kurulu değilse dürüstçe `NOT_CONFIGURED` (fresh clone gate'i kırmaz).
  - `npx playwright test` 3/3 PASS (chromium headless, gerçekten koşuldu);
    `python scripts/gate.py` tam mod PASS=9.
- TASK-015: frontend audit OKUMA yolu gerçek backend'e bağlandı.
  - `frontend/src/lib/api.ts`: tiplenmiş `createAudit` / `getAuditResults` +
    `ApiError`. Ağ veya HTTP hatasında **sahte veri dönmez**; backend
    `reason_code`'u korunur.
  - `frontend/src/lib/useAuditLedger.ts`: denetimi (idempotent) oluşturup
    ledger'ı çeken TanStack Query hook'u; `fixture === null` ise sorgu çalışmaz
    (o revizyon için kayıt yok, sonuç uydurulmaz).
  - `vite.config.ts`: dev proxy `/api` → backend (varsayılan `:8000`); aynı
    kaynak, CORS yok, **backend değişmez**.
  - `CommissionReview` ve `StudentOverview` artık MOCK yerine canlı ledger'dan
    beslenir; **yükleme / hata / boş** durumları eklendi. Öğrenci "sıradaki iş"
    anlatısı veri-güdümlü (ilk FAIL maddesinden türetilir), sabit "Madde 4"
    metni kaldırıldı.
  - Backend kapalıyken ekran açık "sunucuya bağlanılamadı" durumu gösterir
    (dürüst raporlama; sessiz mock fallback yok).
  - `frontend/.env.example` + README quick start (backend + frontend birlikte).
  - 61 vitest PASS (6 yeni). Gerçek (mock'suz) backend teyidi TestClient ile:
    `missing-student-no` → 25 satır, M1 FAIL, 7 NOT_EVALUATED. Canlı
    tarayıcı+uvicorn E2E henüz koşulmadı.
- TASK-011 slice-c: workflow komut API endpoint'leri (`app/api/v1/applications.py`).
  - Komut başına bir POST: `POST /api/v1/applications` (create),
    `.../submit`, `.../validation/start`, `.../validation/finalize`,
    `.../decision`. Hepsi reject-by-default komut handler'ından geçer;
    hiçbir yeni domain mantığı eklenmedi, yalnızca HTTP yüzeyi.
  - Kimlik dev-only `X-Demo-Actor: "<actor_id>:<ROLE>"` header'ından `DemoActorProvider`
    ile çözülür. Gerçek login/secret/session YOK (Q-02 bekliyor); sahte permissive
    stub değil, açık dev kapısı (audit API ile aynı dürüst not).
  - Hata → HTTP eşlemesi: `AUTH_REQUIRED` 401, `FORBIDDEN` 403, `STALE_VERSION`/
    `IDEMPOTENCY_CONFLICT`/`INVALID_TRANSITION`/guard kodları (örn. `MISSING_FIELDS`,
    `ALREADY_EXISTS`) 409.
  - **Safe-denial**: var olmayan veya başkasına ait kayda komut 404 **değil 403**
    döner (audit API'nin aksine); kaynağın varlığı/sahibi sızdırılmaz (docs/04 §10).
  - Okuma (GET) ucu bu dilimde bilinçle yok: komut-only.
  - `create_app` in-memory (varsayılan) / SQLAlchemy (`IIMS_DATABASE_URL` set ise)
    handler'ı kurar; audit repo seçim deseninin eşi.
  - 15 HTTP sözleşme testi: tam yaşam döngüsü (DRAFT→APPROVED, versiyon 1→5,
    review kaydı), idempotent replay (200), CAS stale (409), D4 scope reddi
    (sahip olmayan/izinsiz 403), makine/insan ayrılığı (SYSTEM_ADMIN ve salt-okur
    reviewer karar veremez), safe-denial. Toplam 342 pytest PASS + 1 SKIPPED;
    mypy --strict temiz; gate tam mod PASS.
- TASK-014: yerleşik daraltılabilir ray, standart kart boşluğu, çizgisiz yüzey
  ve palet seçenekleri.
  - **Ölçek hatası düzeltildi**: `--sp-5` ve `--sp-7` tanımlı değildi ama dokuz
    yerde kullanılıyordu; tanımsız değişken geçersiz sayıldığı için bu
    bildirimler sessizce düşüyordu. İçerik alanının iç boşluğu 0'a iniyor,
    kartlar panel kenarına ve birbirine yapışıyordu. 20px/28px eklendi.
  - Ray artık yüzen kutu değil, panele yerleşik: dar 60px ↔ geniş 212px,
    seçim `localStorage`'da saklanır, `aria-expanded` ile duyurulur.
  - `--gap-card` (20px): tüm kart ızgaraları tek boşluğu kullanır.
    `BentoPopOut` artık kart sınırından taşmaz.
  - Arka plan çizgi dokusu, ray içindeki dikey hat ve kartlar arasındaki sekiz
    ayırıcı çizgi kaldırıldı; ayrım boşluk ve yüzey farkıyla kuruluyor.
  - Giriş sayfası ekrana sığar: 1440×900 ve 1280×720'de kaydırma olmadığı
    ölçüldü.
  - **Palet değişti (kullanıcı seçimi): Grafit & Zümrüt.** Üç seçenek ölçülmüş
    kontrastlarıyla sunuldu. Diğerleri `data-theme` ile açılır:
    `amber-night`, `ink-coral`, `campus-neon` (önceki varsayılan).
    Ölçüm ve gerekçe: `docs/DESIGN.md` §4.1.2.
  - `sem-warning` `#A66A08` → `#9D6407`: eski değer 4.00 ile yalnızca büyük
    metin eşiğini geçiyordu, artık AA normal metin eşiğinin üstünde (4.51).
  - Cam katman dolguları artık token'dan türer; palet değişince eski renkte
    kalmıyor.
- TASK-013: afiş katmanı, neon palet revizyonu, giriş sayfası ve yükleme ekranı.
  - `PosterWindow`: SVG `<mask>` ile dev harf pencereleri; harflerin içinde proje
    kendi vektör kampüs sahnesi görünür (gerçek fotoğraf yok — AGENTS.md).
  - Palet: `brand-acid` `#D7E75E` → `#DDFF33`; `brand-cyan` ve `brand-cobalt-neon`
    yalnızca koyu zemin için eklendi. `brand-cobalt` DEĞİŞMEDİ: neon mavisi krem
    zeminde AA eşiğinin altına düşüyor (ölçüm: `docs/DESIGN.md` §4.1.1).
  - `Landing` (`/`) ve `BrandLoader`: rol girişleri ve sentetik/yetkisiz uyarısı.
    Yükleme ekranında SAHTE ilerleme yok: yüzde ya da adım sayacı gösterilmez.
  - Rol ekranları `lazy` yüklenir (code splitting): yükleme ekranı gerçek bir
    bekleme süresini gösterir, uydurma değil.
  - Hareket kademesi: `BentoCard` varsayılanı `quiet`; ekran başına en fazla bir
    `focal` kart imlece tepki verir (DESIGN §10 "her öğeyi aynı oranda sallama").
- TASK-012 3D Bento-Grid mimarisi ve mikro-etkileşim katmanı
  (`frontend/src/components/`, `frontend/src/screens/`):
  - **Kabuk**: ince yüzen dikey ikon rayı (üstte marka işareti, ortada
    `layoutId` ile kayan kapsül göstergeli duraklar, altta bildirim/ayar) ve
    cam (`GlassPanel`) üst bar; sağda mesaj/bildirim/arama ve canlı durum
    halkalı kullanıcı bloğu. Durak göstergesi DESIGN §2'deki rota karakterini
    korumak için bir hat üzerinde durur.
  - **Bento ızgara**: `BentoGrid` (asimetrik 12 sütun), `BentoCard` (imleç
    duyarlı `rotateX`/`rotateY` eğim + imleci takip eden specular parlama),
    `BentoLayer` (`translateZ` ile kart içi paralaks), `BentoPopOut` (kart
    sınırından taşan görsel katman).
  - **Liquid glass katmanı**: `--glass-*` token'ları (24px bulanıklık,
    yarı saydam dolgu, üst kenarda `inset` ışık yansıması) ve `GlassPanel`.
    Tüm değerler mevcut marka token'larından türetilir; yeni renk eklenmedi.
  - **Mikro-etkileşimler**: `FanStack` (yelpaze açılımı), `AvatarGroup`
    (imleç mesafesine göre dock ölçekleme + ripple), `LiveDot` (nefes alan
    hale), `Odometer` (dikey kayan rakam), `NumberField` (odometer okuma +
    odak halkası), `Shake` (doğrulama titreşimi), `AnimatedCheckbox`
    (`stroke-dashoffset` ile çizilen tik), `Tabs` (kayan gösterge),
    `IconMorph` (dönerek dönüşen ikon), `TextDisperse` (karakterlere
    dağılarak kaybolan metin), `RowCard` (mini satır kartı), `SplineChart`
    (eğri grafik; aktif nokta 3D yükselme + parıltı), proje içi `icons`.
  - Yönetici ve öğrenci ekranları bento ızgaraya taşındı; komisyon ekranı
    DESIGN §3 "hassas teknik workbench" yoğunluğunu koruyarak cam yüzey,
    canlı durum, kopyalanabilir çalıştırma kimliği ve kayan filtre göstergesi
    aldı.
  - Öğrenci ekranına M26 iş günü **yerel ön kontrolü** eklendi: hiçbir yere
    gönderilmez, resmî değerlendirmenin yerine geçmediği ekranda yazılıdır.
  - `frontend/src/components/index.ts` envanteri yeni katmanlarla güncellendi.
  - 13 yeni test (`frontend/src/__tests__/interactions.test.tsx`): odometer'ın
    değeri metin olarak da sunması, `NumberField`'ın gerçek sayı girişi ve
    `aria-invalid` davranışı, `AnimatedCheckbox`'ın gerçek checkbox olması,
    `Tabs` tablist semantiği, `SplineChart` verisinin erişilebilir tablo
    olarak da bulunması.

- TASK-001 bootstrap altyapısı:
  - Kök `AGENTS.md` ve `docs/AGENT_BEHAVIOR_AND_ENGINEERING_STANDARDS.md`
    kanonik adlarıyla yerleştirildi (STAJ-* orijinalleri korunarak).
  - Minimal FastAPI backend (`backend/app/main.py`) ve liveness
    `GET /health` endpoint'i.
  - Merkezi yapılandırma modülü (`backend/app/core/config.py`).
  - Health endpoint için otomatik smoke test (`backend/tests/`).
  - Platformlar arası kalite kapısı (`scripts/gate.py`,
    `python scripts/gate.py --quick`).
  - `.gitignore`, secret içermeyen `.env.example`, `README.md`.
  - `docs/adr/ADR-0001-bootstrap-stack.md` (PROPOSED),
    `docs/IMPLEMENTATION-STATUS.md`.

- TASK-002 ilk deterministik kural dilimi entegre edildi
  (`backend/app/modules/intelligence/rules/`):
  - Typed sözleşme: `contracts.py` (ObservationState / Disposition / Decision /
    FieldObservation / PinnedContext / RuleCandidate; DECIDED ⇔ binary decision
    invaryantı).
  - Saf K validator'ları: M1 öğrenci no (`BR-EK1-001`), M2 öğrenci adı
    (`BR-EK1-002`), M4 öğrenci e-posta + cep telefonu (`BR-EK1-004`).
  - Versiyonlu reason katalogu (`reasons.py`) ve saf normalizasyon yardımcıları
    (`normalization/`).
  - 69 kural testi `backend/tests/unit/rules/` altına taşındı; `gate.py --quick`
    pytest kapsamına dahil oldu.
- TASK-002 slice-2 deterministik K kuralları entegre edildi (toplam 11/25 K):
  - M3 kimlik (`BR-EK1-003`, checksum + 99 uyruk), M5/M6/M16 boş-değil
    (`BR-EK1-005/006/016`), M11/M13/M14 E/H (`BR-EK1-011/013/014`), M12 tarih
    sırası (`BR-EK1-012`).
  - Yeni saf normalizasyon: `flags.py` (E/H), `dates.py` (tarih), `identity.py`
    (checksum/uyruk); `reasons.py`'ye yalnızca yeni kod + tam aksanlı TR metin
    eklendi (mevcutlar değişmedi).
  - 65 yeni kural testi eklendi; toplam pytest 135 (134 kural + 1 health) PASS.
- TASK-003 slice-3a iletişim + isim K kuralları entegre edildi (toplam 16/25 K):
  - M7 firma telefonu (`BR-EK1-007`, çoklu-numara OR + generic_phone),
    M8 firma e-posta (`BR-EK1-008`), M15 yetkili adı (`BR-EK1-015`, unvan
    grameri), M17 yetkili e-posta (`BR-EK1-017`), M18 yetkili telefonu
    (`BR-EK1-018`, dahili + yazılı firma telefonu).
  - Yeni normalizasyon: `contact.normalize_generic_phone` ve
    `contact.looks_like_extension`; `names.classify_supervisor_name` (unvan
    allowlist Doç./Dr. + noktalı tek harf istisnası).
  - M7/M8/M17/M18 için S1 kaşe istisnası (docs/07 §8.1) uygulandı; kaşe,
    PRESENT-geçersiz bir değeri asla kurtarmaz.
  - 53 yeni test; toplam pytest 188 (187 kural + 1 health) PASS.
- TASK-003 slice-3b takvim K kuralları entegre edildi (18/18 K tamam):
  - M21 yükleme son tarihi (`BR-EK1-021`, onay<=yükleme ve başlangıç-yükleme
    >= 20 takvim günü) ve M26 iş günü uygunluğu (`BR-EK1-026`, beyan=20 AND
    akademik pencere AND tam 20 iş günü).
  - Pinli takvim snapshot'ı (`calendars/snapshot.py`): S1 akademik pencereleri
    (2023-2027), tam tatiller (Kurban + 15 Temmuz + 30 Ağustos) ve inclusive
    `count_workdays` (Pazar hariç; Cumartesi bayrağa göre; tam tatil hariç).
    Kapsam bilinmeyen gün (kapsanmayan yıl / 2027 üst sınır / 28 Ekim yarım gün)
    iş günü uydurmaz, REVIEW'a yönlendirir.
  - 26 yeni test; toplam pytest 214 (213 kural + 1 health) PASS. §8.3'teki örnek
    sayıları (20/25/19) testle doğrulandı.
- TASK-004 slice-4a MOCK audit pipeline (docs/08 slice 3):
  - `rules/manifest.py`: 25 aktif kuralın manifesti (18 K / 4 V / 3 H; M23/M24
    hariç) ve mod başına yardımcılar.
  - `rules/audit/document.py`: `Ek1Document` - MOCK extractor'ın tipli gözlem
    sözleşmesi (gerçek PII yok, extraction spec değil).
  - `rules/audit/pipeline.py`: `run_k_audit` 18 K validator'ı uçtan uca çalıştırıp
    25 satırlık makine ledger'ı üretir (K karar + 7 V/H NOT_EVALUATED). Bu makine
    sonucu; komisyon/insan kararı ayrı.
  - `contracts.py`: `k_not_evaluated` yardımcısı (herhangi bir mod için).
  - 11 yeni test; toplam pytest 225 PASS. RE-X01 (25=18/4/3) + geçerli belgede
    18 K PASS doğrulandı.
- TASK-004 slice-4b evaluation metrics (docs/08 §8-9):
  - `evaluation/metrics.py`: `ConfusionCounts` / `EvaluationTally` / `BinaryMetrics`
    (FAIL = pozitif sınıf). Sıfır paydada metrik N/A (None) döner, 0/1 değil.
    Review/error/NOT_EVALUATED/eksik tahmin "availability failure" olarak ayrı
    sayılır; yanlış binary cevap sayılmaz.
  - `evaluation/join.py`: `join_and_tally` her beklenen hedefi tam bir kez
    muhasebeleştirir (scored / availability failure / excluded / unknown /
    version mismatch); `predictions_from_ledger` audit ledger'ını tahmin
    satırlarına uyarlar. Tahmin referans etiketini görmez.
  - 5 yeni test; toplam pytest 230 PASS. §9.2 worked example (EV-T14) + sıfır
    payda N/A (EV-T13) + uçtan uca ledger skorlama doğrulandı.
- TASK-004 slice-4c thin audit API + in-memory persistence (docs/03 §10):
  - Application katmanı (`modules/intelligence/application/`): immutable `AuditRun`
    (makine sonucu; insan/komisyon kararı alanı YOK, ADR-012), `AuditRepository`
    portu, `AuditService` (clock + id enjekte; `request_key` ile idempotent).
  - Adapters (`modules/intelligence/adapters/`): `InMemoryAuditRepository` (dev)
    ve isimli sentetik MOCK fixture kaydı (gerçek PII yok).
  - REST (`app/api/v1/audits.py`): `POST /api/v1/audits` (201 yeni / 200 idempotent),
    `GET /api/v1/audits/{run_id}`, `GET /api/v1/audits/{run_id}/results`; explicit
    request/response Pydantic şemaları. Run status PARTIAL (V/H NOT_EVALUATED).
  - `manifest.py`: `RULE_PACK_VERSION` ("S1-2026-10-17-v1") run snapshot'ına pinlenir.
  - 14 yeni test; toplam pytest 244 PASS.
  - BİLİNEN GAP: kimlik/yetki (BC-01) bu dilimde YOK; uçlar dev-only/unauthenticated.
    Sahte yetki kontrolü eklenmedi (sözleşme: simüle yetki iddiası yok). PostgreSQL/
    worker (ADR-003/004) ve gerçek upload/extraction (BC-04) ertelendi.
- TASK-004 slice-4d reference-label şeması + sentetik oracle (docs/08 §3-4, §6.2):
  - `evaluation/join.py`: `ConsensusProvenance` enum + `ReferenceLabel.consensus_provenance`.
  - `evaluation/reference.py`: §6.2 CSV şeması okuma/yazma; INCLUDED satırı binary
    karar zorunlu, non-INCLUDED satırda karar uydurulmaz (doğrulama ile).
  - `evaluation/oracle.py`: MOCK fixture'lar için elle yazılmış bağımsız oracle
    (production validator'ı ÇAĞIRMAZ; provenance SYNTHETIC_ORACLE; K kuralları).
  - 8 yeni test; toplam pytest 252 PASS. CSV round-trip + docs örnek satırı +
    uçtan uca oracle skorlama (valid → acc 1.0; defect → FAIL doğru yakalanır).
- Q-08 veri politikası kararı: `docs/adr/ADR-0002-data-strategy.md` - bu dönem
  Strateji D (sentetik-önce + izinli gerçek sonra); gerçek/anonim veri hoca +
  kurum yazılı izni gelene kadar BLOCKED.
- TASK-004 slice-4e SQLAlchemy audit repository (docs/05 intelligence alt kümesi):
  - `sqlalchemy` bağımlılığı eklendi.
  - `adapters/sql/`: indirgenmiş `audit_runs` + `audit_rule_results` şeması
    (cross-context FK yok; dialect-nötr tipler) ve `SqlAlchemyAuditRepository`
    (atomik parent+child yazımı, lossless round-trip, INV-11 okumada yeniden
    doğrulanır).
  - `create_app(audit_repository=...)`: saklama enjekte edilebilir; API katmanı
    in-memory veya SQLAlchemy adapter ile değişmeden çalışır.
  - 7 yeni test; toplam pytest 259 PASS. In-memory SQLite ile round-trip,
    idempotency ve API-üzerinden kalıcılık doğrulandı.
  - ERTELENDİ: psycopg + Alembic migration + canlı Postgres doğrulaması (ARCH-T11),
    Postgres JSONB/uuid/namespace ve docs/05 cross-context FK'ler.
- TASK-005 sentetik dataset generator (gözlem-katmanı; docs/08 §4-5):
  - `backend/research/generators/ek1_synth/`: senaryo modeli (`model.py`), senaryo
    katalogu (`scenarios.py`), baseline + varyant kurucu (`builders.py`), bağımsız
    oracle (`oracle.py`, production validator'ı ÇAĞIRMAZ), grup-katmanlı seed'li
    split (`split.py`), manifest + reference CSV (`manifest.py`), dataset birleştirme
    (`dataset.py`) ve CLI (`build.py`).
  - Kapsam: 18 K kuralının tamamı için gözlem-katmanı `Ek1Document` + `ReferenceLabel`
    üretimi (anchor tüm-PASS + kural başına çoklu kontrollü varyant). 48 belge;
    18/18 kuralda FAIL desteği (36 FAIL satırı: missing/format/invalid/checksum/
    year-out), 11 kuralda AMBIGUOUS (17 satır; M26 coupling'den 6). PDF/render ve
    V/H görsel fixture'ları Q-05/Q-07'ye bloke; slice-4'e ertelendi.
  - Grup-bazlı parametrik baseline (`profiles.py`): her origin group kendi
    deterministik, S1-geçerli sahte kimlik/kurum/iletişim profiliyle (TC checksum
    bağımsız üretilir) üretilir -> gruplar arası belgeler farklı content-hash,
    near-duplicate yok (ADR-0003). Tarih penceresi bilinçli sabit (coupling; ertelendi).
  - İzolasyon/coupling validator'lara karşı doğrulandı: M7/M8/M17/M18 PRESENT-geçersiz
    değerle FAIL (boş+stamp yok = muhafazakar REVIEW); M12 (ters tarih) ve M13 (boş
    cumartesi) M26'yı çözülemez yapar -> M26 AMBIGUOUS; M21/M26 kendi izole alanlarından.
  - AMBIGUOUS ground-truth (Q-06): oracle binary truth uydurmaz; satır UNKNOWN
    eligibility ile coverage'a yazılır, asla skorlanmaz (docs/08 §8).
  - 14 yeni test; toplam pytest 273 PASS. EV-T04 (seed determinizmi), EV-T05
    (oracle = gerçek validator; istenmeyen ikinci hata yakalanır), EV-T02 (split
    grup bütünlüğü) + CSV round-trip + uçtan uca perfect skorlama doğrulandı.
  - Generator `backend/` altında tutuldu ki tek kalite kapısı (ruff/mypy-strict/
    pytest) kapsasın (docs/08 §12 "mevcut ağaca uy"); `[tool.mypy] files`'a
    `research` eklendi. CLI çıktısı git-ignored `private-data/` altına yazılır.
- TASK-006 evaluation rapor çıktısı (docs/08 §9, §12):
  - `backend/research/reporting/`: saf hesap (`report.py`, per-rule + micro tally),
    CSV/JSON serileştirme (`render.py`) ve CLI (`build_report.py`).
  - `evaluate_dataset` sentetik dataset'i K-audit'ten geçirip bağımsız referans
    etiketleriyle join eder; her kuralı tek tek (rule_code'a göre `join_and_tally`)
    ve havuzlanmış (micro) olarak tally'ler. app/ katmanına dokunmaz.
  - AMBIGUOUS/EXCLUDED reason-code kırılımı etiketlerden doğrudan sayılır:
    `coverage.csv` UNKNOWN kapsamayı reason bazında raporlar (ADR-0003 taahhüdü).
  - Tanımsız metrik (payda sıfır) CSV'de `NA`, JSON'da `null` olarak yazılır; asla
    yanıltıcı 0/1 değil (docs/08 §9.1).
  - Split-aware: `evaluate_by_split` her split'i (DEV/BENCHMARK/HOLDOUT) kendi
    alt-kümesinde `evaluate_dataset` ile puanlar (grup bütünlüğü korunur); `label_support`
    her (kural, split) için PASS/FAIL/AMBIGUOUS referans sayımını tam 18x3 grid olarak
    verir. `split_metrics.csv` + `support.csv` eklendi.
  - CLI 6 dosya üretir (`run_config.json`, `summary.json`, `per_rule_metrics.csv`,
    `coverage.csv`, `split_metrics.csv`, `support.csv`) git-ignored
    `results/ek1-synth-<seed>/` altına; seed=20261230 için micro: n_expected 864,
    n_eligible 847, tp 36, fp/fn 0, coverage 1.0000 (generator kendi-tutarlı ->
    skorlanan çiftler mükemmel). Bulgu: grup bütünlüğü nedeniyle bir kuralın FAIL
    desteği tek bir split'te toplanır (per-split per-rule recall ancak o split'te
    kestirilebilir); kural başına çoklu bağımsız grup gerektirir (ADR-0003).
  - 20 yeni test; toplam pytest 293 PASS (report per-rule/micro mutabakatı +
    split toplamları + support grid, render round-trip + NA + split/support CSV,
    CLI dosya-sistemi smoke).
- TASK-007 kural-katmanlı replikasyon (dataset ölçek; ADR-0003 Karar 5 çözümü):
  - Her senaryo şablonu `REPLICAS_PER_TEMPLATE=3` bağımsız gruba kopyalanır; her
    replika kendi profiliyle (`profile_for_group(replica_id, seed)`) üretilir ->
    farklı content-hash, duplicate/leakage yok. 48 -> 144 belge.
  - `split.py`'ye `assign_splits_stratified` eklendi: her şablonun bir replikası
    DETERMINISTIK olarak her split'e düşer (seed'li split permütasyonu). Grup
    bütünlüğü korunur (bütün grup tek split'te). Sonuç: her kuralın FAIL desteği
    DEV/BENCHMARK/HOLDOUT'ta garanti; split oranı eşit üçte bir (48/48/48).
  - Yeni invaryant testi: her FAIL'li kural her split'te FAIL desteğine sahip
    (`test_every_rule_has_fail_support_in_every_split`). Sabitler
    `REPLICAS_PER_TEMPLATE`'e bağlandı. EV-T05 144 belgenin tümünde yeşil.
  - `assign_splits` (eski 50/25/25 rastgele strateji) korundu ve test edilmeye
    devam ediyor; üretim artık stratified kullanır. Toplam pytest 294 PASS.
- TASK-008 tarih penceresi çeşitlemesi (ADR-0003 Karar 2 tarih kuyruğu):
  - `profiles.py`'ye `DateWindow` + `VALID_WINDOWS` (3 elle-doğrulanmış 2026 penceresi:
    03.08-28.08, 20.07-14.08, 17.08-11.09; hepsi tam 20 işgünü, cumartesi hariç,
    akademik pencere içinde, approval<=upload, start>=upload+20 gün) + `window_for_group`.
  - Her grup penceresini deterministik seçer (`profile_for_group` gibi) -> start/end/
    approval/upload artık gruplar arası çeşitli -> ek content-hash ayrışması.
  - Pencere-bağımlı senaryolar (M12 start/end, M21 approval override eder) kanonik
    pencereye (W0) sabitlenir; bu `_is_date_pinned` ile senaryolardan OTOMATIK türetilir
    (elle liste drift etmez). Diğer tüm gruplar (M13/M26 dahil; varyantları pencere-
    bağımsız) çeşitlenir.
  - Pencereler elle doğrulandı ve EV-T05 ile 144 belgenin tümünde yeniden doğrulanır;
    ayrı `test_windows.py` her pencerenin all-PASS baseline verdiğini açıkça test eder.
    Oracle bağımsızlığı korundu (generator takvim mantığını yeniden yazmaz).
  - 4 yeni test; toplam pytest 298 PASS. seed=20261230'da 3 pencere de kullanılır
    (46/58/40 belge); micro metrikler değişmedi (tp 108, fp/fn 0).

- TASK-004 slice-4f PostgreSQL deploy: Alembic migration + psycopg sürücüsü
  (slice-4e'nin ertelediği ARCH-T11; ADR-0004):
  - `app/core/config.py`'ye `IIMS_DATABASE_URL` (yalnız env'den, parola repoda yok).
  - `adapters/sql/engine.py` `build_engine` (`pool_pre_ping=True`, tembel bağlantı).
  - `create_app` opt-in: URL set ise `SqlAlchemyAuditRepository`, değilse in-memory
    (geriye uyumlu); şema Alembic'in işi, `create_app` tablo yaratmaz.
  - `backend/alembic/` + `alembic.ini`: tek head, `0001_initial_audit` iki tabloyu
    `tables.py` metadata'sıyla birebir kurar; `env.py` URL'i config'ten alır (ini'de sır yok).
  - `pyproject.toml`'a opsiyonel `postgres` extra (`psycopg[binary]` + `alembic`);
    çekirdek bağımlılık değil, gate SQLite ile offline kalır. `.env.example` DB bölümü aktif.
  - `test_alembic_migration.py`: upgrade+downgrade geçici SQLite'ta GERÇEKTEN koşar ve
    şemanın adapter metadata'sıyla kolon-kolon eşleştiğini doğrular (drift koruması).
  - `test_postgres_smoke.py`: opt-in (`IIMS_TEST_DATABASE_URL` throwaway PostgreSQL);
    gate'te SKIPPED. Gerçek PostgreSQL smoke'u bu dilimde KOŞULMADI (ADR-0004 sınır notu).
  - 1 yeni test + 1 opt-in skip; toplam pytest 299 PASS + 1 SKIPPED; gate --quick yeşil.

- TASK-011 workflow/auth omurgası - başvuru yaşam döngüsü + DEMO yetkilendirme
  (BC-01/03/06; docs/04 WF-001 PROPOSED; ADR-0005):
  - Yeni `app/core/auth.py` (BC-01): `Role`/`Permission`/`Actor` + `DemoActorProvider`
    (dev-only `"id:ROLE"` token, sır/kripto yok). Rol->permission haritası DEMO.
  - Yeni modül `app/modules/workflow/`: immutable `Application` aggregate (docs/02 §7.1
    13 durum) + `CommissionReview` (BC-06) + komutlar (Create/Submit/StartValidation/
    FinalizeValidation/ApplyReviewDecision) + reject-by-default geçiş tablosu.
  - Reject-by-default komut motoru (docs/04 §8.1): permission -> idempotency (G-17) ->
    load -> nesne scope -> version (G-02 optimistic) -> geçiş -> guard -> compare-and-set.
    D4 kuralı: identity + permission + nesne scope; salt rol yetmez. Hiçbir AI çağrısı yok.
  - Makine/insan ayrılığı yapısal: APPROVED'a giden tek yol yetkili `ApplyReviewDecision`;
    AuditRun'a bağlanmaz (FinalizeValidation state-only). SYSTEM_ADMIN karar zorlayamaz.
  - In-memory adapter + idempotency store (SQLAlchemy/Alembic + API takip dilimi).
  - 23 yeni test (WF-T03 ownership, WF-T04 auto-approve yok, WF-T08 idempotent replay,
    WF-T20 privilege); toplam 322 pytest PASS + 1 SKIPPED; gate --quick yeşil; mypy strict temiz.
  - Kapsam dışı (DEMO/sentetik): gerçek login/secret, admin/active/post geçişleri, resmi
    politika seed'i, gerçek PII, DB. WF-001 PROPOSED, Q-02 bekliyor.

- TASK-011 slice-b workflow persistansı (SQLAlchemy + Alembic; TASK-011 DB ertelemesi):
  - `app/modules/workflow/adapters/sql/`: `tables.py` (`workflow_applications` +
    `workflow_commission_reviews` + `workflow_idempotency`, dialect-nötr) +
    `SqlAlchemyApplicationRepository` + `SqlAlchemyIdempotencyStore`.
  - `update` gerçek compare-and-set: `UPDATE ... WHERE version = expected`, `rowcount == 0`
    ise `StaleVersionError` (optimistic concurrency gerçek DB'de kanıtlandı); reviews aynı
    transaction'da yeniden yazılır.
  - Alembic `0002_workflow` (down_revision `0001_initial_audit`); `env.py target_metadata`
    artık `[audit, workflow]`. `test_alembic_migration` audit revizyonuna izole edildi.
  - 6 yeni test (handler ile uçtan uca round-trip, gerçek CAS stale reddi, idempotent
    replay, migration head = workflow metadata). Toplam 327 pytest PASS + 1 SKIPPED;
    gate --quick yeşil; mypy strict temiz (88 dosya). API endpoint hâlâ ertelendi.
- `docs/DESIGN.md` — "Kampüs Rotası Tasarım Sistemi" (v1.0) tasarım sözleşmesi
  repoya eklendi. Önceki CHANGELOG/status kayıtları "DESIGN §4/6/10" diye bu
  belgeye atıf yapıyordu ama belge repoda yoktu; tutarsızlık giderildi.

- TASK-010 frontend ilk dilim - Kampüs Rotası tasarım sistemi (`frontend/`):
  - Yeni React 19 + TypeScript + Vite 7 SPA (docs/03 §5 kararı): React Router 7
    (`/student`, `/commission`, `/admin`), TanStack Query 5 (henüz bağlı değil),
    Motion (`motion/react`), design tokens tabanlı erişilebilir CSS Modules.
  - Design tokens (`src/styles/tokens.css`): DESIGN §4 marka paleti + AYRI
    semantik renkler, §5 tipografi ölçeği, §6 spacing/radius/gölge, §10 motion
    süreleri. `prefers-reduced-motion` süreleri sıfırlar, işlevi korur.
  - Tipografi: Manrope + IBM Plex Sans `@fontsource` ile **yerel** sunulur
    (runtime CDN bağımlılığı yok); `latin-ext` alt kümesi Türkçe karakterleri
    kapsar, her ikisi de OFL lisanslıdır.
  - Ortak bileşenler: AppShell (dikey rota rayı navigasyonu), Button (4 varyant
    + loading/disabled/error), StatusBadge (metin+ikon+renk), Card, Section +
    EmptyState, RouteLine/RouteNode, DocumentStack (katmanlı CardSwap; otomatik
    döngü KAPALI, klavye + liste alternatifi), VersionStack, StackedBars
    (erişilebilir tablo alternatifiyle), Upload, SendRouteButton,
    AnimatedGradientText, DemoBanner.
  - Üç temsilî ekran: Öğrenci Genel Bakış, Komisyon Belge İnceleme, Yönetici
    Genel Bakış.
  - `src/mock/audit.ts` backend audit DTO'sunu birebir yansıtır (25 kural,
    18 K/4 V/3 H, kanonik manifest sırası, V/H NOT_EVALUATED, run status
    PARTIAL). `src/mock/schematic.ts` gerçek PDF değil; açıkça "şematik alan
    haritası" olarak işaretlenmiş teknik çizimdir.
  - Dürüstlük davranışları: gönderme kontrolü backend yokken **sahte başarı
    göstermez**, gerçek hatayı bildirir; yetkisiz yönetim işlemleri devre dışı
    ve sebebi yazılı; denetim kaydı olmayan revizyon **başka** bir revizyonun
    sonucunu göstermez; bilinmeyen rota aşamalarına uydurma progress atanmaz.
  - Doğrulama (fiilen çalıştırıldı): `npm run lint` (tsc -b) temiz,
    `vitest run` **24 test PASS**, `vite build` başarılı. Chromium ile 3 ekranın
    masaüstü + mobil render'ı alındı, konsol hatası yok. Playwright E2E akış
    testi yazılmadı.

- 3D derinlik, katmanlı gölge ve fizik tabanlı hareket (DESIGN §10):
  - `Tilt3D` — imleç takipli 3D eğim. Ham imleç konumu doğrudan uygulanmaz,
    `useSpring` ile yumuşatılır; yüzey imlece kütle gibi gecikmeli uyar.
  - `CardSwap` — genel katmanlı kart geçişi: 3D sahne, yay ile katman kayması
    ve **hıza duyarlı** sürükleme (mesafe eşiği aşılmasa da hızlı fırlatma
    kartı çevirir). `DocumentStack` artık bunun ince bir kullanımı.
  - Katmanlı gölge token'ları: her basamak temas + orta + ambient katmandan
    oluşur; yeni `--shadow-lift` ve `--perspective`.
  - Navigasyonda etkin durak göstergesi `layoutId` ile duraklar arasında
    **kayar** (beliren/kaybolan ayrı yüzey değil).
  - `RouteLine` ve `StackedBars` yay ile sırayla yerleşir (stagger).
  - §10 "her öğeyi aynı oranda sallama": `CardSwap` `deep`/`calm` derinlik
    kademesi alır, `Card` eğimi varsayılan **kapalı**.
  - `prefers-reduced-motion`: hem JS (`springFor`) hem CSS tarafında eğim,
    sürükleme ve parlama kalkar; işlev, gezinme ve etiketler aynen kalır.
- Bileşen adlandırması kanonik envanterle hizalandı:
  `AnimatedGradientText` → `GradientText`, `SendRouteButton` →
  `RouteSendButton`; `src/components/index.ts` tek giriş noktası olarak eklendi.
- Afiş teması entegrasyonu (kampüs afişi referansı, **palet sabit**):
  - `CampusPoster` — projeye özgü, tamamen vektörel posterize kampüs
    illüstrasyonu (kum taşı bina + bulut katmanı + ön plan yaprakları).
    Ton basamakları yeni renk eklenerek değil, mevcut `docs/DESIGN.md` §4.1
    token'larının opaklık varyantlarıyla üretilir; asit sarısı §4.1 gereği
    yalnızca birkaç ışıklı pencerede ve ince bir silmede kullanılır.
    Dekoratiftir, `aria-hidden`.
  - `Ribbon` — afişteki eğik/çentikli banner etiketin karşılığı; öğrenci
    hero'sunda eyebrow yerine geçer. Taşıdığı metin gerçek bağlam bilgisidir.
  - Sayfa ve navigasyon rayı arka planı nokta ızgaradan afişteki yelpaze/yaprak
    çizgi dokusuna geçti (çok düşük kontrast, okunurluğu etkilemez).
  - Yerleşim, ekran yapısı ve bileşen sözleşmeleri **değişmedi**; tema bir
    aksan katmanı olarak eklendi.

### Changed
- **Karşılama ekranına teknik pafta dili**: ince blueprint ızgarası, kenarlarda
  ölçü çizgileri ve sağ altta mühendislik antet kutusu (proje, kural paketi,
  revizyon, demo). Yazılan ölçü (900 × 560) afiş sahnesinin **gerçek** koordinat
  sistemidir; revizyon tarihi `RULE_PACK_VERSION`'ın **içinden** ayrıştırılır
  (`lib/rulepack.ts`) ve ayrıştırılamazsa satır hiç gösterilmez — tahmini tarih
  yazılmaz. Demo uyarısı afişin alt köşe etiketinden antete taşındı: iki yerde
  birden durunca aynı cümle sağ alt köşede iki kez yazılıyor ve üst üste
  biniyordu.
- **Açılış sahnesine altıncı faz: "Süreç hattı"** — başvurunun durum makinesi
  bir baskı devre kartı gibi çizilir, sinyal düğümden düğüme akar.
  - Veri `frontend/src/lib/flow.ts`te ve **backend'deki gerçek geçiş tablosunun**
    (`app/modules/workflow/transitions.py`) aynısıdır; örnek/uydurma bir staj
    akışı değildir. TR etiketler `lib/status.ts`ten üretilir, ikinci bir sözlük
    yoktur.
  - **Makine denetimi bir geçiş değildir**: kesik çizgiyle, ayrı renkte ve
    "kanıt — karar değil" notuyla çizilir. Kararı komisyon verir (AGENTS.md).
  - Geçiş tablosunda karşılığı olmayan durumlar (ADMIN_PENDING, ACTIVE, …)
    **bağlı olmayan pad** olarak, "tanımlı · bu dilimde bağlı değil" notuyla
    gösterilir — tanımlı olmak uygulanmış olmak değildir.
  - Son fazda sağ HUD okuması boylam/enlem/ölçek yerine şemanın gerçek düğüm ve
    geçiş sayısını yazar: kamera artık küre üzerinde değil.
  - Portre ekranda şema **dik** çevrilir; yatay düzen 390 piksele sığmıyor ve
    düğüm etiketleri üst üste biniyordu.
- **Sahne disiplini**:
  - Süre 8,5 sn → **10,2 sn** (yeni faz ~2,2 sn; önceki fazların mutlak süresi
    büyük ölçüde korundu).
  - Faz sınırları tek kaynağa (`AT`) bağlandı; katman pencereleri ve kamera
    ilerlemeleri artık sayıyı iki yerde taşımıyor.
  - **Üç katmanlı zamanlama** (`LAYER_DELAY` + `layer()`): faz içinde önce
    zemin, sonra çizgiler, en son metin. Üçü de aynı easing ailesini (`ease`,
    smoothstep) kullanır; sahnenin kapanış sönmesi de `--ease-exit`ten
    `--ease-emphasized`e alındı.
  - "Geç" düğmesi **"Atla"** oldu.
- **`prefers-reduced-motion: reduce` davranışı değişti**: sahne artık hiç
  atlanmıyor, **statik tek kare** olarak gösteriliyor (devre şemasının
  tamamlandığı an), ~2,2 sn durup kendiliğinden kapanıyor. Animasyon döngüsü
  hiç kurulmaz. Tarayıcıda doğrulandı: 700 ms arayla alınan iki ekran görüntüsü
  **piksel olarak aynı**.
- **Düzeltme: 2B canvas bağlamı alınamadığında açılış sahnesi hiç kapanmıyordu.**
  `getContext("2d")` null dönünce efekt erken çıkıyor, zamanlayıcı hiç
  kurulmuyordu; kullanıcı boş bir örtünün arkasında yalnızca Atla düğmesiyle
  kalıyordu. Çizim ile zamanlama ayrıldı: bağlam yoksa çizim atlanır, süre
  aynen işler.
- **Sistem geneli HUD teması** (kullanıcı isteği): açılış sahnesi ve karşılama
  ekranındaki "teknik çizim / nişangah" dili tüm panellere seyreltilmiş olarak
  yayıldı. Ekran ekran yama yerine **paylaşılan bileşenlerden** dağıtıldı.
  - `frontend/src/styles/hud.css`: **yeni** ortak katman, `base.css`'ten
    yüklenir. `--hud-line` / `--hud-arm` / `--hud-inset` değişkenleri ve
    `.hud-corners` (köşe ayraçları), `.hud-ticks`, `.hud-mark` (etiket
    işareti), `.hud-readout` / `.hud-key` / `.hud-value`, `.hud-nums`,
    `.hud-on-ink` sınıfları. Köşe ayraçları **fazladan DOM olmadan**, tek bir
    örtü sözde-öğesi üzerinde sekiz `linear-gradient` ile çizilir.
  - `Section` (her paneldeki bölüm başlığı): etiketin önünde ayar işareti,
    başlık çizgisinin iki ucunda ölçü işareti; boş durum kutusuna köşe
    ayraçları.
  - `AppShell`: üst bara köşe ayraçları — üç panelin tamamında görünür.
  - `Bento`: **koyu** kartlara köşe ayraçları (açık kartlara değil; hepsine
    koymak gürültü olurdu). `Glass`/`Card` koyu yüzeylerinde çizgi neon tarafa
    geçer.
  - Öğrenci ve yönetici panellerindeki 14 kart etiketi ortak `.hud-mark`
    işaretini aldı; `/giris` ekranı karşılama ekranıyla aynı nişangah
    çerçevesini aldı.
  - **Hepsi dekoratiftir**: hiçbir veri, ölçüm, durum veya karar bu katmandan
    okunmaz; kaldırıldığında ekranlarda eksik bilgi kalmaz (AGENTS.md).
    `.hud-readout` yalnızca biçim verir, içerik üretmez.
  - Çizgi görünürlüğü HUD açık/kapalı iki render'ın **piksel farkı** alınarak
    ölçüldü (1125 piksel): çekirdek (p90) açık yüzeyde **3.13**, koyu yüzeyde
    **3.39**; düşük değerler 1px çizginin kenar yumuşatma saçağı. Dekoratif
    oldukları için 1.4.11 eşiği (3.0) zorunlu değil, yine de üstünde.
- **Düzeltme: `AppShell.module.css`'te tanımsız `var(--fs-body-sm)`** (kullanıcı
  isteği; daha önce kapsam dışı bırakılmıştı). Ölçekte böyle bir token yok
  (`display-lg`, `heading-lg/md/sm`, `body-lg`, `body-md`, `label` — DESIGN
  s.5), bu yüzden `.wordmark` (412) ve `.stationLabel` (460) bildirimleri
  sessizce düşüyor, ikisi de gövdeden miras alıp **15,6px** çiziliyordu.
  - Doğru boyut ölçülerek saptandı: ray DARALTILDIĞINDA aynı durak metnini
    gösteren ipucu balonu zaten `--fs-label` + `--fw-semibold` kullanıyor;
    daralt/genişlet satırı da `--fs-label`. İkisi de `--fs-label`'a alındı, ray
    açıkken ve kapalıyken aynı ölçüye oturuyor.
  - **Görünür değişiklik:** rayda "Kampüs Rotası" ve durak adları 15,6px →
    **13px**. Kontrast ölçüldü (13px normal metin, AA eşiği 4.5): marka yazısı
    16.01, pasif durak 9.11, aktif durak (koyu mürekkep / asit hap) 10.72.
  - Tüm stil dosyaları tarandı; **başka tanımsız değişken kalmadı**.
- **Karşılama ekranına da HUD katmanı eklendi** (kullanıcı isteği): açılış
  sahnesi sönünce kadraj değişmiyormuş gibi olsun diye nişangah dili afiş
  ekranında da sürüyor.
  - `frontend/src/screens/Landing.tsx` (+ `.module.css`): ekran kenarında soluk
    teknik çerçeve, dört köşe ayracı, kenar ortalarında ayar işaretleri; sağ
    üstte **kural paketi sürümü**, sol altta Balıkesir okuması. Afişin kendi
    etiketleri sol üst ve sağ altta olduğu için çakışma yok.
  - Sağ üstteki değer **gerçek** (`RULE_PACK_VERSION`), bu yüzden ekran
    okuyucudan gizlenmez; çerçeve ve koordinat okuması dekoratif olduğu için
    `aria-hidden`. Uydurma ölçüm veya sistem durumu gösterilmez (AGENTS.md).
  - Kontrast en kötü durum için hesaplandı (okuma kutusu %86 opak, arkasında
    afişin açık harf yüzeyi): en düşük **6.94**, AA eşiği 4.5'in üstünde.
  - Yeni test: HUD gerçek sürümü yazıyor ve ekranda hâlâ tek bağ, tek başlık
    var (89 → 90 test).
- **Düzeltme:** `Landing.module.css`'te `var(--sp-10)` kullanılıyordu; ölçekte
  yok (1-8, 12, 16). Tanımsız değişken `clamp()`'i geçersiz kıldığı için
  `top/right/bottom/left` bildirimleri sessizce düşüyor ve iki HUD okuması da
  sol üste yığılıyordu. `--sp-12` ile düzeltildi. **Aynı sınıf hata
  `AppShell.module.css` 412 ve 460. satırlarda duruyor** (`--fs-body-sm`
  tanımsız) — kapsam dışı bırakıldı.
- **Açılış sahnesi zenginleştirildi: katman geçişlerine sinematik + bilgisayar
  mühendisliği motifleri** (kullanıcı isteği). Süre 6,8 sn → **8,5 sn**
  (kullanıcı isteği): aynı tempoda okunacak şey fazlaydı. Sahne yine her an
  atlanabilir, `prefers-reduced-motion`'da hiç çalışmaz.
  - `frontend/src/components/ApproachScene.tsx`: katmanlar artık sert
    kesilmiyor, pencere fonksiyonuyla birbirine karışıyor. Evrende yıldız
    çizgileri (hız izi), nebula bulutları, **çizge olarak takımyıldızlar**
    (düğüm + kenar + `G = (V, E)` / `O(log n)` / `heap` etiketleri) ve süzülen
    ikili basamak tozu; güneş sisteminde **teknik çizim** yörüngeler (kesik
    çizgi, `orbit[i]` dizi etiketi, iz kuyruğu) ve Dünya'ya "HEDEF" nişan
    ayracı; Dünya'da paralel/meridyen tel kafesi ile **düğüm ağı** (büyük daire
    yayları üzerinde yürüyen paketler); Türkiye konturu plotter gibi **kendini
    çizer**, köşeleri işaretlenir, çevresine ölçü çerçevesi ve gerçek köşe
    sayısı yazılır; Balıkesir'de artı nişangah ve koordinat okuması.
  - `frontend/src/components/ApproachScene.module.css`: **HUD katmanı** - üst/alt
    sinematik bantlar, kenar karartması, faz değişiminde canlanan köşe
    ayraçları, faz sayacı (`01 / 05`) ve mühendislik karşılığı (ADRES UZAYI,
    ÇİZELGELEYİCİ, DÜĞÜM AĞI, ALT AĞ, UÇ DÜĞÜM), canlı kamera okuması.
  - Tüm HUD yazıları `aria-hidden`; **"Geç" düğmesi erişilebilirlik ağacında
    kalır** (kök `aria-hidden` denendi, düğmeyi de düşürdüğü için geri alındı,
    testle korunuyor). `prefers-reduced-motion` davranışı değişmedi: sahne hiç
    çalışmaz.
  - HUD'daki sayılar **sahnenin kendi kamera değerleri** (boylam/enlem/ölçek) ve
    konturun gerçek köşe sayısıdır; uydurma ölçüm veya sistem durumu
    gösterilmez (AGENTS.md dürüstlük sınırı).
  - `frontend/src/lib/geo.ts`: `toVec` / `toLonLat` / `slerpLonLat` (büyük daire
    örneklemesi) ve `window4` (katman geçiş penceresi) eklendi.
- **Karşılama ekranı (`/`) yalnızca afişe indirildi ve önüne bir açılış sahnesi
  eklendi** (kullanıcı isteği). Ekranda afişten başka hiçbir şey yok: tüm
  görünümü kaplayan koyu mürekkep alan, içinden kesilmiş BAUN harf pencereleri,
  köşe etiketleri ve tek bir giriş bağı.
  - `frontend/src/screens/RoleSelect.tsx` (+ `.module.css`): **yeni ekran**,
    `/giris`. Başlık, demo uyarısı ve üç rol kartı buraya taşındı — metinler
    birebir korundu, hiçbir cümle kısaltılmadı. Demo uyarısının tam metni rol
    seçilmeden ÖNCE okunur (AGENTS.md dürüstlük sınırı). Karşılama ekranına
    dönüş bağı var.
  - `frontend/src/components/ApproachScene.tsx` (+ `.module.css`): **yeni
    bileşen**, canvas üzerinde evren → güneş sistemi → Dünya → Türkiye → BAÜN
    yaklaşma sahnesi (süre için yukarıdaki maddeye bakın). Sahne **tamamen
    dekoratiftir**: hiçbir bilgi,
    ölçüm veya karar taşımaz. `prefers-reduced-motion: reduce` seçiliyse HİÇ
    çalışmaz; her an görünür bir "Geç" düğmesi ve Esc ile atlanır; sekme başına
    bir kez oynar (`sessionStorage`).
  - `frontend/src/lib/geo.ts`: **yeni**, sahnenin kaba vektörel coğrafyası
    (kıta konturları, Türkiye silueti, Balıkesir noktası) ve ortografik
    izdüşüm. Gerçek fotoğraf/uydu görüntüsü veya dış varlık kullanılmadı
    (AGENTS.md veri sınırı). Veri **dekoratiftir**, kartografik doğruluk veya
    resmî sınır iddiası taşımaz. Yakın planda kaba kıta konturları söndürülür
    ki yanlış kıyı çizgisi gibi okunmasın.
  - `frontend/src/components/PosterWindow.tsx`: yeni `fit` prop'u
    (`slice` varsayılan | `meet`). Dar ve uzun ekranda `slice`, "BAUN"un
    yalnızca ortasını bırakıp kelimeyi okunmaz hale getiriyordu; karşılama
    ekranı en-boy oranına göre seçim yapar. Diğer kullanımlar değişmedi.
  - `frontend/src/App.tsx`: `/giris` rotası eklendi.
  - Testler: `landing.test.tsx` iki ekrana bölündü (karşılama + görünüm
    seçimi); sahnenin atlanabilirliği ve hareket azaltmada hiç çalışmaması
    test edildi. `geo.test.ts` eklendi (izdüşüm matematiği, kapalı konturlar,
    zamanlama yardımcıları). Toplam 72 → **89 test**, hepsi PASS; tsc ve
    build temiz.
- **Giriş sayfası (`/`) karşılama ekranı olarak yeniden tasarlandı.** Afiş
  kompozisyonu artık yalnızca üst bant değil, sayfanın tamamıdır: tek ve
  kesintisiz koyu mürekkep alan (`--surface-ink-2`), içinden kesilmiş BAUN harf
  pencereleri, aynı alanın üzerinde duran başlık, demo uyarısı ve üç rol girişi.
  Önceki sürümde bandın altında ayrı bir açık zemin başlıyor ve sayfa iki kopuk
  blok gibi duruyordu.
  - `frontend/src/screens/Landing.module.css`: sayfa ızgarası `auto / 1fr`
    oldu — afiş kendi ölçüsünü alır, metin + rol girişleri kalan alanda dikey
    ortalanır (eski düzende bandın `max-height`'i ile satır yüksekliği
    arasındaki fark ölü boşluk olarak kalıyordu). Geniş ekranda (≥1000px)
    başlık bloğu ile demo uyarısı yan yana gelir. Dekoratif rota ızgarası ve
    bandı zemine karıştıran alt geçiş eklendi.
  - `frontend/src/screens/Landing.tsx`: rol kartlarına rota düğümü (nokta) ve
    yön oku eklendi; ikisi de `aria-hidden`, bilgi taşımaz, yanlarındaki metin
    etiketi her zaman durur.
  - **Metin içeriği değişmedi**: başlık, spot, demo uyarısının tamamı ve üç rol
    kartının metinleri aynen korundu. Rol seçiminin yetki OLMADIĞI ve makine
    sonucunun komisyon kararının yerine geçmediği uyarısı aynı yerde duruyor.
  - Kontrast koyu zemine göre yeniden ölçüldü (tarayıcıda hesaplandı, göz
    kararı değil): h1 17.28, spot 9.84, uyarı gövdesi 8.75, uyarı kehribar
    başlangıcı 7.22, kart başlığı 14.84, kart notu 8.45, kart eyebrow (acid)
    9.84 — hepsi AA (4.5) üstü; metin dışı eşiğe (3.0) göre kart kenarı 3.33,
    uyarı sol kenarı 8.12. Odak halkası koyu zeminde `--focus-ring` (mavi, 3:1
    altında) yerine `--brand-acid` ile çizilir.
- Giriş sayfasında iki **sessiz CSS hatası** düzeltildi (davranış etkisi var,
  yeni özellik değil):
  - `.lead` içinde `var(--fs-body-sm)` ve `var(--lh-relaxed)` kullanılıyordu;
    ikisi de `tokens.css`'te tanımlı değil. Tanımsız değişken `clamp()`'i
    geçersiz kıldığı için iki bildirim birden sessizce düşüyordu. Tanımlı
    token'lara çevrildi. **Aynı hata `AppShell.module.css` 412 ve 460.
    satırlarda duruyor; kapsam dışı bırakıldı.**
  - `base.css`'teki genel `a:hover { text-decoration: underline }` rol
    kartlarının başlık ve notunu hover'da altı çizili yapıyordu;
    `:focus-visible` kuralı da kartın köşe yarıçapını `--radius-sm`'e
    düşürüyordu. İkisi de kart için geçersiz kılındı.
- `scripts/gate.py`: frontend yer tutucusu gerçek kontrollerle değiştirildi —
  `frontend-typecheck (tsc)`, `frontend-tests (vitest)`, `frontend-build (vite)`
  tam modda gerçekten koşar. `node_modules` yoksa dürüstçe NOT_CONFIGURED döner,
  sahte yeşil üretmez. Tam gate: 8 PASS / 1 NOT_CONFIGURED.
- `.gitignore`: `frontend/.screenshots/` (yerel tasarım inceleme görüntüleri)
  eklendi.
- Entegre edilen TASK-002 kaynağında yalnızca import yolları güncellendi
  (`rule_engine` → `app.modules.intelligence.rules`) ve mainline gate'in format
  kontrolü için `ruff format` uygulandı (boşluk/satır sarma; mantık, enum ve
  reason kodları değişmedi). İzole kaynak `task002-rule-engine/` el değmeden
  korundu.
- Sözleşme (`contracts.py`) genişletildi (geriye uyumlu): kaşe istisnası için
  tipli `StampContactEvidence` + `StampContactState`; `k_pass` artık opsiyonel
  `reason_code` alır (varsayılan RULE_SATISFIED); M21 için pinli
  `PinnedContext.uploaded_date` (immutable yükleme olay tarihi). Reason katalog
  sürümü `ek1-reasons-v1` → `ek1-reasons-v4` (yalnızca kod eklendi, mevcut
  kodların anlamı değişmedi; v4: NOT_RUN_GATE / NOT_RUN_CANCELLED).

### Notes
- Bu sürüm gerçek AI, V/H modları veya canlı PostgreSQL/worker içermez. Frontend
  artık mevcuttur ancak tamamı MOCK veriyle çalışır: gerçek API bağlantısı,
  kimlik doğrulama/yetkilendirme ve gerçek belge yükleme/render YOKTUR
  (dev-only). Veritabanı tarafı yalnızca SQLite ile test edilen bir SQLAlchemy
  audit repository'dir (psycopg/Alembic/Postgres ertelendi). 18/18 K
  kuralı saf fonksiyon, bunları birbirine bağlayan MOCK audit pipeline (25
  satırlık ledger, V/H NOT_EVALUATED) ve referans etiketlere karşı skorlama için
  evaluation metrik katmanı (§8/§9) ve bu sonuçları sunan thin audit API
  (in-memory, dev-only, auth yok) mevcuttur. Gözlem-katmanı sentetik dataset
  generator (18 K kuralı için `Ek1Document` + reference CSV + manifest) de ilk
  diliminde mevcuttur; ancak PDF/render çıktısı ve V/H görsel fixture'ları,
  gerçek komisyon referans etiket seti, kimlik/yetki, PostgreSQL/worker ve gerçek
  belge upload/extraction henüz yok. Kalan 4 V + 3 H modu VLM/görsel katman
  gerektirir.
- Health yalnızca liveness'tir; readiness sonraki görevde eklenecektir.
- M15 unvan listesi, M18 dahili formatı, kaşe-malformed iletişim, M26 yarım gün
  ve 2027 bitiş sınırı Q-06 kapsamında; belirsiz durumlar FAIL yerine
  NEEDS_REVIEW'a yönlendirilir (iş günü/karar uydurulmaz).

### Fixed
- `Shake` doğrulama titreşimi alt ağacı `key` ile yeniden kuruyordu; bu,
  kullanıcı yazarken hata oluştuğunda input'un **odağını kaybettiriyordu**.
  Animasyon artık aynı DOM düğümü üzerinde imperatif olarak çalışır
  (`useAnimate`). Tarayıcıda doğrulandı: geçersiz değer yazıldıktan sonra odak
  input'ta kalır (`aria-invalid="true"`).
- `NumberField` değeri iki kez gösteriyordu (odometer + input'un kendi metni);
  gerçek input artık şeffaf metinle kutuyu kaplar, caret ve ok tuşları çalışır.
- `SplineChart` SVG'si en-boy oranını koruduğu için geniş kartlarda aşırı
  uzuyordu; viewBox oranı şerit biçimine çekildi.
- Koyu mürekkep kartlarda sabit koyu metin token'ları okunmuyordu: grafik
  ekseni ve `RouteSendButton` nötr ipucu artık kart renginden miras alır, hata
  mesajı kendi açık yüzeyini taşır.
- Komisyon ekranı ikinci bir `<h1>` açıyordu (kabuk zaten `<h1>` veriyor);
  kaldırıldı.
