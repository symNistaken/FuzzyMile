# Elle çözülmüş örnekler: iki bulanık sistem adım adım

Sınavda projeden soru gelirse büyük ihtimalle bu dört adım sorulur: **bulanıklaştırma, kural gücü, kırpma/birleştirme, durulaştırma**. Aşağıda her iki sistem için birer örnek var. Sayılar programın verdiği sonuçlarla karşılaştırıldı. Aynı adımları uygulamanın sağdaki "Bulanık mantık adımları" panelinde grafikleriyle de görebilirsiniz.

İki sistem de **Mamdani** yöntemini kullanır: VE = min, birleştirme = max, durulaştırma = ağırlık merkezi.

**Trapez üyelik fonksiyonu** `[a, b, c, d]`: `a`'dan `b`'ye doğrusal yükselir, `b`–`c` arasında 1'dir, `c`'den `d`'ye doğrusal iner. Üçgende `b = c`'dir.

```text
yükselen kenarda (a ≤ x ≤ b):  μ = (x − a) / (b − a)
inen kenarda     (c ≤ x ≤ d):  μ = (d − x) / (d − c)
```

---

## Örnek 1: Tüketim sistemi (1. sistem)

Bir yol parçasının tüketimini (kWh/100 km) tahmin eder.

**Girdiler:** hız = 70 km/sa, sıcaklık = 10 °C, eğim = %0

### Kümeler

| Değişken | Küme 1 | Küme 2 | Küme 3 |
|---|---|---|---|
| Hız (km/sa) | Düşük `[5, 5, 20, 60]` | Orta `[20, 60, 60, 100]` | Yüksek `[60, 100, 140, 140]` |
| Sıcaklık (°C) | Soğuk `[-20, -20, 0, 20]` | Ilıman `[0, 20, 20, 40]` | Sıcak `[20, 40, 50, 50]` |
| Eğim (%) | İniş `[-8, -8, -4, 0]` | Düz `[-4, 0, 0, 4]` | Çıkış `[0, 4, 8, 8]` |

Çıkış, tüketim (kWh/100 km, aralık −8 … 32): Geri kazanım `[-8, -8, -4, 2]`, Çok az `[8, 8, 10, 14]`, Az `[10, 14, 14, 18]`, Orta `[14, 18, 18, 22]`, Yüksek `[18, 22, 22, 26]`, Çok yüksek `[22, 26, 32, 32]`.

"Geri kazanım" negatif tüketimdir: inişte motor jeneratör gibi çalışır ve bataryayı biraz doldurur. Bu örnekte yol düz olduğu için çalışmaz.

### Adım 1: Bulanıklaştırma

**Hız = 70**
- Düşük: 70 > 60 olduğu için **0**
- Orta: inen kenarda (60–100), μ = (100 − 70) / (100 − 60) = 30 / 40 = **0,75**
- Yüksek: yükselen kenarda (60–100), μ = (70 − 60) / (100 − 60) = 10 / 40 = **0,25**

**Sıcaklık = 10**
- Soğuk: inen kenarda (0–20), μ = (20 − 10) / 20 = **0,5**
- Ilıman: yükselen kenarda (0–20), μ = (10 − 0) / 20 = **0,5**
- Sıcak: 10 < 20 olduğu için **0**

**Eğim = 0**
- Düz = **1**, iniş = 0, çıkış = 0

Komşu kümelerin üyelikleri toplamı her zaman 1'dir (0,75 + 0,25; 0,5 + 0,5). Kümeler bilerek böyle örtüştürüldü.

### Adım 2: Kural gücü (VE = min)

27 kuraldan yalnızca tüm koşulları sıfırdan büyük olanlar çalışır. Hızda 2, sıcaklıkta 2, eğimde 1 küme aktif: **2 × 2 × 1 = 4 kural**.

| # | Kural | Güç |
|---|---|---|
| 1 | EĞER hız orta VE sıcaklık soğuk VE eğim düz İSE tüketim **orta** | min(0,75; 0,5; 1) = **0,5** |
| 2 | EĞER hız orta VE sıcaklık ılıman VE eğim düz İSE tüketim **az** | min(0,75; 0,5; 1) = **0,5** |
| 3 | EĞER hız yüksek VE sıcaklık soğuk VE eğim düz İSE tüketim **çok yüksek** | min(0,25; 0,5; 1) = **0,25** |
| 4 | EĞER hız yüksek VE sıcaklık ılıman VE eğim düz İSE tüketim **yüksek** | min(0,25; 0,5; 1) = **0,25** |

### Adım 3: Kırpma ve birleştirme (max)

