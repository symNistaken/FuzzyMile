# Sunum akışı ve prova rehberi

Sunum PowerPoint değil: **projeyi açıp üzerinden anlatıyoruz.** Bu belge, uygulamada hangi sırayla neye tıklanacağını ve her durakta ne söyleneceğini veriyor. Aşağıdaki tüm sayılar uygulamadan alındı, aynısı ekranda görünür.

- **Uygulama:** https://symnistaken.github.io/FuzzyMile/
- **Destek slaytları** (formül ve tablo göstermek için, gerekirse): https://symnistaken.github.io/FuzzyMile/sunum/ · ok tuşlarıyla gezilir, `f` tam ekran, adresin sonuna `#8` yazınca 8. slayta gider
- **Yedek:** internet yoksa https://symnistaken.github.io/FuzzyMile/?yedek ya da yerelde `py -m http.server 8000` (hazır rotalar internetsiz çalışır, harita yerine sade çizim gelir)

---

## Hazırlık (sunumdan önce)

- [ ] Uygulamayı ve slaytları ayrı sekmelerde aç. İlk açılışta harita karoları birkaç saniyede gelir.
- [ ] Tarayıcıyı tam ekran yap (F11). Sekme arka planda kalırsa harita beyaz görünebilir; ön plana alınca düzelir.
- [ ] Projeksiyonda yazılar küçük kalırsa tarayıcıyı `Ctrl +` ile %110–125'e büyüt.
- [ ] İnternet zayıfsa yerel kopyayı hazırla: proje klasöründe `py -m http.server 8000`, sonra `http://localhost:8000`.
- [ ] Slaytların PDF'i: slayt sekmesinde `Ctrl P` → "PDF olarak kaydet". Her slayt bir sayfa olur.

---

## Anlatım akışı (~10 dakika)

### 1. Açılış: problem (1 dk)

**Ekran:** Uygulama açık, İstanbul → Ankara seçili, Bahar 15 °C.

**Söylenecek:** "Elektrikli araçla uzun yola çıkan birinin iki sorusu var: bu yolda ne kadar enerji harcarım, nerede şarj etmeliyim? İkisinin de cevabı sözel: 'hız yüksek ve hava soğuksa çok harcar', 'batarya orta ama sıradaki istasyon uzaksa şarj et.' Bu yüzden bulanık mantık kullandık. Projede birbirine bağlı iki Mamdani sistemi var."

### 2. Ekranı tanıt (1 dk)

- **Sol üst kart:** nereden/nereye (il, ilçe ya da sokak yazınca öneri çıkar; haritaya tıklayıp da seçilebilir) ve mevsim düğmeleri (tüm rota için tek ortalama sıcaklık).
- **Sol alt kart, iki sekme:** **Ayarlar** (özel sıcaklık, başlangıç şarjı, batarya, sonuç, mevsim karşılaştırması) ve **Bulanık mantık** (iki sistemin adımları). Ayarlar'daki sonuç: 444 km, 3 şarj molası, ortalama 22,8 kWh/100 km, 6 sa 8 dk.
- **Harita:** Rota tüketime göre renkli (yeşil az, kırmızı çok). Beyaz noktalar EPDK'dan alınan gerçek hızlı şarj istasyonları, yeşil olanlar aracın durduğu yerler.
- **Alt kart:** Oynat / Başa sar / hız seçimi; sağ üstte aracın anlık konumu, bataryası, hızı, eğimi, rakımı ve tüketimi. Grafikte yükseklik profili (gri), batarya çizgisi (koyu), şarj molaları (yeşil dikey çizgi), geçilen istasyonlar (kesikli çizgi); en alttaki renkli şerit tüketim (mavi geri kazanım, yeşil az, kırmızı çok). Batarya çizgisinin her yükselişi bir şarj.

### 3. 1. sistem: tüketim (2 dk)

**Ekran:** "Oynat"a bas, araç birkaç km gitsin, "Duraklat". Soldaki **Bulanık mantık** sekmesine geç; içinde **1. Tüketim** alt sekmesi açık olsun. (Oynat bu sekmeyi kendiliğinden açmaz.)

