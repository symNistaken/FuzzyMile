# FuzzyMile

Bulanık mantıkla elektrikli araç rota, menzil ve şarj planlayıcı. Bulanık Mantık dersi projesi. Adı "The Green Mile" filminden esinlenir: bulanık mantıkla gidilen her mil.

Seçilen rotada araç harita üzerinde ilerler. Bir bulanık sistem her yol parçasında tüketimi tahmin eder, ikinci bir bulanık sistem kalan bataryaya ve önündeki yola bakarak ne zaman şarj edilmesi gerektiğine karar verir.

## Çalıştırma

```powershell
py -m http.server 8000
```

Sonra tarayıcıda `http://localhost:8000` adresini açın.

## Belgeler

- [Plan ve görev dağılımı](docs/PLAN.md)
- [Tasarım kararları](docs/KARARLAR.md)
- [İlk prototip](prototip/) – tek ekranlı menzil hesaplayıcı ve [elle çözülmüş örnek](prototip/SINAV_ORNEGI.md)
