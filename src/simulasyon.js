// Rota simülasyonu: araç parça parça ilerler, 1. sistem tüketimi, 2. sistem şarj kararını verir.
import { tuketim } from "./bulanik/tuketim.js";
import { sarj, SARJ_ESIGI } from "./bulanik/sarj.js";

const zorlukAraligi = sarj.girdiler[2].aralik;

// ayar = { sicaklik (°C), baslangicSoc (%), kapasite (kWh), sarjGucu (kW), hedefSoc (%) }
// Şarj normalde hedefSoc'a (%80) kadar yapılır; sıradaki istasyona varmak için daha fazlası gerekiyorsa
// (1. sistemin tahminine göre gereken enerji + %10 yedek) en fazla %100'e kadar doldurulur.
export function simuleEt(rota, ayar) {
  const { sicaklik, baslangicSoc, kapasite, sarjGucu = 50, hedefSoc = 80 } = ayar;

  // 1. sistem her parça için bir kez çalışır (bataryadan bağımsız).
  const tahmin = rota.parcalar.map((p) => tuketim.cikarim({ hiz: p.hiz, sicaklik, egim: p.egim }).sonuc);

  // İki km arasındaki ortalama tahmini tüketim: şarj sisteminin "yol zorluğu" girdisi.
  function ortalamaTuketim(km0, km1) {
    let yol = 0, enerji = 0;
    rota.parcalar.forEach((p, i) => {
      const a = Math.max(km0, p.km0), b = Math.min(km1, p.km1);
      if (b > a) { yol += b - a; enerji += (b - a) * tahmin[i]; }
    });
    return yol ? enerji / yol : tahmin.at(-1);
  }

  const istasyonlar = rota.istasyonlar;
  const parcalar = [];
  const olaylar = [];
  let soc = baslangicSoc, saat = 0, toplamKwh = 0, sarjKwh = 0, siradaki = 0, kaldigiKm = null;

  for (let i = 0; i < rota.parcalar.length; i++) {
    const p = rota.parcalar[i];

    // Bu parçanın başında bir istasyon varsa şarj kararı ver.
    while (siradaki < istasyonlar.length && istasyonlar[siradaki].km < p.km1) {
      const ist = istasyonlar[siradaki];
      const sonrakiKm = siradaki + 1 < istasyonlar.length ? istasyonlar[siradaki + 1].km : rota.uzunlukKm;
      const yolTuketimi = ortalamaTuketim(ist.km, sonrakiKm);
      const girdi = {
        batarya: soc,
        mesafe: sonrakiKm - ist.km,
        zorluk: Math.min(zorlukAraligi[1], Math.max(zorlukAraligi[0], yolTuketimi)),
      };
      const karar = sarj.cikarim(girdi);
      const gereken = yolTuketimi * girdi.mesafe / 100 / kapasite * 100 + 10;
      const hedef = Math.min(100, Math.max(hedefSoc, gereken));
      const durdu = karar.sonuc >= SARJ_ESIGI && soc < hedef;
      const olay = { tip: "istasyon", km: ist.km, istasyon: ist, girdi, karar, durdu, sonrakiKm, socOnce: soc, socSonra: soc, sureSaat: 0 };
      if (durdu) {
        const enerji = (hedef - soc) / 100 * kapasite;
        olay.sureSaat = enerji / sarjGucu;
        olay.socSonra = hedef;
        saat += olay.sureSaat;
        sarjKwh += enerji;
        soc = hedef;
      }
      olaylar.push(olay);
      siradaki++;
    }

    const uzunluk = p.km1 - p.km0;
    const enerji = tahmin[i] * uzunluk / 100;
    const socBas = soc;
    soc = Math.min(100, soc - enerji / kapasite * 100); // dolu bataryada geri kazanım boşa gider
    toplamKwh += enerji;
    saat += uzunluk / p.hiz;

    if (soc <= 0) {
      // Batarya bu parçanın içinde bitti: bittiği noktayı orantıyla bul.
      const oran = socBas / (socBas - soc);
      kaldigiKm = p.km0 + uzunluk * oran;
      parcalar.push({ ...p, tuketim: tahmin[i], socBas, socSon: 0, saat });
      olaylar.push({ tip: "bitti", km: kaldigiKm });
      soc = 0;
      break;
    }
    parcalar.push({ ...p, tuketim: tahmin[i], socBas, socSon: soc, saat });
  }

  return {
    parcalar, olaylar,
    ozet: {
      vardi: kaldigiKm === null,
      kaldigiKm,
      kalanSoc: soc,
      toplamKwh,
      sarjKwh,
      sarjSayisi: olaylar.filter((o) => o.durdu).length,
      sureSaat: saat,
      ortalamaTuketim: toplamKwh / ((kaldigiKm ?? rota.uzunlukKm)) * 100,
    },
  };
}