**Söylenecek:** "Rota 1 km'lik parçalara bölündü. Her parçanın hızı ve eğimi gerçek veriden geliyor. Sistem her parçada üç girdiye bakıyor: hız, sıcaklık, eğim."

Paneli yukarıdan aşağı oku:
1. **Bulanıklaştırma:** "Kırmızı dikey çizgi girdi değeri. Kümeleri nerede kestiği üyelik derecesi. Örneğin hız iki kümeye birden ait: kümeler örtüşüyor, komşu üyeliklerin toplamı 1."
2. **Çalışan kurallar:** "27 kuraldan yalnızca koşulları sıfırdan büyük olanlar çalışıyor. Koşullar VE ile bağlı, o yüzden kuralın gücü üyeliklerin en küçüğü: min."
3. **Kırpma:** "Her kural kendi çıkış kümesini kendi gücü kadar kırpıyor. Aynı kümeyi öneren birden çok kural varsa en güçlüsü alınıyor: max. Yeşil dolu alan sonuç kümesi."
4. **Ağırlık merkezi:** "Bu alanın ağırlık merkezi bize tek bir sayı veriyor: bu parçanın tüketimi."

### 4. 2. sistem: şarj kararı ve iki sistemin zinciri (3 dk) ← sunumun en önemli kısmı

