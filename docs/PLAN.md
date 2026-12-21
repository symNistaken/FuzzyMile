# Plan

Hedef: 3-4 günde çalışan uygulama, kalan sürede rapor, sunum ve prova. Toplam süre 1 hafta (başlangıç: 20 Aralık 2026).

Bir maddeye başlarken `Kim` sütununa adını yaz, durumu güncelle: `-` bekliyor, `devam` üzerinde çalışılıyor, `bitti`.

## Sahiplik (çakışmayı önlemek için)

| Alan | Klasör / dosyalar | Sorumlu |
|---|---|---|
| Bulanık sistemler | `src/bulanik/` | |
| Harita ve animasyon | `src/harita/` | |
| Arayüz ve grafikler | `src/arayuz/`, `index.html`, `style.css` | |
| Rota verisi | `data/rotalar/` | |
| Rapor ve sunum | `docs/` | |

## Görevler

### 1. Temel
| # | Görev | Kim | Durum |
|---|---|---|---|
| 1.1 | Repo iskeleti, CLAUDE.md, plan | symNistaken | bitti |
| 1.2 | Rota veri biçimini belirle (KARARLAR.md'ye yaz) | symNistaken | bitti |
| 1.3 | Bulanık motoru `prototip/model.js`'ten `src/bulanik/`'e taşı, genel hale getir (birden fazla sistem tanımlanabilsin) | symNistaken | bitti |

### 2. Bulanık sistemler
| # | Görev | Kim | Durum |
|---|---|---|---|
| 2.1 | Tüketim sistemi (hız, sıcaklık, eğim → kWh/100 km) | symNistaken | bitti |
| 2.2 | Şarj kararı sistemi: girdiler, kümeler, kural tablosu | symNistaken | bitti |
| 2.3 | Rota simülasyonu: parça parça batarya düşüşü, inişte rejeneratif frenleme, istasyonda şarj | symNistaken | bitti |

### 3. Harita ve animasyon
| # | Görev | Kim | Durum |
|---|---|---|---|
| 3.1 | Harita kütüphanesi seç ve eğik 3B görünümü kur | symNistaken | bitti |
| 3.2 | Rotayı haritada çiz, parçaları tüketime göre renklendir | symNistaken | bitti |
| 3.3 | Araba animasyonu (rotada ilerleme, hız ayarı, durdur/başlat) | symNistaken | bitti (ilk sürüm) |
| 3.4 | İnternet yoksa yedek görünüm | symNistaken | bitti |

### 4. Rota verisi
| # | Görev | Kim | Durum |
|---|---|---|---|
| 4.1 | 3-4 hazır rota (ör. İstanbul–Ankara, Bolu Dağı geçişi, şehir içi) | symNistaken | bitti (3 rota) |
| 4.2 | Rotalara şarj istasyonu noktaları | symNistaken | bitti |
| 4.3 | 81 il seçimi, 16 büyük şehir arası 120 hazır rota, diğerleri canlı | symNistaken | bitti |
| 4.4 | Serbest konum: OSM (Photon) ile yazdıkça öneri, anlık konum, haritadan seçim, servis sağlık kontrolü, servis düşerse yalnızca iller | Eren | bitti (`eren/serbest-konum` dalı, PR bekliyor) |

### 5. Arayüz
| # | Görev | Kim | Durum |
|---|---|---|---|
| 5.1 | Kontrol paneli: rota, mevsim, başlangıç şarjı, araç kapasitesi | symNistaken | bitti (ilk sürüm) |
| 5.2 | Yükseklik profili + batarya (SOC) grafiği, araba konumuyla senkron | symNistaken | bitti (ilk sürüm) |
| 5.3 | Anlık bulanık adımlar paneli (üyelikler, çalışan kurallar, durulaştırma) | symNistaken | bitti (üyelik ve çıkış/ağırlık merkezi grafikleriyle) |
| 5.4 | Kış/yaz karşılaştırması | symNistaken | bitti (sonuç panelinde tablo) |
| 5.5 | Yeni arayüz: tam ekran harita, yüzen paneller, uydu katmanı, 3B araba | symNistaken | bitti (ilk sürüm) |
| 5.6 | Arayüz yeniden tasarımı: Google Haritalar benzeri düzen, telefonda alt sayfa, simgeli düğmeler | Eren | bitti (`eren/tasarim`, PR bekliyor) |

### 6. Teslim
| # | Görev | Kim | Durum |
|---|---|---|---|
| 6.1 | GitHub Pages'te yayınla | symNistaken | bitti: https://symnistaken.github.io/FuzzyMile/ |
| 6.2 | Rapor (iki sistemin tasarımı, kurallar, örnek sonuçlar) | symNistaken | bitti: `docs/RAPOR.md` |
| 6.3 | Elle çözülmüş örnekler (her iki sistem için) | symNistaken | bitti: `docs/SINAV_ORNEKLERI.md` |
| 6.4 | Sunum (proje üzerinden canlı anlatım + destek slaytları) | symNistaken | bitti: `docs/SUNUM_AKISI.md`, `sunum/` |
| 6.5 | Prova | herkes | rehber hazır (`docs/SUNUM_AKISI.md`); prova sunumdan önce yapılacak |
