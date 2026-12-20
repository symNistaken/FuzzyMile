# Kararlar

Alınan tasarım kararları ve gerekçeleri. Yeni karar en alta, tarihle eklenir.

## 2026-12-20 – Başlangıç

- **İsim:** FuzzyMile (ilk adı BulanikYol idi). "The Green Mile" filminden esinlenildi.
- **Konu:** Bulanık mantıkla elektrikli araç rota, menzil ve şarj planlaması. Başlangıç fikri arkadaşımızın tek ekranlı menzil tahmini projesiydi ([BilalBerkeCeylan/Bulanik-Bir-Proje](https://github.com/BilalBerkeCeylan/Bulanik-Bir-Proje)); geliştirilmiş hali `prototip/` klasöründe.
- **İki bulanık sistem:** (1) tüketim tahmini, (2) şarj kararı. Gerekçe: tek sistem fazla basit kalıyordu; iki sistemin zincirleme çalışması (biri tahmin eder, öbürü bu tahminle karar verir) projeye derinlik katar.
- **Çıkarım yöntemi:** Mamdani (VE = min, birleştirme = max, durulaştırma = ağırlık merkezi). Dersin temel konusu ve elle anlatması kolay.
- **Kümeler örtüşür:** Komşu girdi kümelerinin üyelik toplamı 1. Gerekçe: prototipin ilk halinde kümeler az örtüştüğü için farklı senaryolar aynı sonucu veriyordu (üçü de 17,79). Örtüşmeyle birden fazla kural çalışır, sonuç yumuşak değişir.
- **Kurallar elle yazılır,** formülle üretilmez. Her kuralın bir gerekçesi olmalı (sınavda sorulabilir).
- **Rota:** Hazır, önceden hazırlanmış gerçek rotalar. Kullanıcı haritada serbest rota çizmez (dış servise bağımlılık ve sunumda bozulma riski).
- **Sıcaklık:** Rota boyunca tek bir ortalama değer; arayüzde kış/yaz karşılaştırması.
- **Görünüm:** Eğik 3B harita üzerinde araba animasyonu. İnternet yoksa yedek görünüm.
- **Teknoloji:** Derleme adımı olmayan düz HTML/CSS/JS; GitHub Pages'te yayın (bu yüzden repo public).
- **Çalışma düzeni:** 2-3 kişi, farklı bilgisayarlar. Herkes kendi dalında çalışır, PR ile birleştirir. Ortak bilgi CLAUDE.md, PLAN.md ve bu dosyada tutulur.

## 2026-12-20 – Rota verisi, şarj sistemi, harita

### Rota verisi
- Her rota `data/rotalar/<id>.json`; liste `data/rotalar/index.json`. Dosyalar `node tools/rota_olustur.mjs` ile bir kez üretilir ve repoya konur, böylece uygulama çalışırken rota için internet gerekmez.
- Alanlar: `ornekler` = her 250 m'de `[boylam, enlem, km, yükseklik m]` (harita çizgisi, araba konumu, profil); `parcalar` = her 1 km'de `{km0, km1, hiz, egim}` (simülasyon); `istasyonlar` = `{ad, km, konum}`.
- Kaynaklar (ücretsiz, anahtarsız): güzergâh ve yol hızı OSRM (OpenStreetMap), yükseklik Open-Meteo (Copernicus DEM 90 m), istasyonlar Overpass (OSM `amenity=charging_station`).
- Eğim, yumuşatılmış yükseklikten hesaplanır ve ±%8'e kırpılır (tüketim sisteminin girdi aralığı). Yola 1,5 km'den uzak istasyonlar alınmaz; birbirine 15 km'den yakın istasyonlardan ilki tutulur; adı "Not Active" vb. olanlar atılır.
- Rotalar: İstanbul–Ankara (433 km, otoyol + Bolu Dağı), Bursa–Uludağ (33 km, ~1.750 m tırmanış), Antalya–Konya (266 km, Toros geçişi, iki istasyon arası 150 km).

### Tüketim sistemi (1. sistem)
- Prototiptekiyle aynı, tek ek: altıncı çıkış kümesi **Geri kazanım** `[-8, -8, -4, 2]` (rejeneratif frenleme). Düşük/orta hız + ılıman hava + iniş kuralları artık bu kümeyi verir. Gerekçe: inişte bataryanın biraz dolması rota grafiğinde görünür ve gerçekçidir. Düz yoldaki sonuçlar (ve `prototip/SINAV_ORNEGI.md`) değişmez.

### Şarj kararı sistemi (2. sistem)
- Araç bir istasyona geldiğinde çalışır: "burada şarj edeyim mi?"
- Girdiler: **Batarya** (%, düşük/orta/yüksek), **Sıradaki istasyon** (km, yakın/orta/uzak; son istasyondan sonra hedefe olan mesafe), **Yol zorluğu** (kWh/100 km, kolay/normal/zor). Yol zorluğu, bu istasyondan sıradakine kadar 1. sistemin tahmin ettiği ortalama tüketimdir: iki sistem zincirleme çalışır.
- Çıkış: **Şarj aciliyeti** 0–100 (bekleyebilir / yakında şarj et / hemen şarj et). 27 kural elle yazıldı (`src/bulanik/sarj.js`).
- Karar: aciliyet ≥ 55 ise durulur. "Yakında" kümesinin tepesi 50 olduğu için eşik biraz üstünde seçildi; karar "hemen"e kaydığında durulur.
- Şarj: %80'e kadar, 50 kW sabit güçle (süre = enerji / güç). Basit tutmak için şarj eğrisi modellenmedi.

### Harita
- MapLibre GL JS 6.23 (ESM, unpkg'den `import()` ile), altlık stil OpenFreeMap "liberty", arazi Mapterhorn (terrarium, anahtarsız). Eğim (pitch) ~60°, arazi abartısı 1,4.
- Kütüphane, stil ya da WebGL 8–10 saniyede yüklenemezse sade SVG yedek görünüme geçilir. `?yedek` adres parametresi haritayı hiç denemeden yedek görünümü açar (internetsiz prova).
- Uygulama ES modülleri kullandığı için dosya çift tıklanarak değil, yerel sunucuyla (`py -m http.server 8000`) ya da GitHub Pages üzerinden açılır.

### Bilinen sınırlamalar
- Tüketim çıkışı en fazla ~28 kWh/100 km; çok dik tırmanışlarda (Uludağ) gerçek tüketimin altında kalır.
- DEM yüzey yüksekliğidir: tünel ve viyadüklerde hesaplanan eğim gerçek yol eğiminden sapabilir.
- OSRM hızları yol türüne göre tahmini serbest akış hızlarıdır; trafik yoktur.

## Açık sorular

- Arayüzde üyelik fonksiyonu grafikleri (prototipteki gibi) şarj sistemi için de gösterilsin mi?
- Kış/yaz karşılaştırması yan yana mı gösterilsin, yoksa sırayla mı?
