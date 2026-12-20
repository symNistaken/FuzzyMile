// İki şehir arasında rota verisi hesaplar. Hem tarayıcıda (canlı) hem tools/rota_olustur.mjs'te (hazır rotalar) aynı kod çalışır.
//   - Güzergâh ve yol hızları: OSRM demo sunucusu (OpenStreetMap)
//   - Yükseklik: yukseklikOku fonksiyonu (bkz. yukseklik.js)
//   - Şarj istasyonları: data/istasyonlar.json (EPDK resmi listesi, halka açık DC; tools/istasyon_guncelle.mjs)
export const ORNEK_KM = 0.5;   // harita çizgisi, araba konumu ve yükseklik örnekleme aralığı
export const PARCA_KM = 1;     // simülasyon parçası
const ISTASYON_YARICAP_KM = 1.5;
const ISTASYON_ARALIK_KM = 15;
const EN_KISA_ROTA_KM = 2;

export function mesafeKm([lon1, lat1], [lon2, lat2]) {
  const r = Math.PI / 180;
  const a = Math.sin(((lat2 - lat1) * r) / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lon2 - lon1) * r) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

async function guzergah(bas, bit) {
  const adres = `https://router.project-osrm.org/route/v1/driving/${bas.join(",")};${bit.join(",")}?overview=full&geometries=geojson&annotations=distance,speed`;
  let son;
  for (let i = 0; i < 3; i++) {
    try {
      const y = await fetch(adres);
      if (y.ok) {
        const v = await y.json();
        if (v.code === "Ok") {
          const koordinat = v.routes[0].geometry.coordinates;
          const ann = v.routes[0].legs[0].annotation;
          const km = [0];
          for (let j = 1; j < koordinat.length; j++) km.push(km[j - 1] + ann.distance[j - 1] / 1000);
          const yolaUzaklikKm = Math.max(...v.waypoints.map((w) => w.distance)) / 1000; // noktanın en yakın yola uzaklığı
          return { koordinat, km, hizlar: ann.speed.map((s) => s * 3.6), yolaUzaklikKm };
        }
        son = new Error(`Rota bulunamadı (${v.code})`);
      } else son = new Error(`Rota sunucusu yanıt vermedi (${y.status})`);
    } catch (h) { son = h; }
    await new Promise((r) => setTimeout(r, 1500 * 2 ** i));
  }
  throw son;
}

