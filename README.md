# FuzzyMile

Canlı sürüm: https://symnistaken.github.io/FuzzyMile/

Belgeler:
- [Rapor](docs/RAPOR.md): iki sistemin tasarımı, kurallar, veri, sonuçlar
- [Elle çözülmüş örnekler](docs/SINAV_ORNEKLERI.md): her iki sistem için adım adım hesap
- [Sunum akışı](docs/SUNUM_AKISI.md): uygulama üzerinden anlatım sırası, prova listesi, olası sorular
- [Destek slaytları](https://symnistaken.github.io/FuzzyMile/sunum/) (`sunum/`): ok tuşlarıyla gezilir, yazdırınca PDF olur

Bulanık mantıkla elektrikli araç rota, menzil ve şarj planlayıcı. Bulanık Mantık dersi projesi. Adı "The Green Mile" filminden esinlenir: bulanık mantıkla gidilen her mil.

Türkiye'nin 81 ilinden başlangıç ve varış seçilir; 3B bir araba Türkiye haritası üzerinde rotayı izler. Bir bulanık sistem her yol parçasında tüketimi tahmin eder, ikinci bir bulanık sistem kalan bataryaya ve önündeki yola bakarak ne zaman şarj edilmesi gerektiğine karar verir.

## Çalıştırma

```powershell
py -m http.server 8000
```

Sonra tarayıcıda `http://localhost:8000` adresini açın. (ES modülleri kullanıldığı için `index.html`'yi çift tıklamak çalışmaz.)

Harita internet ister. İnternet yoksa uygulama sade bir kuşbakışı görünüme geçer; bunu önceden denemek için `http://localhost:8000/?yedek` açın.

16 büyük şehir arasındaki rotalar hazırdır ve internetsiz çalışır; diğer il çiftleri internet varsa canlı hesaplanır. Nereden/Nereye kutularına yazdıkça il merkezleri ve OpenStreetMap'te (Photon) aranan herhangi bir yer "enlem, boylam" ya da tarayıcının anlık konumu ("Konumum") önerilir; haritada boş bir noktaya tıklayıp "Buradan" ya da "Buraya" ile de seçilebilir; bu rotalar her zaman canlı hesaplanır. Arama, rota ve yükseklik servislerinden biri yanıt vermezse yalnızca il önerileri çıkar. Hazır rotaları yeniden üretmek için (internet gerekir): `node tools/rota_olustur.mjs`. Şarj istasyonu listesini EPDK'dan yenilemek için: `node tools/istasyon_guncelle.mjs` (sonra rotaların istasyonlarını yenilemek için `rota_olustur.mjs`'yi tekrar çalıştırın).

## Klasörler

- `src/bulanik/` – bulanık motor (`motor.js`), tüketim sistemi, şarj kararı sistemi
- `src/simulasyon.js` – rota boyunca batarya ve şarj kararları
- `src/harita/` – harita, 3B araba ve yedek görünüm
- `src/arayuz/` – yükseklik/batarya grafiği, çıkarım adımları paneli
- `src/rota/` – rota hesaplama (hazır ve canlı ortak), yükseklik okuma
- `data/` – il merkezleri, şarj istasyonları, hazır rotalar
- `assets/model/` – 3B araba modeli (Kenney Car Kit, CC0)
- `tools/` – rota üretme betiği

## Belgeler

- [Plan ve görev dağılımı](docs/PLAN.md)
- [Tasarım kararları](docs/KARARLAR.md)
- [İlk prototip](prototip/) – tek ekranlı menzil hesaplayıcı ve [elle çözülmüş örnek](prototip/SINAV_ORNEGI.md)