Her çıkış kümesi, onu öneren kuralın gücü yüksekliğinde kırpılır. Aynı kümeyi birden fazla kural önerseydi en güçlüsü alınırdı (max). Burada her kümeyi tek bir kural öneriyor:

- Az → **0,5**, Orta → **0,5**, Yüksek → **0,25**, Çok yüksek → **0,25**
- Geri kazanım ve Çok az → 0 (hiç önerilmedi)

Kırpılmış kümeler üst üste konur ve her noktada en büyük değer alınır. Sonuç tek bir birleşik alandır.

### Adım 4: Durulaştırma (ağırlık merkezi)

```text
z* = Σ z · μ(z) / Σ μ(z)
```

Elle hesap için birleşik alanı 2'şer birimlik aralıklarla örnekleyelim. −8 ile 10 arasında μ = 0'dır, bu yüzden tabloya alınmadı.

| z | 12 | 14 | 16 | 18 | 20 | 22 | 24 | 26 | 28 | 30 | 32 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| μ(z) | 0,5 | 0,5 | 0,5 | 0,5 | 0,5 | 0,25 | 0,25 | 0,25 | 0,25 | 0,25 | 0,25 |

Örnek bir nokta: z = 20'de Orta kümesi (22 − 20) / 4 = 0,5, Yüksek kümesi (20 − 18) / 4 = 0,5 verir. Kırpılınca Orta min(0,5; 0,5) = 0,5, Yüksek min(0,25; 0,5) = 0,25 olur. Bunların büyüğü alınır: μ(20) = 0,5.

- Σ z·μ(z) = 0,5 × (12 + 14 + 16 + 18 + 20) + 0,25 × (22 + 24 + 26 + 28 + 30 + 32) = 40 + 40,5 = **80,5**
- Σ μ(z) = 0,5 × 5 + 0,25 × 6 = **4**
- z* = 80,5 / 4 ≈ **20,1 kWh/100 km**

Program aynı hesabı 0,05'lik adımlarla yapar ve **19,69 kWh/100 km** bulur. Adım küçüldükçe sonuç gerçek ağırlık merkezine yaklaşır. Aradaki fark elle yapılan kaba örneklemeden gelir.

### Bu sonuç simülasyonda ne işe yarar?

Rota 1 km'lik parçalara bölünür ve her parça için bu hesap yapılır. 1 km'de harcanan enerji = 19,69 / 100 ≈ **0,197 kWh**. 60 kWh'lik bataryada bu, parça başına %0,33'lük bir düşüş demektir.

---

## Örnek 2: Şarj kararı sistemi (2. sistem)

Araç bir şarj istasyonuna geldiğinde "burada şarj edeyim mi?" sorusunu cevaplar. Çıkış 0–100 arası bir **şarj aciliyeti**dir; **aciliyet ≥ 55** ise araç durur ve şarj eder.

**Girdiler:** batarya = %41, sıradaki istasyon = 50 km ileride, yol zorluğu = 16,5 kWh/100 km

**Yol zorluğu nereden geliyor?** Bu istasyondan sıradakine kadar olan parçalar için 1. sistemin tahmin ettiği tüketimlerin ortalamasıdır. Yani iki sistem **zincirleme** çalışır: 1. sistemin çıktısı 2. sistemin girdisidir.

### Kümeler

| Değişken | Küme 1 | Küme 2 | Küme 3 |
|---|---|---|---|
| Batarya (%) | Düşük `[0, 0, 20, 50]` | Orta `[20, 50, 50, 80]` | Yüksek `[50, 80, 100, 100]` |
| Sıradaki istasyon (km) | Yakın `[0, 0, 20, 60]` | Orta `[20, 60, 60, 100]` | Uzak `[60, 100, 150, 150]` |
| Yol zorluğu (kWh/100 km) | Kolay `[8, 8, 12, 18]` | Normal `[12, 18, 18, 24]` | Zor `[18, 24, 32, 32]` |

Çıkış, şarj aciliyeti (0–100): Bekleyebilir `[0, 0, 20, 45]`, Yakında şarj et `[25, 50, 50, 75]`, Hemen şarj et `[55, 80, 100, 100]`.

### Kural tablosu (27 kural)

B = bekleyebilir, YK = yakında şarj et, H = hemen şarj et. Satırlar sıradaki istasyonun mesafesi, sütunlar yol zorluğu.

| Batarya düşük | Kolay | Normal | Zor |
|---|---|---|---|
| Yakın | H | H | H |
| Orta | H | H | H |
| Uzak | H | H | H |

| Batarya orta | Kolay | Normal | Zor |
|---|---|---|---|
| Yakın | B | B | YK |
| Orta | B | YK | H |
| Uzak | YK | H | H |

