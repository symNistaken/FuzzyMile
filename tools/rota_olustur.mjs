// Hazır rota dosyalarını üretir: data/rotalar/<id>.json
// Çalıştırma (proje kökünde, internet gerekir):  node tools/rota_olustur.mjs [rota-id]
//
// Kaynaklar (hepsi ücretsiz, anahtarsız):
//   - Güzergâh ve yol hızları: OSRM demo sunucusu (OpenStreetMap verisi)
//   - Yükseklik: Open-Meteo Elevation API (Copernicus DEM, 90 m)
//   - Şarj istasyonları: Overpass API (OpenStreetMap, amenity=charging_station)
import { writeFile, mkdir } from "node:fs/promises";

const ROTALAR = [
  { id: "istanbul-ankara", ad: "İstanbul – Ankara", aciklama: "Otoyol ağırlıklı uzun yol; Bolu Dağı geçişi.", baslangic: [29.0300, 40.9900], bitis: [32.8540, 39.9200] },
  { id: "bursa-uludag", ad: "Bursa – Uludağ", aciklama: "Kısa ama dik: yaklaşık 1.700 m tırmanış.", baslangic: [29.0610, 40.1880], bitis: [29.1220, 40.1000] },
  { id: "antalya-konya", ad: "Antalya – Konya", aciklama: "Toros Dağları geçişi; deniz kıyısından 1.000 m üzerindeki ovaya.", baslangic: [30.7130, 36.8970], bitis: [32.4930, 37.8710] },
];

const PARCA_KM = 1;        // simülasyon parçası uzunluğu
const ORNEK_KM = 0.25;     // harita çizgisi örnekleme aralığı
const YUKSEKLIK_KM = 0.5;  // yükseklik bu aralıkla sorulur, arası doğrusal doldurulur (servis sınırı)
const ISTASYON_YARICAP = 1500; // m, yola bu kadar yakın istasyonlar alınır
const ISTASYON_ARALIK = 15;    // km, birbirine bundan yakın istasyonlardan ilki tutulur
const OVERPASS = ["https://overpass.private.coffee/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass-api.de/api/interpreter"];
const UA = { "User-Agent": "FuzzyMile-ders-projesi (github.com/symNistaken/FuzzyMile)" };

const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