**Ekran:** Alttaki profilde **km 130** civarına tıkla (km 126'daki "ZİRVE ET" istasyonunun hemen ilerisi; tam üstüne tıklanırsa bir önceki istasyon görünebilir). Bulanık mantık sekmesinde **2. Şarj kararı** kendiliğinden açılır.

**Söylenecek:** "Araç her istasyona geldiğinde ikinci sistem 'burada şarj edeyim mi?' diye soruyor. Üç girdisi var: kalan batarya, sıradaki istasyonun uzaklığı ve yol zorluğu. **Yol zorluğu 1. sistemin çıktısı:** bu istasyondan sıradakine kadar tahmin edilen ortalama tüketim. Yani iki sistem zincirleme çalışıyor."

- Baharda burada: batarya %45, sıradaki istasyon 27 km, yol zorluğu 23,7 → **aciliyet 54 → eşik 55'in hemen altında, devam ediyor.**

**Ekran:** Üstteki **Kış −2 °C** düğmesine bas (araç aynı yerde kalır).

- Kışın aynı istasyonda: batarya %37, yol zorluğu 27,5 → **aciliyet 63 → şarj ediyor.**

**Söylenecek:** "Aynı istasyon, sadece mevsim değişti. Kışın 1. sistem daha çok tüketim tahmin etti; hem batarya daha düşük hem yol 'zor' göründü, 2. sistem şarj kararı verdi. Zincirin etkisi tam bu."

**Ekran:** Tekrar **Bahar**'a dön, profilde **km 155** civarına tıkla (Akyazı Kuzey OHT): aciliyet 66, %34 → %80, 33 dakika şarj.

### 5. Mevsim karşılaştırması (1 dk)

**Ekran:** **Ayarlar** sekmesinde, Sonuç'un altındaki "Mevsim karşılaştırması" tablosu.

**Söylenecek:** "Aynı rota kışın 26,0, yazın 21,6 kWh/100 km. 120 hazır rotanın hepsinde baktık: kışın tüketim yaza göre %31 fazla, şarj molası neredeyse iki katı (9,0'a karşı 4,9). 120 rotanın hepsi üç mevsimde de hedefe varıyor."

### 6. Geri kazanım (1 dk, isteğe bağlı)

**Ekran:** Nereden kutusuna **Bursa** yazıp "Bursa il merkezi" önerisini seç; nereye için aynı şekilde **Eskişehir** (hazır rota, 150 km). **Ayarlar** sekmesinde "Özel sıcaklık"a **20** yaz. Sonra **Bulanık mantık** sekmesine geç ve profilde **km 29**'a tıkla (alt kartta "Konum 29" ve "Tüketim −1,4" görünene kadar biraz sağa/sola tıkla). Profile tıklayınca "2. Şarj kararı" açılırsa **1. Tüketim**'e geç.

**Söylenecek:** "İnişte elektrikli araç motoru jeneratör gibi çalıştırır, bataryayı biraz doldurur. Bunun için çıkışta negatif bir 'geri kazanım' kümesi var. Burada eğim yaklaşık %−4, hız 65, hava ılıman: tüketim **−1,4 kWh/100 km**, yani batarya çok az doluyor." (1. Tüketim sekmesinde eğim "iniş" kümesinde, çalışan kurallar "geri kazanım" sonucunu veriyor.)

### 7. Canlı rota ve harita (1 dk, internet varsa)

**Ekran:** Önce **Bahar**'a bas (özel sıcaklık 15'e döner). Nereden kutusuna **Muğla** yazıp "Muğla il merkezi"ni seç (listede Kastamonu'daki "Muğlas" köyü de çıkar, ona dikkat), nereye için **Sinop il merkezi**. Kutuların altında önce "Rota canlı hesaplanıyor…", sonra "Arazi yüksekliği okunuyor…" yazar; yaklaşık 10 saniye sonra "Canlı hesaplandı: 1.053 km, 33 şarj istasyonu" gelir.

**Söylenecek:** "16 büyük şehir arasındaki 120 rota hazır, internetsiz çalışıyor. Diğer il çiftleri tarayıcıda canlı hesaplanıyor: güzergâh OSRM'den, yükseklik uydu kaynaklı arazi verisinden, istasyonlar EPDK'nın resmi listesinden. 81 ilin hepsi ve OpenStreetMap'te aranan herhangi bir yer seçilebiliyor." (1.053 km, 6 mola.)

Serbest konumu göstermek istersen: Nereye kutusuna **kadıköy** ya da bir sokak adı yaz, çıkan öneriyi seç; ya da haritada boş bir noktaya tıklayıp **Buraya**'yı seç. (Arama servisleri düşerse kutu yalnızca il önerir.)

İstersen sağ üstteki **Uydu**'ya bas, haritayı fareyle döndür.

### 8. Kapanış: tasarımda öğrendiğimiz (1 dk)

**Söylenecek:** "İlk kural tablomuzda 'batarya düşük ama istasyon yakınsa, yakında şarj et' vardı. Sözel olarak mantıklıydı. Ama 'yakında' kümesinin tepesi 50, eşik 55 olduğu için araç her istasyonda kararı ertelendi ve %5 bataryayla bile durmadı. Kuralı 'hemen şarj et' yaptık. Buradan öğrendiğimiz: kurallar tek tek doğru görünse de çıkış kümeleri ve karar eşiğiyle birlikte test edilmeli."

İstenirse slaytlarda: **#13** (bu açık), **#12** (120 rota sonuçları), **#8** ve **#10** (iki elle çözülmüş örnek).

---

## Sınavda "projeyi anlatın" gelirse: yazılı cevap iskeleti

Sırayla şunları yaz. Parantez içindeki sayılar akılda kalsın.

1. **Amaç:** Elektrikli aracın bir rotadaki tüketimini tahmin eden ve şarj istasyonlarında şarj kararı veren iki bulanık sistem. Kullanıcı il seçer, araç haritada ilerler, her bulanık adım ekranda görünür.
2. **Yöntem:** Mamdani. Trapez üyelik fonksiyonları, kümeler örtüşür (komşu üyelikler toplamı 1). VE = min, birleştirme = max, durulaştırma = ağırlık merkezi `z* = Σ z·μ(z) / Σ μ(z)`.
3. **1. sistem (tüketim):** Girdiler hız (düşük/orta/yüksek), sıcaklık (soğuk/ılıman/sıcak), eğim (iniş/düz/çıkış). Çıkış tüketim kWh/100 km: geri kazanım, çok az, az, orta, yüksek, çok yüksek. 3 × 3 × 3 = 27 kural. Bir kural örneği yaz: "EĞER hız orta VE sıcaklık ılıman VE eğim düz İSE tüketim az."
4. **2. sistem (şarj kararı):** Girdiler batarya (düşük/orta/yüksek), sıradaki istasyon (yakın/orta/uzak), yol zorluğu (kolay/normal/zor). Çıkış aciliyet 0–100: bekleyebilir, yakında şarj et, hemen şarj et. 27 kural. Aciliyet ≥ 55 ise durulur, %80'e şarj edilir.
5. **Zincir:** Yol zorluğu, sıradaki istasyona kadar 1. sistemin tahmin ettiği ortalama tüketimdir. Kışın tüketim artar → yol zor → daha erken şarj.
6. **Örnek hesap:** 70 km/sa, 10 °C, düz → hız orta 0,75 / yüksek 0,25, sıcaklık soğuk 0,5 / ılıman 0,5 → 4 kural (0,5; 0,5; 0,25; 0,25) → ağırlık merkezi **≈ 19,7 kWh/100 km**. (Tam adımlar: [SINAV_ORNEKLERI.md](SINAV_ORNEKLERI.md).)
7. **Sonuç:** 120 rota, üç mevsim: hepsi hedefe varıyor. Kış 24,6 / yaz 18,8 kWh/100 km (%31 fark). Ortalama mola kışın 9,0, yazın 4,9.
8. **Öğrenilen:** "Yakında şarj et" kuralı ile eşik 55 birlikte erteleme açığı yarattı; düşük bataryada her durumda "hemen şarj et" yapıldı.
9. **Sınırlamalar:** Kurallar örnek değer, kalibre değil; tek ortalama sıcaklık; sabit 50 kW şarj; trafik yok.

---

## Olası sorular ve kısa cevaplar

Bulanık mantığın genel soruları (neden min/max, neden 27 kural, kaç kural çalışır, örtüşme, Mamdani–Sugeno) [SINAV_ORNEKLERI.md](SINAV_ORNEKLERI.md)'nin sonunda. Projeye özel olanlar:

- **Neden bulanık, neden kesin kural değil?** Kesin kural "%39,9 → şarj, %40,1 → devam" der ve diğer girdilere bakmaz. Bulanık sistemde üç girdi birlikte ve yumuşak etki eder; kurallar sözel ve okunabilir.
- **Neden eşik 55?** "Yakında şarj et" kümesinin tepesi 50. Eşik onun biraz üstünde: karar "hemen" tarafına kaydığında durulur.
- **Neden 1 km'lik parça?** Hız ve eğim yol boyunca değişir; 1 km bu değişimi yakalayacak kadar kısa, 120 rotada ~95.000 parçayı hızlı hesaplayacak kadar uzun.
- **Veriler nereden?** Güzergâh ve yol hızları OSRM/OpenStreetMap, yükseklik AWS Terrain Tiles, şarj istasyonları EPDK'nın resmi listesi (halka açık hızlı şarj, 8.161 istasyon).
- **Neden OpenStreetMap istasyonları değil?** OSM'de çok eksikti (Adana–Ankara arasında 500 km boşluk). Kışın 120 rotanın sadece 38'i varabiliyordu; EPDK ile hepsi varıyor.
- **Eşik ya da kural değişirse?** Örneğin batarya %41, istasyon 50 km, zorluk 16,5 → aciliyet 51,4 (devam). Batarya %35 olunca 56,8 (şarj). Yol zorluğu 22 olunca 61,0 (şarj).
- **Kümeler neden bu değerler?** Ders projesi için mantıklı aralıklar seçildi; gerçek bir araçla kalibre edilmedi. Sonuçlar gerçek elektrikli araçların davranışıyla aynı yönde (kışın belirgin şekilde daha fazla tüketim).
- **İnternet yoksa?** Hazır 120 rota yine çalışır; harita yerine sade bir kuşbakışı çizim gelir. Canlı rota hesabı internet ister.
- **Bulanık motor hazır kütüphane mi?** Hayır, dış kütüphanesiz elle yazıldı (`src/bulanik/motor.js`, ~80 satır).
