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
| 1.1 | Repo iskeleti, CLAUDE.md, plan | symNistaken | devam |
| 1.2 | Rota veri biçimini belirle (KARARLAR.md'ye yaz) | | - |
| 1.3 | Bulanık motoru `prototip/model.js`'ten `src/bulanik/`'e taşı, genel hale getir (birden fazla sistem tanımlanabilsin) | | - |

### 2. Bulanık sistemler
| # | Görev | Kim | Durum |
|---|---|---|---|
| 2.1 | Tüketim sistemi (hız, sıcaklık, eğim → kWh/100 km) | | - |
| 2.2 | Şarj kararı sistemi: girdiler, kümeler, kural tablosu | | - |
| 2.3 | Rota simülasyonu: parça parça batarya düşüşü, inişte rejeneratif frenleme, istasyonda şarj | | - |

### 3. Harita ve animasyon
| # | Görev | Kim | Durum |
|---|---|---|---|
| 3.1 | Harita kütüphanesi seç ve eğik 3B görünümü kur | | - |
| 3.2 | Rotayı haritada çiz, parçaları tüketime göre renklendir | | - |
| 3.3 | Araba animasyonu (rotada ilerleme, hız ayarı, durdur/başlat) | | - |
| 3.4 | İnternet yoksa yedek görünüm | | - |

### 4. Rota verisi
| # | Görev | Kim | Durum |
|---|---|---|---|
| 4.1 | 3-4 hazır rota (ör. İstanbul–Ankara, Bolu Dağı geçişi, şehir içi) | | - |
| 4.2 | Rotalara şarj istasyonu noktaları | | - |

### 5. Arayüz
| # | Görev | Kim | Durum |
|---|---|---|---|
| 5.1 | Kontrol paneli: rota, mevsim, başlangıç şarjı, araç kapasitesi | | - |
| 5.2 | Yükseklik profili + batarya (SOC) grafiği, araba konumuyla senkron | | - |
| 5.3 | Anlık bulanık adımlar paneli (üyelikler, çalışan kurallar, durulaştırma) | | - |
| 5.4 | Kış/yaz karşılaştırması | | - |

### 6. Teslim
| # | Görev | Kim | Durum |
|---|---|---|---|
| 6.1 | GitHub Pages'te yayınla | | - |
| 6.2 | Rapor (iki sistemin tasarımı, kurallar, örnek sonuçlar) | | - |
| 6.3 | Elle çözülmüş örnekler (her iki sistem için) | | - |
| 6.4 | Sunum slaytları | | - |
| 6.5 | Prova | herkes | - |
