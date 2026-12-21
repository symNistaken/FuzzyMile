# FuzzyMile: Bulanık Mantıkla Elektrikli Araç Rota, Menzil ve Şarj Planlayıcı

**Ders:** Bulanık Mantık · **Proje sayfası:** https://symnistaken.github.io/FuzzyMile/ · **Kaynak kod:** https://github.com/symNistaken/FuzzyMile

İsim, *The Green Mile* filminden esinlendi. "Mile" yol ve menzil, "Fuzzy" bulanık mantık demek.

---

## 1. Problem

Elektrikli araç sürücüsünün uzun yolda iki sorusu vardır:

1. **Bu yolda ne kadar enerji harcayacağım?** Tüketim sabit değildir. Hıza (hava direnci), dış sıcaklığa (ısıtma ve klima, soğukta batarya verimi) ve yolun eğimine (yokuşta artar, inişte geri kazanılır) bağlıdır.
2. **Hangi istasyonda durup şarj etmeliyim?** Bu da kalan bataryaya, sıradaki istasyonun ne kadar uzakta olduğuna ve aradaki yolun ne kadar zorlu olduğuna bağlıdır.

İki soru da insanların sözel olarak cevapladığı sorulardır: "Hız yüksek ve hava soğuksa tüketim çok olur", "Batarya orta ama sıradaki istasyon uzak ve yol zorsa yakında şarj et". Bu tür bilgiyi kesin sınırlar yerine kademeli geçişlerle ifade etmek bulanık mantığın tam olarak çözdüğü iştir. "Batarya < %40 ise şarj et" gibi kesin bir kural %40,1 ile %39,9'u tamamen farklı sayar. Bulanık sistemde bu iki durumun kararı neredeyse aynıdır.

## 2. Sistemin genel yapısı

Kullanıcı Türkiye'de bir başlangıç ve bir varış seçer (81 il merkezi, OpenStreetMap'te aranan herhangi bir yer, koordinat, anlık konum ya da haritada bir nokta), bir mevsim (ortalama sıcaklık), başlangıç şarjını ve batarya kapasitesini girer. Rota 1 km'lik parçalara bölünür ve araç parça parça ilerletilir.

```text
Rota verisi (her 1 km için hız ve eğim) ──┐
Mevsim (sıcaklık) ────────────────────────┤
                                          ▼
                     ┌────────────────────────────────┐
                     │ 1. SİSTEM: TÜKETİM             │
                     │ hız, sıcaklık, eğim            │
                     │      → kWh/100 km              │
                     └───────────────┬────────────────┘
                                     │ her parçanın tüketimi
                     ┌───────────────┴────────────────┐
                     ▼                                ▼
          Batarya her parçada düşer      Sıradaki istasyona kadar
                     │                   ortalama tüketim = "yol zorluğu"
                     │                                │
                     ▼                                ▼
                     ┌────────────────────────────────┐
     İstasyona  ───▶ │ 2. SİSTEM: ŞARJ KARARI         │
     gelince         │ batarya, sıradaki istasyon,    │
                     │ yol zorluğu → aciliyet 0–100   │
                     └───────────────┬────────────────┘
                                     ▼
                aciliyet ≥ 55 ise dur ve şarj et, değilse devam
```

İki sistem **zincirleme** çalışır: 1. sistemin çıktısı (tahmini tüketim) 2. sistemin girdilerinden biridir. Kışın tüketim artar, yol "zor" sayılır ve araç daha erken şarj eder.

## 3. Çıkarım yöntemi

İki sistem de **Mamdani** tipi bulanık çıkarım kullanır. Kod dış kütüphanesiz, elle yazıldı (`src/bulanik/motor.js`).

| Adım | İşlem | Formül |
|---|---|---|
| 1. Bulanıklaştırma | Her girdinin her kümeye üyelik derecesi | trapez üyelik fonksiyonu |
| 2. Kural gücü | Kuralın koşulları VE ile bağlı | min(μ₁, μ₂, μ₃) |
| 3. Kırpma ve birleştirme | Her çıkış kümesi kural gücünde kırpılır, aynı kümeyi öneren kurallardan en güçlüsü alınır, kümeler üst üste konur | max |
| 4. Durulaştırma | Birleşik alanın ağırlık merkezi | z* = Σ z·μ(z) / Σ μ(z), 0,05'lik adımlarla |

