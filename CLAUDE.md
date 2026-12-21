# FuzzyMile

Bulanık mantık dersi projesi. Elektrikli bir araç seçilen rotada ilerlerken iki bulanık sistem çalışır:

1. **Tüketim sistemi:** hız, sıcaklık ve eğimden her rota parçasının tüketimini (kWh/100 km) tahmin eder. Batarya bu tüketime göre düşer.
2. **Şarj kararı sistemi:** kalan batarya, sıradaki istasyona mesafe ve önündeki yolun zorluğundan şarj aciliyetini çıkarır (bekleyebilir / yakında şarj et / hemen şarj et).

Kullanıcı başlangıç ve varışı 81 il merkezinden, OpenStreetMap'te (Photon) aradığı herhangi bir yerden, koordinattan, anlık konumundan ya da haritaya tıklayarak seçer (aranan yerler canlı rota ister; servisler düşerse yalnızca iller). Rota eğik (3B) Türkiye haritasında gösterilir; 3B bir araba (three.js) rotada ilerler, kamera arabayı takip etmez. Rota için tek bir ortalama sıcaklık seçilir (kış/yaz karşılaştırması).

Proje sınıfta sunulacak ve sınavda anlatılacak. Bu yüzden **açıklanabilirlik, süsten önemlidir**: her bulanık adım (bulanıklaştırma, kural gücü, birleştirme, durulaştırma) arayüzde görünür olmalı.

## Birden fazla kişi ve bilgisayar

Bu repo 2-3 kişi tarafından, farklı bilgisayarlarda, her biri kendi Claude'uyla geliştiriliyor. Claude'un hafızası bilgisayarlar arasında paylaşılmaz; ortak bilgi yalnızca bu repodadır.

- İşe başlamadan önce [docs/PLAN.md](docs/PLAN.md) ve [docs/KARARLAR.md](docs/KARARLAR.md) dosyalarını oku.
- Bir göreve başlarken PLAN.md'de o maddeye adını yaz; bitirince işaretle. Bu güncellemeyi aynı PR'a koy.
- Yeni bir tasarım kararı alındığında (kütüphane seçimi, küme değerleri, kural değişikliği vb.) KARARLAR.md'ye tarih ve gerekçeyle ekle.
- Kullanıcıyla netleşmemiş büyük bir değişikliğe başlamadan önce sor.

## Git akışı

- Birden fazla kişi aynı anda çalışırken `main` dalına doğrudan push yapma: herkes kendi dalında çalışır (`ad/konu`, ör. `ahmet/sarj-sistemi`) ve Pull Request ile birleştirir.
- Tek bir kişi çalışıyorsa (diğerleri o sırada repoda değişiklik yapmıyorsa) doğrudan `main`'e commit ve push yapılabilir. Her durumda işe başlamadan `git pull`.
- İşi dosyalara göre bölüyoruz ki çakışma olmasın (PLAN.md'deki sahiplik tablosuna bak).
- Commit mesajları Türkçe, kısa ve ne yapıldığını anlatan cümleler olsun. Commit mesajlarına ve PR açıklamalarına "Co-Authored-By" ya da "Generated with Claude Code" gibi yapay zekâ imzası ekleme.

## Teknik kurallar

- Derleme adımı yok: düz HTML, CSS ve JavaScript (ES modülleri). Dış kütüphaneler CDN'den yüklenir.
- Yerelde çalıştırma: proje kökünde `py -m http.server 8000` (ya da `npx serve`), sonra `http://localhost:8000`.
- Bulanık mantık kodu dış kütüphanesiz, elle yazılır (dersin konusu bu). Üyelik fonksiyonları, kurallar ve durulaştırma okunabilir olmalı.
- Harita internet ister. İnternet yoksa sayfa çökmemeli; harita yerine sade bir yedek görünüm (rota şeridi ve yükseklik profili) gösterilmeli.
- Dosyalar UTF-8 (BOM'suz). Değişken ve fonksiyon adları Türkçe olabilir; mevcut stile uy.
- Arayüz stili: sade ve resmi. Gradyan, ağır gölge ve emoji yok.
- Arayüzdeki açıklama/yardım metinlerini sormadan silme.

## Klasörler

- `src/bulanik/` – bulanık motor ve iki sistemin tanımları
- `src/harita/` – harita, 3B araba katmanı ve yedek görünüm
- `src/arayuz/` – panel, grafikler, kontroller
- `src/rota/` – rota hesaplama (hazır rotalar ve tarayıcıda canlı hesaplama aynı kodu kullanır)
- `data/` – `iller.json`, `istasyonlar.json`, `rotalar/` (hazır rotalar, `tools/rota_olustur.mjs` ile üretilir)
- `assets/model/` – 3B araba modeli (Kenney, CC0)
- `src/simulasyon.js` – rota simülasyonu (iki sistemi birbirine bağlar)
- `docs/` – plan, kararlar, rapor, sınav örnekleri, sunum akışı
- `sunum/` – destek slaytları (HTML; grafikleri uygulamanın motoruyla üretir)
- `prototip/` – ilk sürüm (tek ekranlı menzil hesaplayıcı). Referans içindir; yeni kod `src/` altına yazılır.
