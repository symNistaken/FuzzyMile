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
- Şarj: %80'e kadar (uzun boşluk varsa daha fazla, aşağıya bakın), 50 kW sabit güçle (süre = enerji / güç). Basit tutmak için şarj eğrisi modellenmedi.

### Harita
- MapLibre GL JS 6.23 (ESM, unpkg'den `import()` ile), altlık stil OpenFreeMap "liberty", arazi Mapterhorn (terrarium, anahtarsız). Eğim (pitch) ~60°, arazi abartısı 1,4.
- Kütüphane, stil ya da WebGL 8–10 saniyede yüklenemezse sade SVG yedek görünüme geçilir. `?yedek` adres parametresi haritayı hiç denemeden yedek görünümü açar (internetsiz prova).
- Uygulama ES modülleri kullandığı için dosya çift tıklanarak değil, yerel sunucuyla (`py -m http.server 8000`) ya da GitHub Pages üzerinden açılır.

### Bilinen sınırlamalar
- Tüketim çıkışı en fazla ~28 kWh/100 km; çok dik tırmanışlarda (Uludağ) gerçek tüketimin altında kalır.
- DEM yüzey yüksekliğidir: tünel ve viyadüklerde hesaplanan eğim gerçek yol eğiminden sapabilir.
- OSRM hızları yol türüne göre tahmini serbest akış hızlarıdır; trafik yoktur.

## 2026-12-20 – Şehirler arası rotalar, 3B araba, yeni arayüz

Kullanıcı geri bildirimi: sabit 3 rota yerine şehirler arası yolculuk; arkadan takip eden kamera yerine Türkiye haritası üstünde giden 3B araba; daha detaylı harita; arayüz baştan.

- **Şehirler:** 81 il merkezi seçilebilir (`data/iller.json`, konumlar OpenStreetMap'ten; Elazığ elle eklendi).
- **Hazır + canlı rota:** 16 büyük şehir arasındaki 120 rota önceden hesaplanıp `data/rotalar/` altına konur (internetsiz çalışır). Diğer il çiftleri, internet varsa tarayıcıda canlı hesaplanır. İki yol da aynı kodu kullanır: `src/rota/rotaHesapla.js`. Hazır rota ters yönde istenirse km'ler ve eğim işareti çevrilir (`rotaTersCevir`).
- **Yükseklik kaynağı değişti:** Open-Meteo istek sınırı (429) yüzünden yükseklik artık AWS Terrain Tiles (terrarium PNG, zoom 9 ≈ 240 m) karolarından okunur. Tarayıcıda canvas, Node'da `tools/png.mjs` ile çözülür. Örnekleme 500 m, ±1 km kayan ortalama.
- **İstasyonlar EPDK'dan:** İlk denemede OpenStreetMap kullanıldı (~1.300 istasyon), ama veri çok eksikti: Adana–Ankara arasında 500 km boyunca tek istasyon yoktu ve 120 rotanın yalnızca 38'inde araç kışın hedefe varabiliyordu. Bunun yerine EPDK'nın resmi listesi kullanılıyor (`https://apigateway.epdk.gov.tr/sarjIstasyonlari`, anahtarsız, 17.401 kayıt). Bunlardan yalnızca halka açık ve DC (hızlı) soketi olan 8.161 istasyon alındı, çünkü simülasyon 50 kW ile şarj ediyor. Üretmek için: `node tools/istasyon_guncelle.mjs`. Canlı rotada dış istasyon servisine istek atılmaz.
- **Şarj kuralı değişti:** "Batarya düşük + sıradaki istasyon yakın + yol kolay/normal" kuralı önce "Yakında şarj et" idi, artık "Hemen şarj et". Sebep: "yakında" kümesinin tepesi 50, eşik ise 55; araç her istasyonda kararı bir sonrakine erteliyordu ve %5 bataryayla bile durmadan yolda kalıyordu (yazın 120 rotanın 6'sında). Gerekçe: batarya düşükken yakındaki istasyona güvenip beklemek risklidir, o istasyon dolu ya da arızalı olabilir. Böylece batarya düşük satırındaki 9 kuralın hepsi "Hemen" oldu.
- **Uzun boşlukta %80'den fazla şarj:** Normalde %80'e kadar şarj edilir. Sıradaki istasyona varmak için daha fazlası gerekiyorsa (1. sistemin o yol için tahmin ettiği enerji + %10 yedek), en fazla %100'e kadar doldurulur. Van çevresinde 240 km'lik gerçek bir istasyon boşluğu var; kışın %80'le geçilemiyordu.
- **Sonuç:** 120 hazır rotanın hepsinde araç kışın da yazın da hedefe varıyor (%90 başlangıç, 60 kWh).
- **Eski 3 rota kaldırıldı** (Bursa–Uludağ dahil); yerlerini şehir çiftleri aldı.
- **Harita takılması (test notu):** Tarayıcı sekmesi ya da paneli gizliyken tarayıcı animasyonu durdurur, harita karoları gelmez ve harita beyaz görünür. Bu uygulamanın hatası değil; sekme görünür olunca düzelir.
- **Kamera:** Takip kamerası kaldırıldı. Rota seçilince harita rotayı ~45° eğik açıyla çerçeveler; kullanıcı fareyle döndürebilir.
- **3B araba:** Kenney "Car Kit" sedan modeli (CC0, `assets/model/`), three.js 0.187 ile MapLibre özel katmanında çizilir. Ekranda sabit boyda (~54 px) tutulur; gerçek ölçekte Türkiye haritasında görünmezdi. three.js yüklenemezse düz bir işaretçi kullanılır.
- **Harita:** OpenFreeMap liberty + Mapterhorn arazi (abartı 1,6) + gölgelendirme + gökyüzü/sis. "Uydu" düğmesi Sentinel-2 cloudless 2023 (EOX, CC BY-NC-SA 4.0; ticari olmayan ders projesi için uygun) katmanını açar.
- **Arayüz:** Tam ekran harita; solda ayarlar ve sonuç, sağda açılıp kapanan bulanık mantık paneli (sekmeli: tüketim / şarj kararı), altta oynatıcı ve yükseklik/batarya grafiği. Sonuç bölümünde aynı rota için kış/bahar/yaz karşılaştırması.

## 2026-12-20 – Serbest konum (il dışındaki yerler)

- **Karar:** Başlangıç ve varış artık il merkezlerinin yanında OpenStreetMap'te aranan herhangi bir yer ya da "enlem, boylam" olabilir. İl seçimi varsayılan kalır; 120 hazır rota aynen çalışır.
- **Arayüz:** Nereden/Nereye alt alta iki metin girişi (combobox); yazdıkça altta öneri listesi açılır (ok tuşları, Enter, Esc, fare). Öneriler: il merkezleri anında (internetsiz, Türkçe harf ve büyük/küçük farkı yok sayılır) ve servisler sağlıklıysa OSM araması. Girişten çıkınca yarım kalan metin seçili yerin adına döner.
- **Arama servisi Photon** (`photon.komoot.io`, OpenStreetMap verisi, anahtarsız, CORS açık). İlk denemede Nominatim kullanıldı ama genel sunucusunun politikası otomatik tamamlamayı yasaklıyor; Photon yazarken öneri için yapılmış. Yazmayı bıraktıktan 350 ms sonra, en az 3 harfle sorulur; önceki istek iptal edilir. Sonuçlar `bbox` ile Türkiye'yle sınırlıdır (`lang=tr` desteklenmiyor, 400 döner); koordinat girişi de Türkiye sınırları içinde olmalıdır. Gerekçe: şarj istasyonu verisi (EPDK) yalnızca Türkiye'yi kapsıyor, yurt dışında araç istasyonsuz kalırdı. "enlem, boylam" yazılırsa servise sorulmaz.
- **Sağlık kontrolü:** Açılışta, her 60 sn'de, çevrimiçi/çevrimdışı olaylarında ve bir arama ya da rota hatasında üç servis denenir: Photon, OSRM (`nearest`) ve yükseklik karosu (AWS). Biri yanıt vermezse uzak öneriler kapanır, yalnızca il önerileri çıkar ve "yalnızca iller önerilir" notu görünür; servisler dönünce otomatik açılır. Gerekçe: aranan yer her zaman canlı rota ister, sunumda servis düşerse uygulama bozuk görünmemeli.
- **Öneri metni ve sırası:** Photon Türkiye'de `district` alanına mahalleyi, `city` alanına ilçeyi, `state` alanına ili koyar; ilçeler ayrı bir tür olarak işaretlenmez (`place:town` + `admin_level 6`). İlk sürüm alt satıra `district ?? city` yazdığı için bazı sonuçlarda mahalle, bazılarında ilçe görünüyordu. Artık alt satır her zaman (sokak), mahalle, ilçe, il sırasıyla yazılır; tür öneki ("Sokak ·", "Yer ·") kullanılmaz. Öneri seçilince kutuya Google Haritalar gibi tam etiket yazılır ("Çağlar Sokak, Velibaba, Pendik, İstanbul"); haritadaki ve durum satırındaki kısa ad değişmez. Aynı sokağın aynı mahalledeki OSM parçaları tek öneri sayılır. Sıralama: il/ilçe, şehir/kasaba, köy, mahalle, sokak/cadde, diğer yerler (kararlı sıralama; 12 sonuç istenip 6'sı gösterilir). Yer adları Türkçe gelsin diye `Accept-Language: tr` başlığı gönderilir. Sokak aramasında il ya da ilçe adını da yazmak sonuçları daraltır ("çağlar sokak pendik").
- **Anlık konum:** Kutuya odaklanınca (ya da "kon" yazınca) listenin başında "Konumum" çıkar; seçilince tarayıcının konum izni istenir (`navigator.geolocation`, https ya da localhost gerekir). İzin verilmezse, zaman aşımı olursa ya da konum Türkiye dışındaysa listede hata mesajı görünür ve alan eski değerinde kalır. Diğer aranan yerler gibi canlı rota ister; bu yüzden servisler kapalıyken (yalnızca iller) sunulmaz.
- **Haritadan seçim:** Haritada boş bir noktaya tıklayınca (istasyon noktaları hariç) bir kutu açılır: bulunan adres ve "Buradan" / "Buraya" düğmeleri. Adres, Photon ters aramasıyla (`/reverse`, 1 km yarıçap) tıklanan noktaya en yakın kayıtlı yerden alınır; konum tıklanan noktanın kendisidir. Yakında kayıt yoksa ya da servis hata verirse koordinat kullanılır. Servisler sağlıksızsa ya da nokta Türkiye dışındaysa kutu bunu söyler, düğme göstermez. Açık kutu varken başka bir noktaya tıklamak kutuyu taşır. Yedek (internetsiz) görünümde gerçek harita olmadığı için bu özellik yoktur. Arama kutularının üzerine gelince sokak aramasında il/ilçe adını yazma ipucu görünür.
- **Aranan yerler her zaman canlı hesaplanır** (hazır rota yalnızca iki ucu da il merkezi olanlarda). Rota 2 km'den kısaysa hata verilir (istasyon kuralları ve parçalama anlamsız kalır). Nokta en yakın yola 3 km'den uzaksa durum satırında uyarı çıkar (OSRM noktayı en yakın yola yapıştırır).
- Kodda: `src/rota/yerArama.js` (arama, il önerisi, sağlık), `src/arayuz/yerSecici.js` (combobox), `src/rota/rotaKaynagi.js` (yer = `{ad, konum, il}`), testler `tests/yerArama.test.mjs` (`node --test tests/yerArama.test.mjs`).

## 2026-12-21 – Arayüz yeniden tasarımı (eren/tasarim)

Google Haritalar benzeri, harita merkezli üç düzen denendi (yüzen kartlar, tek sol panel, sunum panosu); **tek sol panelli düzen seçildi**, diğerleri silindi.
- **Masaüstü:** Tam ekran harita. Solda arama kartı ve altında sekmeli panel (Ayarlar, Bulanık mantık). Altta oynatıcı; tutamaçtan tıklayarak ya da sürükleyerek grafik küçültülebilir.
- **Telefon (masaüstüyle eşit öncelik):** Üstte arama kartı, altta sürüklenebilir alt sayfa (küçük, orta, büyük) ve üç sekme (Yolculuk, Ayarlar, Bulanık mantık). Harita/Uydu düğmeleri sayfanın hemen üstünde.
- **Harita çerçevesi:** Düzen, rotanın kartların altında kalmaması için CSS değişkenlerini bildirir: `--harita-ust/-alt/-sol/-sag` (px). `bosluk()` (`src/uygulama.js`) bunları okur. Alt sayfa yüksekliği değişince rota yeniden çerçevelenir.
- **Dosyalar:** ortak bileşen stilleri `bilesenler.css`, düzen ve renk `style.css`, alt sayfa davranışı `src/arayuz/altSayfa.js`.
- Kural değişmedi: sade ve resmi, gradyan, ağır gölge ve emoji yok; açıklama metinleri korundu.

## Açık sorular

- Arayüzde üyelik fonksiyonu grafikleri (prototipteki gibi) şarj sistemi için de gösterilsin mi?