| Batarya yüksek | Kolay | Normal | Zor |
|---|---|---|---|
| Yakın | B | B | B |
| Orta | B | B | YK |
| Uzak | B | YK | YK |

Batarya düşükken her durumda "hemen şarj et" denir: sıradaki istasyon yakın olsa bile ona güvenip beklemek risklidir (dolu ya da arızalı olabilir). Gerekçesi [KARARLAR.md](KARARLAR.md)'de yazıyor.

### Adım 1: Bulanıklaştırma

**Batarya = 41**
- Düşük: inen kenarda (20–50), μ = (50 − 41) / 30 = 9 / 30 = **0,3**
- Orta: yükselen kenarda (20–50), μ = (41 − 20) / 30 = 21 / 30 = **0,7**
- Yüksek: 41 < 50 olduğu için **0**

**Sıradaki istasyon = 50 km**
- Yakın: inen kenarda (20–60), μ = (60 − 50) / 40 = **0,25**
- Orta: yükselen kenarda (20–60), μ = (50 − 20) / 40 = **0,75**
- Uzak: 50 < 60 olduğu için **0**

**Yol zorluğu = 16,5**
- Kolay: inen kenarda (12–18), μ = (18 − 16,5) / 6 = 1,5 / 6 = **0,25**
- Normal: yükselen kenarda (12–18), μ = (16,5 − 12) / 6 = 4,5 / 6 = **0,75**
- Zor: 16,5 < 18 olduğu için **0**

### Adım 2: Kural gücü (VE = min)

Her girdide 2 küme aktif: **2 × 2 × 2 = 8 kural** çalışır.

| # | Batarya | İstasyon | Zorluk | Sonuç | Güç |
|---|---|---|---|---|---|
| 1 | düşük | yakın | kolay | H | min(0,3; 0,25; 0,25) = **0,25** |
| 2 | düşük | yakın | normal | H | min(0,3; 0,25; 0,75) = **0,25** |
| 3 | düşük | orta | kolay | H | min(0,3; 0,75; 0,25) = **0,25** |
| 4 | düşük | orta | normal | H | min(0,3; 0,75; 0,75) = **0,3** |
| 5 | orta | yakın | kolay | B | min(0,7; 0,25; 0,25) = **0,25** |
| 6 | orta | yakın | normal | B | min(0,7; 0,25; 0,75) = **0,25** |
| 7 | orta | orta | kolay | B | min(0,7; 0,75; 0,25) = **0,25** |
| 8 | orta | orta | normal | YK | min(0,7; 0,75; 0,75) = **0,7** |

Örnek okuma (8. kural): "EĞER batarya orta VE sıradaki istasyon orta uzaklıkta VE yol normal İSE yakında şarj et." Gücü, üç koşuldan en zayıfı kadardır: 0,7.

### Adım 3: Kırpma ve birleştirme (max)

Bu sefer aynı kümeyi birden fazla kural öneriyor, bu yüzden **max** işi görür:

- Bekleyebilir: 5, 6, 7. kurallar → max(0,25; 0,25; 0,25) = **0,25**
- Yakında şarj et: 8. kural → **0,7**
- Hemen şarj et: 1, 2, 3, 4. kurallar → max(0,25; 0,25; 0,25; 0,3) = **0,3**

### Adım 4: Durulaştırma (ağırlık merkezi)

10'ar birimlik aralıklarla örnekleyelim. Her noktada üç kümenin değeri hesaplanır, kırpma değeriyle sınırlanır (min), sonra en büyüğü alınır (max):

| z | 0 | 10 | 20 | 30 | 40 | 50 | 60 | 70 | 80 | 90 | 100 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Bekleyebilir (≤ 0,25) | 0,25 | 0,25 | 0,25 | 0,25 | 0,2 | 0 | 0 | 0 | 0 | 0 | 0 |
| Yakında (≤ 0,7) | 0 | 0 | 0 | 0,2 | 0,6 | 0,7 | 0,6 | 0,2 | 0 | 0 | 0 |
| Hemen (≤ 0,3) | 0 | 0 | 0 | 0 | 0 | 0 | 0,2 | 0,3 | 0,3 | 0,3 | 0,3 |
| **μ(z) = max** | 0,25 | 0,25 | 0,25 | 0,25 | 0,6 | 0,7 | 0,6 | 0,3 | 0,3 | 0,3 | 0,3 |

Örnek bir nokta: z = 30'da Bekleyebilir (45 − 30) / 25 = 0,6 → kırpılınca 0,25; Yakında (30 − 25) / 25 = 0,2 → 0,2. Büyüğü: μ(30) = 0,25.

