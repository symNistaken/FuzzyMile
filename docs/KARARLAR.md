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

## Açık sorular

- Harita kütüphanesi (MapLibre GL JS düşünülüyor; arazi/yükseklik verisinin anahtarsız kaynağı araştırılacak).
- Rota veri biçimi (parça listesi mi, koordinat dizisi + yükseklik mi).
- Şarj kararı sisteminin kesin girdileri ve çıktısı.