**Trapez üyelik fonksiyonu** `[a, b, c, d]`: `a`'dan `b`'ye doğrusal yükselir, `b`–`c` arasında 1'dir, `c`'den `d`'ye iner. Üçgende `b = c`'dir.

**Kümeler örtüşür:** Komşu kümelerin üyelik toplamı her noktada 1'dir. Böylece bir girdi değeri genellikle iki kümeye birden aittir, birden çok kural çalışır ve sonuç girdi değişince sıçramadan, yumuşak değişir. Projenin ilk prototipinde kümeler az örtüştüğü için farklı senaryolar aynı sonucu veriyordu (üçü de 17,79); bu yüzden örtüşme bilerek seçildi.

Her girdide 3 küme olduğu için her sistemde **3 × 3 × 3 = 27 kural** vardır. Kurallar formülle üretilmedi, tek tek elle yazıldı ve her birinin bir gerekçesi var.

## 4. Sistem 1: Tüketim

### Girdiler ve çıkış

| Değişken | Aralık | Kümeler `[a, b, c, d]` |
|---|---|---|
| Hız (km/sa) | 5 – 140 | Düşük `[5, 5, 20, 60]`, Orta `[20, 60, 60, 100]`, Yüksek `[60, 100, 140, 140]` |
| Sıcaklık (°C) | −20 – 50 | Soğuk `[-20, -20, 0, 20]`, Ilıman `[0, 20, 20, 40]`, Sıcak `[20, 40, 50, 50]` |
| Eğim (%) | −8 – 8 | İniş `[-8, -8, -4, 0]`, Düz `[-4, 0, 0, 4]`, Çıkış `[0, 4, 8, 8]` |
| **Tüketim (kWh/100 km)** | −8 – 32 | Geri kazanım `[-8, -8, -4, 2]`, Çok az `[8, 8, 10, 14]`, Az `[10, 14, 14, 18]`, Orta `[14, 18, 18, 22]`, Yüksek `[18, 22, 22, 26]`, Çok yüksek `[22, 26, 32, 32]` |

**Geri kazanım** negatif tüketimdir: inişte elektrik motoru jeneratör gibi çalışır ve bataryayı biraz doldurur (rejeneratif frenleme). Rota grafiğinde inişlerde batarya çizgisinin hafifçe yükseldiği görülür.

### Kural tablosu

GK = geri kazanım, ÇA = çok az, A = az, O = orta, Y = yüksek, ÇY = çok yüksek.

| Hız | Sıcaklık | İniş | Düz | Çıkış |
|---|---|---|---|---|
| Düşük | Soğuk | O | Y | ÇY |
| Düşük | Ilıman | GK | A | Y |
| Düşük | Sıcak | A | O | Y |
| Orta | Soğuk | A | O | Y |
| Orta | Ilıman | GK | A | Y |
| Orta | Sıcak | A | A | Y |
| Yüksek | Soğuk | Y | ÇY | ÇY |
| Yüksek | Ilıman | O | Y | ÇY |
| Yüksek | Sıcak | O | Y | ÇY |

**Gerekçeler:**
- **Düşük hız:** Dur-kalk trafiği ve düşük ortalama hız. Soğukta ısıtıcı sabit güç çeker; araç yavaş gittiği için bu güç km başına daha çok enerjiye denk gelir. Ilıman havada yavaş inişte enerji geri kazanılır.
- **Orta hız (60 km/sa civarı):** Elektrikli araçların en verimli bölgesi. Hava direnci henüz küçük.
- **Yüksek hız:** Hava direnci hızın karesiyle artar ve baskın olur. İnişte bile geri kazanım azdır, çünkü araç hızını korumak için yine güç harcar.
- **Sıcaklık:** Soğukta hem ısıtma hem batarya kimyası tüketimi artırır; sıcakta klima az bir ek getirir. Ilıman hava en verimlidir.
- **Eğim:** Çıkışta araç yerçekimine karşı iş yapar; tüketim her hız ve sıcaklıkta en az "yüksek" olur.

## 5. Sistem 2: Şarj kararı

Araç bir şarj istasyonuna geldiğinde çalışır ve "burada şarj edeyim mi?" sorusunu cevaplar.

