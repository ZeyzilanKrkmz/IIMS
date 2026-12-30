# ADR-0002 - Veri stratejisi: sentetik-önce, izinli gerçek sonra (Q-08)

| Alan | Değer |
|---|---|
| Durum | ACCEPTED (kullanıcı kararı, 2026-12-30) |
| Tarih | 2026-12-30 |
| Karar sahibi | Kullanıcı (bu dönem için); gerçek veri kapısı hoca + kurum yetkisine bağlı |
| İlgili kaynaklar | docs/08 §2 (A/B/C/D), docs/03 ADR-010, docs/01 §11 (Q-08) |

## Bağlam

Q-08, gerçek EK-1 verisi için nihai politikayı sorar. `docs/08 §2` dört
seçenek tanımlar: A (sentetik), B (anonimleştirilmiş izinli), C (izole gerçek),
D (hibrit: A ile geliştir, izinli B/C ile ayrı final test). S1'in referans
gösterdiği 19 örnek belge ve etiketleri şu an erişilebilir değildir. S2:
"örnekler gönderilmese de geliştirme yapılmalı; ilk uygulama sentetik veri
üzerinde çalışabilir."

Önemli ayrım: Seçenek A (sentetik) S2 ile zaten onaylıdır ve bloke DEĞİLDİR.
Q-08 yalnızca gerçek/anonim veriyi (B/C/D'nin gerçek-veri ayağı) bloke eder.
Gerçek veri için hukuki izin ve saklama kuralları yetkili kurum tarafından
belirlenir; bu karar tek başına bir mühendislik kararı değildir.

## Karar

1. Bu dönem **Seçenek D** izlenir: tüm geliştirme ve değerlendirme **sentetik
   oracle (A)** ile yapılır; gerçek/anonim veri (B/C) yalnızca hoca ve kurumun
   **açık yazılı izniyle**, izole yerel ortamda ve **ayrı/sonraki** bir final
   test olarak gündeme alınır.
2. Gerçek belge, imza, kimlik ve referans kararı; git, CLI/cloud agent prompt'u,
   cloud model, genel log, harici dataset sitesi veya ekran görüntüsüne asla
   konulmaz (docs/08 §2, docs/03 §11).
3. Sentetik ile gerçek sonuçlar **ayrı raporlanır**; sentetik sonuçtan insan
   uzlaşısı veya gerçek saha oranı çıkarılmaz.
4. Bu karar, docs/03 ADR-010'un (synthetic-first + restricted real-data gate)
   yönünü ACCEPTED yapar. Gerçek veri ayağı, kurum yetkisi gelene kadar BLOCKED.

## Değerlendirilen alternatifler

- **Sadece A (gerçek veri hiç yok):** En yalın, hukuki risk sıfır; reddedilmedi
  ama D, ileride izinli gerçek testin kapısını kapatmadan aynı yalınlığı sunar.
- **B/C'yi şimdi planlamak:** Kurum izni/erişimi yokken spekülatif; anonimizasyon
  checksum/imza/kaşe/PDF forensic yapısını bozabilir (docs/08 §2 B satırı).
- **Q-08'i açık bırakıp beklemek:** Geliştirmeyi gereksiz yere bloke ederdi; A
  zaten onaylı olduğundan sentetik yol hemen açılabilir.

## Sonuçlar

- (+) Sentetik generator + reference-label + değerlendirme Q-08'i beklemeden
  ilerler.
- (+) Gerçek veri için güvenli, izin-kapılı bir yol kayıt altında.
- (-) Sentetik dağılım gerçek popülasyonu temsil etmez; doğruluk/latency gerçek
  saha iddiası olarak sunulamaz (descriptive, docs/08 §... küçük örneklem notu).
- Geri alma: karar bir ADR'dir; kod etkilemez, yeni bir ADR ile revize edilir.

## Revizyon tetikleyicileri

- Hoca/kurumun gerçek veya anonim veri için yazılı izni ve saklama/erişim
  politikası gelirse B/C ayağı tasarlanır.
- Akademik protokol veya ortak komisyon etiket seti değişirse.
