# FuzzyMile

Bulanık mantıkla elektrikli araç rota, menzil ve şarj planlayıcı. Bulanık Mantık dersi projesi. Adı "The Green Mile" filminden esinlenir: bulanık mantıkla gidilen her mil.

Seçilen rotada araç harita üzerinde ilerler. Bir bulanık sistem her yol parçasında tüketimi tahmin eder, ikinci bir bulanık sistem kalan bataryaya ve önündeki yola bakarak ne zaman şarj edilmesi gerektiğine karar verir.

## Çalıştırma

```powershell
py -m http.server 8000
```

Sonra tarayıcıda `http://localhost:8000` adresini açın. (ES modülleri kullanıldığı için `index.html`'yi çift tıklamak çalışmaz.)

Harita internet ister. İnternet yoksa uygulama sade bir kuşbakışı görünüme geçer; bunu önceden denemek için `http://localhost:8000/?yedek` açın.

Rota dosyalarını yeniden üretmek için (internet gerekir): `node tools/rota_olustur.mjs`

## Klasörler

- `src/bulanik/` – bulanık motor (`motor.js`), tüketim sistemi, şarj kararı sistemi
- `src/simulasyon.js` – rota boyunca batarya ve şarj kararları
- `src/harita/` – 3B harita ve yedek görünüm
- `src/arayuz/` – yükseklik/batarya grafiği, çıkarım adımları paneli
- `data/rotalar/` – hazır rotalar
- `tools/` – rota üretme betiği

## Belgeler

- [Plan ve görev dağılımı](docs/PLAN.md)
- [Tasarım kararları](docs/KARARLAR.md)
- [İlk prototip](prototip/) – tek ekranlı menzil hesaplayıcı ve [elle çözülmüş örnek](prototip/SINAV_ORNEGI.md)