### Girdiler ve çıkış

| Değişken | Aralık | Kümeler `[a, b, c, d]` |
|---|---|---|
| Batarya (%) | 0 – 100 | Düşük `[0, 0, 20, 50]`, Orta `[20, 50, 50, 80]`, Yüksek `[50, 80, 100, 100]` |
| Sıradaki istasyon (km) | 0 – 150 | Yakın `[0, 0, 20, 60]`, Orta `[20, 60, 60, 100]`, Uzak `[60, 100, 150, 150]` |
| Yol zorluğu (kWh/100 km) | 8 – 32 | Kolay `[8, 8, 12, 18]`, Normal `[12, 18, 18, 24]`, Zor `[18, 24, 32, 32]` |
| **Şarj aciliyeti** | 0 – 100 | Bekleyebilir `[0, 0, 20, 45]`, Yakında şarj et `[25, 50, 50, 75]`, Hemen şarj et `[55, 80, 100, 100]` |

- **Sıradaki istasyon:** Bu istasyondan bir sonrakine olan mesafe. Son istasyondan sonra hedefe olan mesafe kullanılır.
- **Yol zorluğu:** Bu istasyondan sıradakine kadar olan parçalarda 1. sistemin tahmin ettiği tüketimlerin ortalaması.

### Kural tablosu

B = bekleyebilir, YK = yakında şarj et, H = hemen şarj et.

| Batarya | Sıradaki istasyon | Kolay | Normal | Zor |
|---|---|---|---|---|
| Düşük | Yakın | H | H | H |
| Düşük | Orta | H | H | H |
| Düşük | Uzak | H | H | H |
| Orta | Yakın | B | B | YK |
| Orta | Orta | B | YK | H |
| Orta | Uzak | YK | H | H |
| Yüksek | Yakın | B | B | B |
| Yüksek | Orta | B | B | YK |
| Yüksek | Uzak | B | YK | YK |

**Gerekçeler:**
- **Batarya düşük:** Her durumda hemen şarj. Sıradaki istasyon yakın olsa bile ona güvenip beklemek risklidir: dolu ya da arızalı olabilir (bkz. Bölüm 8.2).
- **Batarya orta:** Karar asıl burada verilir. İstasyon uzaklaştıkça ve yol zorlaştıkça aciliyet "bekleyebilir"den "hemen"e doğru kayar.
- **Batarya yüksek:** Genelde beklenir; yalnızca uzun ve zor bir yol varsa şarj düşünülür.

### Karar ve şarj

- **Aciliyet ≥ 55 ise** araç durur. "Yakında şarj et" kümesinin tepesi 50'dedir; eşik onun biraz üstünde seçildi, böylece karar "hemen şarj et" tarafına kaydığında durulur.
- Şarj normalde **%80'e** kadar, **50 kW** sabit güçle yapılır (süre = enerji / güç). Sıradaki istasyona varmak için daha fazlası gerekiyorsa (1. sistemin tahminine göre gereken enerji + %10 yedek), en fazla %100'e kadar doldurulur.

## 6. Simülasyon

`src/simulasyon.js`:

1. 1. sistem her 1 km'lik parça için bir kez çalışır (bataryadan bağımsızdır).
2. Araç parça parça ilerler. Her parçada batarya `tüketim × uzunluk / kapasite` kadar düşer. İnişte geri kazanılan enerji bataryayı en fazla %100'e kadar doldurur.
3. Parçanın başında bir istasyon varsa 2. sistem çalışır ve karar verir.
4. Batarya sıfıra inerse araç yolda kalır ve kaldığı km kaydedilir.
5. Süre = Σ (parça uzunluğu / parça hızı) + şarj süreleri.

## 7. Veri