- Σ z·μ(z) = 0,25 × (0 + 10 + 20 + 30) + 40 × 0,6 + 50 × 0,7 + 60 × 0,6 + 0,3 × (70 + 80 + 90 + 100) = 15 + 24 + 35 + 36 + 102 = **212**
- Σ μ(z) = 0,25 × 4 + 0,6 + 0,7 + 0,6 + 0,3 × 4 = **4,1**
- z* = 212 / 4,1 ≈ **51,7**

Program 0,05'lik adımlarla **51,4** bulur.

### Adım 5: Karar

Aciliyet 51,4 < 55 olduğu için araç **şarj etmeden devam eder**. Karar eşiğin hemen altında: batarya %41 hâlâ "orta" sayılıyor ve 50 km sonraki istasyona kolayca yeter.

### Girdi biraz değişirse karar ne olur?

Aynı istasyonda tek bir girdiyi değiştirip programla hesaplanan sonuçlar:

| Değişiklik | Aciliyet | Karar |
|---|---|---|
| Örnek (batarya %41, 50 km, 16,5) | 51,4 | devam |
| Batarya %35'e düşerse | 56,8 | **şarj et** |
| Sıradaki istasyon 80 km olursa | 56,8 | **şarj et** |
| Yol zorluğu 22 olursa (ör. kışın ya da yokuşta) | 61,0 | **şarj et** |
| Sıradaki istasyon 20 km olursa | 38,4 | devam |
| Batarya %70 olursa | 29,4 | devam |

Bu tablo bulanık mantığın neden işe yaradığını gösterir: kesin bir "batarya < %40 ise şarj et" kuralı yerine, üç girdi birlikte ve yumuşak biçimde karara katkı yapar. Yol zorluğunun 16,5'ten 22'ye çıkması kararı değiştirir. Yani soğuk havada (1. sistem daha yüksek tüketim tahmin eder) araç daha erken şarj eder.

### Şarj ederse ne olur?

Araç durursa batarya **%80'e** kadar, **50 kW** sabit güçle doldurulur. %35'ten %80'e, 60 kWh'lik bataryada: enerji = 60 × (80 − 35) / 100 = 27 kWh, süre = 27 / 50 = 0,54 saat ≈ **32 dakika**. Sıradaki istasyona kadar olan yol %80 ile geçilemeyecek kadar uzunsa, gereken kadar (en fazla %100'e) doldurulur.

---

## Sınavda sorulabilecek kısa sorular

- **Neden min?** Kuralda koşullar "VE" ile bağlı. Bulanık VE işlemi min ile yapılır: zincir en zayıf halkası kadar güçlüdür.
- **Neden max?** Aynı sonucu öneren kurallardan en güçlüsü geçerli sayılır. Bulanık VEYA işlemi max ile yapılır. (Örnek 2'de "hemen şarj et" kümesini 4 kural öneriyor; en güçlüsü 0,3 alındı.)
- **Neden 27 kural?** Üç girdinin her birinde 3 küme var: 3 × 3 × 3 = 27 olası bileşim. İki sistemde de böyle.
- **Kaç kural çalışır?** Her girdide sıfırdan büyük üyeliği olan küme sayılarının çarpımı kadar: Örnek 1'de 2 × 2 × 1 = 4, Örnek 2'de 2 × 2 × 2 = 8.
- **Kümeler neden örtüşüyor?** Örtüşme olmasa her girdi tek kümeye düşer, tek kural çalışır ve sonuç kümenin merkezine "yapışır". Örtüşme sayesinde girdi azıcık değişince sonuç da sıçramadan, yumuşak değişir.
- **İki sistem nasıl bağlı?** 1. sistemin her parça için tahmin ettiği tüketimin ortalaması, 2. sistemin "yol zorluğu" girdisidir. Kışın tüketim artar, yol "zor"a kayar, araç daha erken şarj eder.
- **Neden eşik 55?** "Yakında şarj et" kümesinin tepesi 50'de. Eşik biraz üstünde seçildi; karar "hemen şarj et" tarafına kaydığında araç durur.
- **Mamdani ile Sugeno farkı?** Mamdani'de kural sonucu bir bulanık kümedir ve sonuç durulaştırmayla bulunur. Sugeno'da kural sonucu bir sayı ya da fonksiyondur, sonuç ağırlıklı ortalamayla doğrudan çıkar.
- **Elle bulunan sonuç neden programınkinden biraz farklı?** Ağırlık merkezi bir integraldir. Elle 2'şer ya da 10'ar birimlik kaba adımlarla toplanır; program 0,05'lik adımlar kullanır. Adım küçüldükçe iki sonuç birbirine yaklaşır.