function mesafeKm([lon1, lat1], [lon2, lat2]) {
  const R = 6371, r = Math.PI / 180;
  const dLat = (lat2 - lat1) * r, dLon = (lon2 - lon1) * r;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

async function json(url, secenek = {}, deneme = 4) {
  for (let i = 0; i < deneme; i++) {
    try {
      const yanit = await fetch(url, { ...secenek, headers: { ...UA, ...(secenek.headers || {}) } });
      if (yanit.ok) return await yanit.json();
      console.warn(`  ${yanit.status} ${url.slice(0, 70)}…`);
      if (yanit.status === 429) { await bekle(65000); continue; } // dakikalık sınır
    } catch (h) { console.warn(`  ${h.message}`); }
    await bekle(2000 * 2 ** i);
  }
  throw new Error(`İstek başarısız: ${url.slice(0, 80)}`);
}

async function guzergah(rota) {
  const k = `${rota.baslangic.join(",")};${rota.bitis.join(",")}`;
  const v = await json(`https://router.project-osrm.org/route/v1/driving/${k}?overview=full&geometries=geojson&annotations=distance,speed`);
  const koordinat = v.routes[0].geometry.coordinates;
  const ann = v.routes[0].legs[0].annotation;
  // Her koordinatın başlangıçtan km'si ve her aralığın hızı
  const km = [0];
  for (let i = 1; i < koordinat.length; i++) km.push(km[i - 1] + ann.distance[i - 1] / 1000);
  const hizlar = ann.speed.map((s) => s * 3.6);
  return { koordinat, km, hizlar };
}

// Polyline üzerinde verilen km'deki noktayı bulur.
function noktaAl(g, hedef) {
  let i = 1;
  while (i < g.km.length - 1 && g.km[i] < hedef) i++;
  const t = Math.min(1, Math.max(0, (hedef - g.km[i - 1]) / (g.km[i] - g.km[i - 1] || 1)));
  const [a, b] = [g.koordinat[i - 1], g.koordinat[i]];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

async function yukseklikler(noktalar) {
  const sonuc = [];
  for (let i = 0; i < noktalar.length; i += 100) {
    const grup = noktalar.slice(i, i + 100);
    const lat = grup.map((n) => n[1].toFixed(5)).join(",");
    const lon = grup.map((n) => n[0].toFixed(5)).join(",");
    const v = await json(`https://api.open-meteo.com/v1/elevation?latitude=${lat}&longitude=${lon}`);
    sonuc.push(...v.elevation);
    await bekle(4000);
  }
  return sonuc;
}

// Kayan ortalama: DEM gürültüsünü ve köprü/tünel sıçramalarını yumuşatır.
function yumusat(dizi, yari) {
  return dizi.map((_, i) => {
    const a = Math.max(0, i - yari), b = Math.min(dizi.length - 1, i + yari);
    let t = 0;
    for (let j = a; j <= b; j++) t += dizi[j];
    return t / (b - a + 1);
  });
}

async function istasyonlar(g, toplamKm, ornekler) {
  // Rotayı ~3 km aralıklı noktalarla temsil edip çevresindeki istasyonları sor.
  const iz = [];
  for (let k = 0; k <= toplamKm; k += 3) iz.push(noktaAl(g, k));
  const parcalar = [];
  for (let i = 0; i < iz.length; i += 60) parcalar.push(iz.slice(i, i + 61)); // ardışık parçalar bir nokta paylaşır
  const bulunan = new Map();
  for (const p of parcalar) {
    const cizgi = p.map(([lon, lat]) => `${lat.toFixed(5)},${lon.toFixed(5)}`).join(",");
    const sorgu = `[out:json][timeout:90];nwr(around:${ISTASYON_YARICAP},${cizgi})[amenity=charging_station];out center tags;`;
    let v = null;
    for (const uc of OVERPASS) {
      try { v = await json(uc, { method: "POST", body: new URLSearchParams({ data: sorgu }) }, 2); break; }
      catch { console.warn("  Overpass yedek sunucuya geçiliyor"); }
    }
    if (!v) throw new Error("Overpass sunucularına ulaşılamadı.");
    for (const e of v.elements) {
      const lon = e.lon ?? e.center?.lon, lat = e.lat ?? e.center?.lat;
      if (lon != null) bulunan.set(`${e.type}${e.id}`, { lon, lat, tags: e.tags || {} });
    }
    await bekle(1000);
  }
  // Her istasyonu rotadaki en yakın örnek noktaya (km) eşle.
  const liste = [];
  for (const s of bulunan.values()) {
    let enIyi = null;
    for (const [lon, lat, km] of ornekler) {
      const d = mesafeKm([lon, lat], [s.lon, s.lat]);
      if (!enIyi || d < enIyi.d) enIyi = { d, km };
    }
    const kapali = /not active|kapal[ıi]|planned/i.test(s.tags.name || "") || s.tags.disused || s.tags["disused:amenity"];
    if (!kapali && enIyi.d * 1000 <= ISTASYON_YARICAP && enIyi.km > 3 && enIyi.km < toplamKm - 1) {
      const ad = s.tags.name || s.tags.operator || s.tags.brand || "Şarj istasyonu";
      liste.push({ ad, km: +enIyi.km.toFixed(2), konum: [+s.lon.toFixed(5), +s.lat.toFixed(5)] });
    }
  }
  liste.sort((a, b) => a.km - b.km);
  const secilen = [];
  for (const s of liste) if (!secilen.length || s.km - secilen.at(-1).km >= ISTASYON_ARALIK) secilen.push(s);
  return secilen;
}

async function olustur(rota) {
  console.log(`${rota.ad}: güzergâh`);
  const g = await guzergah(rota);
  const toplamKm = g.km.at(-1);

  console.log(`  ${toplamKm.toFixed(1)} km, yükseklikler alınıyor`);
  const ornekKm = [];
  for (let k = 0; k < toplamKm; k += ORNEK_KM) ornekKm.push(k);
  ornekKm.push(toplamKm);
  const ornekNokta = ornekKm.map((k) => noktaAl(g, k));
  const seyrekKm = [];
  for (let k = 0; k < toplamKm; k += YUKSEKLIK_KM) seyrekKm.push(k);
  seyrekKm.push(toplamKm);
  const seyrek = await yukseklikler(seyrekKm.map((k) => noktaAl(g, k)));
  const hamYukseklik = ornekKm.map((k) => {
    const i = Math.min(seyrek.length - 2, Math.floor(k / YUKSEKLIK_KM));
    const t = Math.min(1, (k - seyrekKm[i]) / (seyrekKm[i + 1] - seyrekKm[i] || 1));
    return seyrek[i] + (seyrek[i + 1] - seyrek[i]) * t;
  });
  const yukseklik = yumusat(hamYukseklik, Math.round(0.75 / ORNEK_KM));
  const ornekler = ornekNokta.map(([lon, lat], i) => [+lon.toFixed(5), +lat.toFixed(5), +ornekKm[i].toFixed(3), Math.round(yukseklik[i])]);

  const yukseklikKm = (k) => {
    const i = Math.min(ornekler.length - 1, Math.round(k / ORNEK_KM));
    return yukseklik[i];
  };

  // 1 km'lik parçalar: ortalama hız (mesafe ağırlıklı) ve eğim
  const parcalar = [];
  for (let k0 = 0; k0 < toplamKm - 0.05; k0 += PARCA_KM) {
    const k1 = Math.min(toplamKm, k0 + PARCA_KM);
    let yol = 0, zaman = 0;
    for (let i = 1; i < g.km.length; i++) {
      const a = Math.max(k0, g.km[i - 1]), b = Math.min(k1, g.km[i]);
      if (b <= a) continue;
      const hiz = Math.max(5, g.hizlar[i - 1]);
      yol += b - a; zaman += (b - a) / hiz;
    }
    const hiz = Math.min(140, Math.max(5, yol / zaman));
    const egim = Math.max(-8, Math.min(8, (yukseklikKm(k1) - yukseklikKm(k0)) / ((k1 - k0) * 1000) * 100));
    parcalar.push({ km0: +k0.toFixed(2), km1: +k1.toFixed(2), hiz: Math.round(hiz), egim: +egim.toFixed(2) });
  }

  console.log("  şarj istasyonları aranıyor");
  const ist = await istasyonlar(g, toplamKm, ornekler);
  console.log(`  ${parcalar.length} parça, ${ist.length} istasyon`);

  const veri = {
    id: rota.id, ad: rota.ad, aciklama: rota.aciklama,
    uzunlukKm: +toplamKm.toFixed(1),
    olusturulma: new Date().toISOString().slice(0, 10),
    kaynak: "Güzergâh ve hız: OSRM / OpenStreetMap. Yükseklik: Open-Meteo (Copernicus DEM). İstasyonlar: OpenStreetMap (Overpass). © OpenStreetMap katkıcıları, ODbL.",
    not: "Hızlar OSRM'nin yol türüne göre tahmini serbest akış hızlarıdır. Eğim, yumuşatılmış DEM yüksekliğinden hesaplanır; tünel ve viyadüklerde gerçek yol eğiminden sapabilir.",
    ornekler,   // [boylam, enlem, km, yükseklik m] – her 250 m
    parcalar,   // simülasyon parçaları – her 1 km
    istasyonlar: ist,
  };
  await mkdir("data/rotalar", { recursive: true });
  await writeFile(`data/rotalar/${rota.id}.json`, JSON.stringify(veri));
  return { id: rota.id, ad: rota.ad, aciklama: rota.aciklama, uzunlukKm: veri.uzunlukKm };
}

const secilen = process.argv[2];
const ozet = [];
for (const r of ROTALAR) {
  if (secilen && r.id !== secilen) continue;
  ozet.push(await olustur(r));
}
if (!secilen) await writeFile("data/rotalar/index.json", JSON.stringify(ozet, null, 2));
console.log("Bitti.");