| Veri | Kaynak | Ayrıntı |
|---|---|---|
| İl merkezleri | OpenStreetMap | 81 il (`data/iller.json`) |
| Yer arama | Photon (OpenStreetMap verisi) | Yazdıkça öneri (il, ilçe, mahalle, sokak); haritadan seçimde ters arama. Yalnızca Türkiye; servisler yanıt vermezse yalnızca il önerilir |
| Güzergâh ve yol hızları | OSRM (OpenStreetMap tabanlı rota servisi) | Her yol parçasının serbest akış hızı |
| Yükseklik ve eğim | AWS Terrain Tiles (terrarium) | Zoom 9 (~240 m çözünürlük), 500 m'de bir örnek, ±1 km kayan ortalama, eğim ±%8 ile sınırlı |
| Şarj istasyonları | EPDK resmi şarj istasyonu listesi | 17.401 kayıttan halka açık ve DC (hızlı) soketli 8.161 istasyon; rotaya 1,5 km'den yakın olanlar, birbirine en az 15 km aralıklı |
| Harita | OpenFreeMap, Mapterhorn (arazi), Sentinel-2 cloudless (uydu, EOX) | — |
| 3B araba | Kenney Car Kit | CC0 lisanslı |

16 büyük şehir (İstanbul, Ankara, İzmir, Bursa, Antalya, Konya, Adana, Gaziantep, Kayseri, Samsun, Trabzon, Eskişehir, Diyarbakır, Erzurum, Van, Edirne) arasındaki **120 rota** önceden hesaplanıp projeye konuldu; bunlar internetsiz de çalışır. Diğer il çiftleri internet varsa tarayıcıda canlı hesaplanır. İki yol da aynı kodu kullanır (`src/rota/rotaHesapla.js`).

## 8. Sonuçlar

### 8.1. 120 hazır rotanın toplu sonucu

Başlangıç şarjı %90, kullanılabilir batarya 60 kWh. Toplam 94.750 km yol; rota başına ortalama 790 km ve 26 istasyon.

| Mevsim | Sıcaklık | Hedefe varan | Ort. tüketim (kWh/100 km) | Ort. şarj molası | Ort. süre |
|---|---|---|---|---|---|
| Kış | −2 °C | 120 / 120 | 24,6 | 9,0 | 12 sa 22 dk |
| Bahar | 15 °C | 120 / 120 | 20,2 | 5,8 | 11 sa 42 dk |
| Yaz | 28 °C | 120 / 120 | 18,8 | 4,9 | 11 sa 29 dk |

- Kışın tüketim yaza göre **%31 daha fazla**. Bu, gerçek elektrikli araçlarda kışın görülen menzil kayıplarıyla aynı mertebede.
- Kışın mola sayısı neredeyse **iki katına** çıkıyor. Bunun iki nedeni var: batarya daha hızlı düşüyor ve 1. sistem yolu "zor" gördüğü için 2. sistem bataryası orta seviyedeyken de şarj kararı veriyor. İki sistemin zincirleme çalışmasının etkisi burada açıkça görülüyor.

### 8.2. Örnek rota: İstanbul – Ankara (444 km, 20 istasyon)

| Mevsim | Ort. tüketim | Şarj molası | Süre | Varışta batarya |
|---|---|---|---|---|
| Kış (−2 °C) | 26,0 | 4 | 6 sa 22 dk | %43 |
| Bahar (15 °C) | 22,8 | 3 | 6 sa 8 dk | %47 |
| Yaz (28 °C) | 21,6 | 3 | 6 sa 4 dk | %49 |

Bu rotada tüketim ortalamanın üstünde, çünkü yolun büyük kısmı otoyol hızında ve Bolu'dan sonra Köroğlu Dağları'nda yol deniz seviyesinden ~1.570 m'ye tırmanıyor (km 333). Uygulamanın alt kısmındaki yükseklik grafiğinde bu tırmanış ve batarya çizgisinin eğimi görülüyor.

### 8.3. Elle çözülmüş örnekler

İki sistem için adım adım çözülmüş örnekler ayrı bir belgede: [SINAV_ORNEKLERI.md](SINAV_ORNEKLERI.md).

- **Tüketim:** 70 km/sa, 10 °C, düz yol → 4 kural çalışır → **19,69 kWh/100 km**
- **Şarj kararı:** batarya %41, sıradaki istasyon 50 km, yol zorluğu 16,5 → 8 kural çalışır → aciliyet **51,4** → eşiğin altında, devam

## 9. Geliştirme sırasında karşılaşılan sorunlar

Bu bölüm, bulanık sistemin tasarımının deneyerek nasıl düzeltildiğini gösteriyor.

### 9.1. Şarj kuralında "erteleme" açığı

