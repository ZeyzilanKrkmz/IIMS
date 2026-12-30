# ADR-0003 - Sentetik dataset generator tasarım kararları (TASK-005)

| Alan | Değer |
|---|---|
| Durum | ACCEPTED (kullanıcı kararı, 2026-12-30) |
| Tarih | 2026-12-30 |
| Karar sahibi | Kullanıcı (inceleme sonrası onay) |
| İlgili kaynaklar | docs/08 §4-5, §6.2, §7; ADR-0002 (veri stratejisi); `.worklogs/devils-advocate.md` |

## Bağlam

TASK-005 gözlem-katmanı sentetik generator'ı (`backend/research/generators/ek1_synth/`)
inşa edildi ve kullanıcı tarafından incelendi. İnceleme, dört tasarım noktasını
onayladı ve her birine ileriye dönük bir sınır/taahhüt ekledi. Bu ADR o kararları
ve ertelenmiş ayaklarını kayıt altına alır ki fill-in ve sonraki (render/publish)
dilimlerde kaybolmasın.

## Kararlar

1. **AMBIGUOUS eşlemesi.** Gerçek S1 belirsizliği (Q-06) `UNKNOWN` eligibility +
   `exclusion_reason_code = AMBIGUOUS_NO_BINARY_TRUTH` ile modellenir. **Yeni bir
   Eligibility değeri EKLENMEZ.** Binary truth uydurulmaz; satır coverage'a yazılır,
   skorlanmaz (docs/08 §8).
   - Taahhüt (raporlama dilimi): `unknown` sayacı `exclusion_reason_code`
     kırılımıyla raporlanacak (gerçek komisyon uyuşmazlığı vs. sentetik belirsizlik
     ayrı görünür olsun).

2. **Tek all-PASS anchor** TASK-005 iskeleti için kabul.
   - Taahhüt (fill-in): kalan 13 K kuralı eklenirken `valid_baseline()` grup-bazlı
     **parametrik** hale gelecek (farklı sahte kimlik/kurum/tarih), böylece
     duplicate/leakage olmadan her split'te PASS ve FAIL desteği oluşur (docs/08 §5).
   - Yapıldı (TASK-005 parametrik kimlik/kurum; TASK-008 tarih). Tarih çeşitlemesi
     elle-doğrulanmış `VALID_WINDOWS` ile uygulandı (takvim mantığı yeniden yazılmaz,
     EV-T05 + `test_windows.py` doğrular). M12/M21 grupları `_is_date_pinned` ile
     otomatik kanonik pencereye sabitlenir.

3. **`overrides: Mapping[str, Any]`** şimdilik kabul (mypy `dataclasses.replace`
   plugin'i unpack'te alan tiplerini çakıştırıyordu).
   - Şimdi yapıldı: `model.py` yorumu, override edilebilen alanların yalnız
     FieldObservation olmadığını (context/calendar/org_phones/stamp alanları da)
     yansıtacak şekilde düzeltildi.
   - Taahhüt (fill-in): `TypedDict(total=False)` ile tip güvenliğini geri
     değerlendireceğiz.

4. **`content_sha256` = `repr()` tabanlı** yalnız bu gözlem-katmanı dilimi için
   kabul (byte-level PDF determinizmi bu katmanda yok).
   - Taahhüt (publish/render dilimi): kalıcı publish veya render'a geçerken gerçek
     PDF byte SHA-256'ya ve gerekirse sürümlü **kanonik JSON** serileştirmesine
     geçeceğiz (docs/08 §4.1, §7).

## Değerlendirilen alternatifler

- **Ayrı `AMBIGUOUS` Eligibility değeri:** reddedildi; UNKNOWN + reason-code aynı
  bilgiyi taşır, join/metrik sözleşmesini değiştirmeden. (Karar 1)
- **Grup başına ayrı uyumlu belge (anchor yerine):** özdeş içerik → aynı
  content-hash → farklı split'lerde duplicate = leakage. Parametrik baseline bunu
  çözer (fill-in). (Karar 2)
- **Şimdi TypedDict:** iskelet için erken; Any ile unblock edip fill-in'de yeniden
  bakmak YAGNI açısından daha yalın. (Karar 3)

## Sonuçlar

- (+) İskelet dürüst ve test-korumalı; ileriye dönük borç açıkça kayıtlı.
- (-) Mevcut `content_sha256` render'a taşınmaz (bilinçli, sınırlı kapsam).
- Geri alma: her madde yeni bir ADR veya bu ADR'nin revizyonuyla değişir; 1 ve 2
  numaralı maddeler kod sözleşmesini (join/baseline) etkileyeceğinden fill-in'de
  testle doğrulanır.

## Revizyon tetikleyicileri

- Fill-in başlarsa: Karar 2 (parametrik baseline) ve Karar 3 (TypedDict) uygulanır.
- Render/publish dilimine geçilirse: Karar 4 (PDF byte SHA-256 / kanonik JSON).
- Raporlama dilimi eklenirse: Karar 1'in reason-code kırılımı uygulanır.

## Karar 5: grup bütünlüğü ile per-split per-rule kapsama arasındaki ödünleşim (TASK-006)

Split-aware rapor (`split_metrics.csv` + `support.csv`) şunu ölçülü biçimde ortaya
çıkardı: split birimi `origin_group_id` olduğu için (leakage önleme, docs/08 §5) ve
şu an her kuralın tek bir origin grubu olduğu için, bir kuralın bütün FAIL/boundary
varyantları **tek bir split'e** düşer. Sonuç: bir kuralın per-split per-rule recall'ı
yalnızca grubunun düştüğü split'te kestirilebilir; diğer iki split'te o kural için
FAIL desteği sıfırdır (ör. seed=20261230'da M1 yalnız DEV, M21 yalnız HOLDOUT).

- **Karar (ilk):** raporla ve şeffaf bırak; `support.csv` dengesizliği gösterir.
- **ÇÖZÜLDÜ (TASK-007):** kural-katmanlı replikasyon uygulandı. Her şablon 3 bağımsız
  gruba (`REPLICAS_PER_TEMPLATE=3`, her biri kendi profiliyle) kopyalanır ve
  `assign_splits_stratified` her şablonun bir replikasını her split'e deterministik
  yerleştirir. Grup bütünlüğü korunur (bütün grup tek split'te; leakage yok). Artık
  her kuralın FAIL desteği DEV/BENCHMARK/HOLDOUT'ta garanti (48 -> 144 belge).
  `test_every_rule_has_fail_support_in_every_split` bunu sabitler.
- **Sonuç (kabul edilen ödünleşim):** split oranı 50/25/25 yerine eşit üçte bir oldu
  (3 replika, split başına bir). docs/08 §3.1 oranları hedefti, invaryant değil;
  dengeli per-split değerlendirme bu dilimde daha önceliklidir.
- **Riski:** HOLDOUT metriklerine bakıp ayar yapmak sızıntıdır; HOLDOUT "donmuş final"
  (docs/08 §3.1). Rapor HOLDOUT'u gösterir ama ayar sinyali değildir (insan disiplini).

### Revizyon tetikleyici
- 50/25/25 oranı yeniden gerekirse: replika sayısını artır (ör. 4 replika = 2 DEV /
  1 BENCHMARK / 1 HOLDOUT) ve `assign_splits_stratified` dağılımını güncelle.
