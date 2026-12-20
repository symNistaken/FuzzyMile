# Bulanık Mantık ile Elektrikli Araçlarda Kalan Menzil Tahmini

## 1. Projenin amacı

Bu projede, elektrikli bir aracın batarya doluluğu ve beklenen sürüş koşulları kullanılarak kalan menzili yaklaşık olarak kilometre cinsinden hesaplayan küçük bir web uygulaması hazırlanmıştır. Kullanıcı dört temel bilgi girer: batarya doluluğu (%), ortalama hız (km/sa), dış sıcaklık (°C) ve yol eğimi (%). Ayrıca kullanılabilir batarya kapasitesi (kWh) değiştirilebilir.

Uygulama tek bir `index.html` dosyasından açılır; internet, sunucu veya ek paket kurulumu gerekmez. Hazır normal sürüş, soğuk hava, otoyol ve yokuş senaryoları karşılaştırma yapmayı kolaylaştırır.

## 2. Bulanık mantık bu projede nerede kullanıldı?

**Bulanık mantık, hız/sıcaklık/eğimden enerji tüketimini tahmin etme aşamasında kullanılır.** Doğrudan SOC yüzdesini “düşük, orta, yüksek” olarak sınıflayıp menzil etiketi üretmek yerine, önce sayısal bir `kWh/100 km` tüketimi hesaplanır. Sonra bu tüketim ve bataryadaki kullanılabilir enerjiyle kilometre bulunur.

Örneğin 70 km/sa hız yalnızca tek bir sınıfa zorla atanmaz; seçilen üyelik eğrilerine göre “orta hız” ve yakınındaki kümelere farklı derecelerde ait olabilir. Aynı şey sıcaklık ve eğim için de geçerlidir. Böylece sınırdaki küçük bir değişim sert bir sonuç sıçraması oluşturmaz.

Model **Mamdani bulanık çıkarımını** uygular:

1. **Bulanıklaştırma:** Her girdi üç üyelik fonksiyonundan (uçlarda trapez, ortada üçgen) geçirilir. Hız için düşük/orta/yüksek; sıcaklık için soğuk/ılıman/sıcak; eğim için iniş/düz/çıkış kümeleri vardır.
2. **Kural çalıştırma:** `3 × 3 × 3 = 27` adet “EĞER ... İSE ...” kuralı bulunur. Örnek: “EĞER hız yüksek VE hava soğuk VE yol çıkışsa tüketim yüksektir.” Üç koşulun en küçük üyelik derecesi kuralın gücüdür (`min`).
3. **Birleştirme:** Çalışan kuralların önerdiği tüketim kümeleri (çok az, az, orta, yüksek, çok yüksek) kırpılır ve nokta nokta en büyük değer alınarak birleştirilir (`max`).
4. **Durulaştırma:** Birleşen alanın ağırlık merkezi alınır. Sonuç, `kWh/100 km` cinsinden tek bir sayıdır.

Kodda bu işlemler [model.js](model.js) dosyasındaki `trapez`, `cikarim` ve `tahmin` fonksiyonlarındadır. Sayfa her adımı ayrıca grafikle gösterir: üyelik fonksiyonları, renkli kural tablosu, çalışan kuralların min hesabı, kırpılmış çıkış alanı ile ağırlık merkezi ve hız–sıcaklık kontrol yüzeyi ([grafikler.js](grafikler.js)). Adım adım elle çözülmüş örnek: [SINAV_ORNEGI.md](SINAV_ORNEGI.md).

## 3. Başlangıç kümeleri ve kurallar

Trapez köşeleri `[a, b, c, d]` biçimindedir. Değerler ölçümle öğrenilmiş değildir; proje için makul örnek sınırlar seçilmiştir.

| Değişken | Kümeler ve trapez köşeleri |
|---|---|
| Hız (km/sa) | düşük `[5,5,20,60]`; orta `[20,60,60,100]`; yüksek `[60,100,140,140]` |
| Sıcaklık (°C) | soğuk `[-20,-20,0,20]`; ılıman `[0,20,20,40]`; sıcak `[20,40,50,50]` |
| Eğim (%) | iniş `[-8,-8,-4,0]`; düz `[-4,0,0,4]`; çıkış `[0,4,8,8]` |
| Tüketim (kWh/100 km) | çok az `[8,8,10,14]`; az `[10,14,14,18]`; orta `[14,18,18,22]`; yüksek `[18,22,22,26]`; çok yüksek `[22,26,32,32]` |

Komşu girdi kümeleri örtüşür ve her noktada üyelikler toplamı 1'dir. Bu sayede bir girdi genellikle iki kümeye birden girer, birden fazla kural çalışır ve sonuç tek bir kümenin merkezine yapışmaz; tüketim girdilerle yumuşak değişir.

Kuralların temel mantığı şudur: orta hız ve ılıman hava tüketimi azaltır; yüksek hız, soğuk hava ve çıkış eğimi artırır; iniş eğimi azaltabilir. Düşük hız için dur-kalk/yardımcı tüketim olasılığı nedeniyle orta hıza göre biraz daha yüksek tüketim varsayılmıştır. Bu varsayım akıcı düşük hızlı sürüşlerde doğru olmayabilir.

27 kural kodda elle yazılmış bir tablo olarak durur (`KURALLAR`). Hücreler tüketim kümesini gösterir: ÇA = çok az, A = az, O = orta, Y = yüksek, ÇY = çok yüksek.