İlk kural tablosunda "batarya düşük + sıradaki istasyon yakın + yol kolay/normal" kuralı **"yakında şarj et"** idi. Mantıklı görünüyordu: "batarya düşük ama istasyon yakın, bir sonrakinde şarj ederim."

Simülasyon bir sorun ortaya çıkardı. "Yakında" kümesinin tepesi 50, eşik 55 olduğu için bu kural tek başına araç durdurmuyordu. Araç her istasyonda kararı bir sonrakine erteledi; **%5 bataryayla bile durmadı** ve sonunda yolda kaldı. Yazın 120 rotanın 6'sında bu oldu. Bulanık mantık açısından ders şu: kural sözel olarak doğru görünse de, çıkış kümesi ile karar eşiğinin birlikte nasıl çalıştığı sınanmalı. Kural "hemen şarj et" yapıldı ve 120 rotanın hepsinde sorun çözüldü.

### 9.2. Eksik istasyon verisi

İstasyonlar önce OpenStreetMap'ten alındı (~1.300). Veri çok eksikti: Adana–Ankara arasında 500 km boyunca tek istasyon yoktu ve kışın 120 rotanın yalnızca 38'inde araç hedefe varabiliyordu. Sorun bulanık sistemde değil veride idi. EPDK'nın resmi listesine geçildi (8.161 hızlı şarj istasyonu).

### 9.3. Uzun istasyon boşlukları

Van çevresinde 240 km'lik gerçek bir boşluk var. %80'e kadar şarjla bu boşluk kışın geçilemiyordu. Gerçek bir sürücünün yapacağı gibi, gerekiyorsa %100'e kadar şarj eklendi.

## 10. Sınırlamalar

- Tüketim çıkışı en fazla ~28 kWh/100 km. Çok dik tırmanışlarda gerçek tüketimin altında kalabilir.
- Yükseklik verisi yüzey yüksekliğidir. Tünel ve viyadüklerde hesaplanan eğim gerçek yol eğiminden sapabilir.
- Yol hızları serbest akış hızlarıdır; trafik hesaba katılmadı.
- Şarj gücü sabit 50 kW kabul edildi. Gerçekte şarj gücü batarya doldukça düşer (şarj eğrisi) ve istasyondan istasyona değişir.
- Tüm rota için tek bir ortalama sıcaklık kullanılıyor.
- Küme sınırları ve kurallar ders projesi için seçilmiş örnek değerlerdir; gerçek bir araçla kalibre edilmedi.

## 11. Uygulama

- **Sol panel:** il seçimi, mevsim, başlangıç şarjı, batarya kapasitesi, sonuç özeti ve kış/bahar/yaz karşılaştırması.
- **Harita:** Türkiye eğik ve arazili. Rota tüketime göre renklendirilir (mavi geri kazanım, yeşil az, kırmızı çok). İstasyonlar şarj edilenler yeşil olacak şekilde gösterilir. 3B araba rotada ilerler.
- **Alt şerit:** yükseklik profili, batarya çizgisi, tüketim şeridi ve şarj molaları; tıklanan noktaya atlanır.
- **Bulanık mantık sekmesi** (sol panelde): aracın o anki parçası için tüketim sisteminin, son istasyondaki karar için şarj sisteminin dört adımı; üyelik grafikleri, çalışan kurallar ve min hesapları, kırpılmış alan ve ağırlık merkezi.
- İnternet yoksa harita yerine sade bir kuşbakışı çizim gösterilir; hazır rotalar yine çalışır.

## 12. Kaynaklar

- Zadeh, L. A. (1965). Fuzzy sets. *Information and Control*, 8(3), 338–353.
- Mamdani, E. H., & Assilian, S. (1975). An experiment in linguistic synthesis with a fuzzy logic controller. *International Journal of Man-Machine Studies*, 7(1), 1–13.
- EPDK Şarj İstasyonları API: https://apigateway.epdk.gov.tr/sarjIstasyonlari
- OSRM: https://project-osrm.org · OpenStreetMap: © OpenStreetMap katkıcıları (ODbL)
- AWS Terrain Tiles: https://registry.opendata.aws/terrain-tiles/
- Sentinel-2 cloudless 2023 © EOX IT Services GmbH (CC BY-NC-SA 4.0)
- Kenney Car Kit (CC0): https://kenney.nl
