# Elle çözülmüş örnek: Mamdani çıkarımı adım adım

Sınavda projeden soru gelirse büyük ihtimalle bu adımlar sorulur: bulanıklaştırma, kural gücü, kırpma/birleştirme ve durulaştırma. Bu örnek sayfadaki **"Sınav örneği"** düğmesiyle aynıdır; her adımı ekranda da görebilirsiniz.

**Girdiler:** hız = 70 km/sa, sıcaklık = 10 °C, eğim = %0, SOC = %60, kapasite = 60 kWh

## Üyelik fonksiyonları

Trapez `[a, b, c, d]`: `a`'dan `b`'ye yükselir, `b`–`c` arası 1'dir, `c`'den `d`'ye iner. Üçgende `b = c`'dir.

| Değişken | Küme 1 | Küme 2 | Küme 3 |
|---|---|---|---|
| Hız (km/sa) | Düşük `[5, 5, 20, 60]` | Orta `[20, 60, 60, 100]` | Yüksek `[60, 100, 140, 140]` |
| Sıcaklık (°C) | Soğuk `[-20, -20, 0, 20]` | Ilıman `[0, 20, 20, 40]` | Sıcak `[20, 40, 50, 50]` |
| Eğim (%) | İniş `[-8, -8, -4, 0]` | Düz `[-4, 0, 0, 4]` | Çıkış `[0, 4, 8, 8]` |

Çıkış, tüketim (kWh/100 km): Çok az `[8, 8, 10, 14]`, Az `[10, 14, 14, 18]`, Orta `[14, 18, 18, 22]`, Yüksek `[18, 22, 22, 26]`, Çok yüksek `[22, 26, 32, 32]`.

## Adım 1: Bulanıklaştırma

**Hız = 70**
- Düşük: 70 > 60 olduğu için **0**
- Orta: iniş kenarında (60–100), μ = (100 − 70) / (100 − 60) = 30 / 40 = **0,75**
- Yüksek: çıkış kenarında (60–100), μ = (70 − 60) / (100 − 60) = 10 / 40 = **0,25**

**Sıcaklık = 10**
- Soğuk: iniş kenarında (0–20), μ = (20 − 10) / 20 = **0,5**
- Ilıman: çıkış kenarında (0–20), μ = (10 − 0) / 20 = **0,5**
- Sıcak: 10 < 20 olduğu için **0**

**Eğim = 0**
- Düz = **1**, iniş = 0, çıkış = 0

Dikkat: komşu kümelerin üyelikleri toplamı her zaman 1 (0,75 + 0,25; 0,5 + 0,5). Kümeler bilerek böyle örtüştürüldü.

## Adım 2: Kural gücü (VE = min)

27 kuralın sadece tüm koşulları sıfırdan büyük olanları çalışır. Hız için 2, sıcaklık için 2, eğim için 1 küme aktif olduğundan **2 × 2 × 1 = 4 kural** çalışır:

| # | Kural | Güç |
|---|---|---|
| 1 | EĞER hız orta VE hava soğuk VE yol düz İSE tüketim **orta** | min(0,75; 0,5; 1) = **0,5** |
| 2 | EĞER hız orta VE hava ılıman VE yol düz İSE tüketim **az** | min(0,75; 0,5; 1) = **0,5** |
| 3 | EĞER hız yüksek VE hava soğuk VE yol düz İSE tüketim **çok yüksek** | min(0,25; 0,5; 1) = **0,25** |
| 4 | EĞER hız yüksek VE hava ılıman VE yol düz İSE tüketim **yüksek** | min(0,25; 0,5; 1) = **0,25** |

## Adım 3: Kırpma ve birleştirme (max)

Her çıkış kümesi, onu öneren kuralın gücü yüksekliğinde kırpılır. Aynı kümeyi birden fazla kural önerseydi en büyüğü alınırdı (max). Burada her kümeyi tek kural öneriyor:

- Az → 0,5'te kırpılır
- Orta → 0,5'te kırpılır
- Yüksek → 0,25'te kırpılır
- Çok yüksek → 0,25'te kırpılır
- Çok az → hiç çalışmaz (0)

Kırpılmış kümeler üst üste konur ve her noktada en büyük değer alınır. Böylece tek bir birleşik alan oluşur.

## Adım 4: Durulaştırma (ağırlık merkezi)

```text
z* = Σ z · μ(z) / Σ μ(z)
```

Elle hesap için birleşik alanı 2'şer birim aralıklarla örnekleyelim:

| z | 8 | 10 | 12 | 14 | 16 | 18 | 20 | 22 | 24 | 26 | 28 | 30 | 32 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| μ(z) | 0 | 0 | 0,5 | 0,5 | 0,5 | 0,5 | 0,5 | 0,25 | 0,25 | 0,25 | 0,25 | 0,25 | 0,25 |

- Σ z·μ(z) = 0,5 × (12 + 14 + 16 + 18 + 20) + 0,25 × (22 + 24 + 26 + 28 + 30 + 32) = 40 + 40,5 = **80,5**
- Σ μ(z) = 0,5 × 5 + 0,25 × 6 = **4**
- z* = 80,5 / 4 ≈ **20,1 kWh/100 km**

Program aynı hesabı 0,05'lik adımlarla yapar ve **19,69 kWh/100 km** bulur. Adım küçüldükçe sonuç gerçek ağırlık merkezine yaklaşır; elle yapılan kaba örneklemeyle aradaki fark bundandır.

> Bazı kaynaklarda hızlı yöntem olarak **ağırlıklı ortalama** da kullanılır: her kümenin merkezi, kırpma değeriyle ağırlıklandırılır.
> (0,5 × 14 + 0,5 × 18 + 0,25 × 22 + 0,25 × 27,92) / (0,5 + 0,5 + 0,25 + 0,25) ≈ **19,0**
> Bu, ağırlık merkezinin yaklaşık hâlidir; sınavda hangi yöntemin istendiğine dikkat edin.

## Adım 5: Tüketimden menzile

```text
Kullanılabilir enerji E = 60 × (60 − 10) / 100 = 30 kWh       (%10 rezerv)
Menzil R = 100 × E / z* = 100 × 30 / 19,69 ≈ 152 km
```

## Sınavda sorulabilecek kısa sorular

- **Neden min?** Kuralda koşullar "VE" ile bağlı. Bulanık VE işlemi min ile yapılır: zincir en zayıf halkası kadar güçlüdür.
- **Neden max?** Aynı sonucu öneren kurallardan en güçlüsü geçerli sayılır. Bulanık VEYA işlemi max ile yapılır.
- **Neden 27 kural?** Üç girdinin her birinde 3 küme var: 3 × 3 × 3 = 27 olası bileşim.
- **Neden 4 kural çalıştı?** Hız 2 kümede, sıcaklık 2 kümede, eğim 1 kümede sıfırdan büyük üyeliğe sahip: 2 × 2 × 1 = 4.
- **Kümeler neden örtüşüyor?** Örtüşme olmasa her girdi tek kümeye düşer, tek kural çalışır ve sonuç kümenin merkezine "yapışır". Örtüşme sayesinde hız 69'dan 71'e çıktığında tüketim sıçramadan, yumuşak değişir. Sayfadaki kontrol yüzeyi bunu gösterir.
- **Mamdani ile Sugeno farkı?** Mamdani'de kural sonucu bir bulanık kümedir ve sonuç durulaştırmayla bulunur. Sugeno'da kural sonucu bir sayı ya da fonksiyondur, sonuç ağırlıklı ortalamayla doğrudan çıkar.