function noktaAl(g, hedef, ipucu) {
  let i = Math.max(1, ipucu.i);
  while (i < g.km.length - 1 && g.km[i] < hedef) i++;
  ipucu.i = i;
  const t = Math.min(1, Math.max(0, (hedef - g.km[i - 1]) / (g.km[i] - g.km[i - 1] || 1)));
  const [a, b] = [g.koordinat[i - 1], g.koordinat[i]];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function yumusat(dizi, yari) {
  return dizi.map((_, i) => {
    const a = Math.max(0, i - yari), b = Math.min(dizi.length - 1, i + yari);
    let t = 0;
    for (let j = a; j <= b; j++) t += dizi[j];
    return t / (b - a + 1);
  });
}

// Rotaya 1,5 km'den yakın istasyonlar; birbirine 15 km'den yakın olanlardan ilki tutulur.
export function istasyonBul(ornekler, toplamKm, tumIstasyonlar) {
  const lon = ornekler.map((o) => o[0]), lat = ornekler.map((o) => o[1]);
  const pay = 0.03;
  const [x0, x1, y0, y1] = [Math.min(...lon) - pay, Math.max(...lon) + pay, Math.min(...lat) - pay, Math.max(...lat) + pay];
  const liste = [];
  for (const [slon, slat, ad, guc] of tumIstasyonlar) {
    if (slon < x0 || slon > x1 || slat < y0 || slat > y1) continue;
    let enIyi = null;
    for (const o of ornekler) {
      if (Math.abs(o[1] - slat) > 0.03 || Math.abs(o[0] - slon) > 0.04) continue;
      const d = mesafeKm([o[0], o[1]], [slon, slat]);
      if (!enIyi || d < enIyi.d) enIyi = { d, km: o[2] };
    }
    if (enIyi && enIyi.d <= ISTASYON_YARICAP_KM && enIyi.km > 3 && enIyi.km < toplamKm - 1) {
      liste.push({ ad, km: +enIyi.km.toFixed(2), konum: [slon, slat], ...(guc ? { gucKw: guc } : {}) });
    }
  }
  liste.sort((a, b) => a.km - b.km);
  const secilen = [];
  for (const s of liste) if (!secilen.length || s.km - secilen.at(-1).km >= ISTASYON_ARALIK_KM) secilen.push(s);
  return secilen;
}

// bas, bit = { il, konum: [boylam, enlem] }
export async function rotaHesapla(bas, bit, { yukseklikOku, istasyonlar, ilerleme = () => {} }) {
  ilerleme("Güzergâh alınıyor");
  const g = await guzergah(bas.konum, bit.konum);
  const toplamKm = g.km.at(-1);
  if (toplamKm < EN_KISA_ROTA_KM) throw new Error(`Rota çok kısa (${toplamKm.toFixed(1)} km); en az ${EN_KISA_ROTA_KM} km olmalı`);

  ilerleme("Arazi yüksekliği okunuyor");
  const ornekKm = [];
  for (let k = 0; k < toplamKm; k += ORNEK_KM) ornekKm.push(k);
  ornekKm.push(toplamKm);
  const ipucu = { i: 1 };
  const noktalar = ornekKm.map((k) => noktaAl(g, k, ipucu));
  const yukseklik = yumusat(await yukseklikOku(noktalar), 2); // ±1 km kayan ortalama
  const ornekler = noktalar.map(([lon, lat], i) => [+lon.toFixed(4), +lat.toFixed(4), +ornekKm[i].toFixed(2), Math.round(yukseklik[i])]);

  ilerleme("Parçalar hesaplanıyor");
  const parcalar = [];
  let ilk = 1; // parçanın başladığı aralık
  for (let k0 = 0; k0 < toplamKm - 0.05; k0 += PARCA_KM) {
    const k1 = Math.min(toplamKm, k0 + PARCA_KM);
    while (ilk < g.km.length - 1 && g.km[ilk] <= k0) ilk++;
    let yol = 0, zaman = 0; // mesafe ağırlıklı ortalama hız için
    for (let i = ilk; i < g.km.length && g.km[i - 1] < k1; i++) {
      const a = Math.max(k0, g.km[i - 1]), b = Math.min(k1, g.km[i]);
      if (b <= a) continue;
      yol += b - a;
      zaman += (b - a) / Math.max(5, g.hizlar[i - 1]);
    }
    const hiz = zaman ? Math.min(140, Math.max(5, yol / zaman)) : 50;
    const ia = Math.round(k0 / ORNEK_KM), ib = Math.min(yukseklik.length - 1, Math.round(k1 / ORNEK_KM));
    const egim = Math.max(-8, Math.min(8, ((yukseklik[ib] - yukseklik[ia]) / ((k1 - k0) * 1000)) * 100));
    parcalar.push({ km0: +k0.toFixed(2), km1: +k1.toFixed(2), hiz: Math.round(hiz), egim: +egim.toFixed(2) });
  }

  return {
    bas: bas.il, bit: bit.il,
    ad: `${bas.il} – ${bit.il}`,
    uzunlukKm: +toplamKm.toFixed(1),
    yolaUzaklikKm: +g.yolaUzaklikKm.toFixed(1),
    ornekler, parcalar,
    istasyonlar: istasyonBul(ornekler, toplamKm, istasyonlar),
  };
}

// Hazır rota ters yönde kullanılacaksa: km'ler baştan sayılır, eğimin işareti döner.
export function rotaTersCevir(r) {
  const L = r.uzunlukKm;
  return {
    ...r, bas: r.bit, bit: r.bas, ad: `${r.bit} – ${r.bas}`,
    ornekler: [...r.ornekler].reverse().map(([lon, lat, km, y]) => [lon, lat, +(L - km).toFixed(2), y]),
    parcalar: [...r.parcalar].reverse().map((p) => ({ ...p, km0: +(L - p.km1).toFixed(2), km1: +(L - p.km0).toFixed(2), egim: -p.egim })),
    istasyonlar: [...r.istasyonlar].reverse().map((s) => ({ ...s, km: +(L - s.km).toFixed(2) })),
  };
}