| Hız | Sıcaklık | İniş | Düz | Çıkış |
|---|---|:-:|:-:|:-:|
| Düşük | Soğuk | O | Y | ÇY |
| Düşük | Ilıman | ÇA | A | Y |
| Düşük | Sıcak | A | O | Y |
| Orta | Soğuk | A | O | Y |
| Orta | Ilıman | ÇA | A | Y |
| Orta | Sıcak | A | A | Y |
| Yüksek | Soğuk | Y | ÇY | ÇY |
| Yüksek | Ilıman | O | Y | ÇY |
| Yüksek | Sıcak | O | Y | ÇY |

Gerekçeler: yüksek hızda hava direnci baskındır; çıkış eğimi aracı kaldırmak için ek enerji ister; soğukta kabin ısıtması ve soğuk batarya tüketimi artırır, düşük hızda bu ısıtma kilometre başına daha büyük pay alır; sıcakta klima etkisi soğuğa göre daha küçüktür.

## 4. Tüketimden kilometreye geçiş

Batarya için %10 SOC rezerv ayrılmıştır. Kullanıcının girdiği kullanılabilir kapasite `C` (kWh), mevcut doluluk `SOC` (%) ve bulanık sistemin tüketimi `c` (kWh/100 km) olsun:

```text
Kalan enerji E = C × max(SOC − 10, 0) / 100       [kWh]
Kalan menzil R = 100 × E / c                       [km]
```

Örneğin uygulamanın normal sürüş ayarında `SOC=%60`, `C=60 kWh`, `hız=70 km/sa`, `sıcaklık=20 °C`, `eğim=%0` kullanılır. Bu girdiler için kod yaklaşık `16,55 kWh/100 km` tüketim ve `30 kWh` kullanılabilir enerji hesaplar; ekranda yaklaşık **181 km** görünür. Bu, yalnızca modelin örnek çıktısıdır; gerçek bir aracın ölçülmüş menzili değildir.

Ekranda ayrıca her koşulda `18 kWh/100 km` kabul eden basit bir sabit tüketim hesabı gösterilir. Bu bir referans **varsayımıdır**, gerçek sonuç veya başarı ölçümü değildir. Normal örnekte aynı enerji için yaklaşık `167 km` verir; iki sonucun farklı olması bulanık modelin koşullara göre tüketimi değiştirdiğini gösterir. Hangisinin gerçeğe yakın olduğu araç verisi olmadan söylenemez.

## 5. Uygulama ve gözlenen davranış

Uygulama `index.html` ile açılır. Kullanıcı değerleri değiştirip “Menzili hesapla” düğmesine basabilir veya hazır senaryolardan birini seçebilir. Arayüz tahmini menzili, tahmini tüketimi, kullanılabilir enerjiyi, sabit tüketim karşılaştırmasını ve Mamdani adımlarının grafiklerini gösterir.

Model kodunda aynı SOC ve kapasite için yapılan kontrol örnekleri şöyledir:

| Koşul | Model tüketimi | Yaklaşık menzil |
|---|---:|---:|
| Normal: 70 km/sa, 20 °C, düz | 16,55 kWh/100 km | 181 km |
| Soğuk: 70 km/sa, −10 °C, düz | 21,57 kWh/100 km | 139 km |
| Otoyol: 120 km/sa, 20 °C, düz | 22,00 kWh/100 km | 136 km |
| Çıkış: 70 km/sa, 20 °C, +%6 | 24,03 kWh/100 km | 125 km |
| Sınav örneği: 70 km/sa, 10 °C, düz | 19,69 kWh/100 km | 152 km |

Bu tablo bir deney verisi değil, yazılımın ürettiği **örnek senaryo sonuçlarıdır**. Kodda girdi aralıklarını 5 km/sa, 5 °C ve %1 adımlarla tarayan 7.140 kombinasyon kontrol edilmiştir; hepsinde sonlu çıktı alınmış, tüketim 10,2–27,9 kWh/100 km arasında kalmıştır. Ilıman ve düz yolda hız 60'tan 140'a çıktıkça, 70 km/sa'te de eğim arttıkça tüketim hiç azalmamaktadır. SOC %10 olduğunda menzil 0 km olur.

## 6. Varsayımlar ve sınırlamalar

- Girilen hız, sıcaklık ve eğimin kalan sürüşte yaklaşık olarak devam edeceği varsayılır. Özellikle gerçek bir rotanın tamamı tek bir eğimle temsil edilemez.
- Isıtma/klima, trafik, yolcu yükü, rüzgâr, batarya sağlığı ve sürüş tarzı ayrı girdi değildir. Soğuk hava kuralı, ısıtma etkisini ancak kaba biçimde temsil eder.
- Batarya kapasitesi **kullanılabilir kapasite** olarak girilmelidir. Araçtan araca değişir.
- Üyelik aralıkları ve tüketim düzeyleri gerçek EV sürüş verisiyle kalibre edilmemiştir. Bu nedenle çıktı ders projesi kapsamında **yaklaşık, açıklanabilir bir senaryodur**; gerçek yolculuk/şarj planı için güvenilir ölçüm sayılmaz.
- Sonraki küçük geliştirme adımı, belirli bir araç için birkaç sürüşte gidilen km ve harcanan kWh kaydedip tüketim kümelerini bu ölçümlere göre düzeltmek olacaktır. Bu proje için uzun bir veri toplama veya makale çalışması zorunlu değildir.

## 7. Sonuç

Proje, bulanık mantığın belirsiz sürüş koşullarını anlaşılır kurallarla işleyip sayısal tüketim tahminine çevirmesini gösterir. Bu tüketim, SOC ve batarya kapasitesiyle birleştirilerek kilometre cinsinden menzil üretilir. Hazır senaryolar ve çalışan kural listesi, sonucun neden değiştiğini görünür kılar. Uygulama çalışır durumdadır; sayısal doğruluk iddiası için ayrıca gerçek araç ölçümleri gerekir.
