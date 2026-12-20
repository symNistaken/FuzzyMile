// Serbest konum seçimi: OpenStreetMap arama (Nominatim) ve dış servislerin canlı sağlık kontrolü.
// Servisler ücretsiz ve anahtarsızdır, garantisi yoktur: sağlık kontrolü başarısız olursa arayüz yalnızca il seçimini gösterir.
import { KARO_ADRESI } from "./yukseklik.js";

const NOMINATIM = "https://nominatim.openstreetmap.org";
const OSRM = "https://router.project-osrm.org";
const ZAMAN_ASIMI_MS = 5000;
const ARAMA_ARALIK_MS = 1100;  // Nominatim kullanım politikası: saniyede en fazla 1 istek
const SONUC_SAYISI = 6;
// Şarj istasyonu verisi (EPDK) yalnızca Türkiye'yi kapsar; sınırın dışındaki noktalar kabul edilmez.
const TURKIYE = { enlemMin: 35.5, enlemMax: 42.3, boylamMin: 25.6, boylamMax: 44.9 };

export const turkiyedeMi = (lon, lat) =>
  lat >= TURKIYE.enlemMin && lat <= TURKIYE.enlemMax && lon >= TURKIYE.boylamMin && lon <= TURKIYE.boylamMax;

async function zamanAsimliGetir(adres, secenek = {}) {
  const kontrol = new AbortController();
  const zamanlayici = setTimeout(() => kontrol.abort(), ZAMAN_ASIMI_MS);
  try {
    return await fetch(adres, { ...secenek, signal: kontrol.signal });
  } finally {
    clearTimeout(zamanlayici);
  }
}

async function ayakta(adres, dogrula = (y) => y.ok) {
  try {
    return dogrula(await zamanAsimliGetir(adres));
  } catch {
    return false;
  }
}

// Serbest konum için üç servis de gerekir: arama, rota ve yükseklik karosu.
export async function saglikKontrolu() {
  const [arama, rota, yukseklik] = await Promise.all([
    ayakta(`${NOMINATIM}/status.php`),
    ayakta(`${OSRM}/nearest/v1/driving/32.85,39.92`),
    ayakta(KARO_ADRESI(0, 0, 0)),
  ]);
  return { arama, rota, yukseklik, serbestKonum: arama && rota && yukseklik };
}

// "39.92, 32.85" ya da "39.92 32.85" (enlem, boylam) biçimindeki metni konuma çevirir; değilse null.
export function koordinatCoz(metin) {
  const m = metin.trim().match(/^(-?\d+(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d+(?:[.,]\d+)?)$/);
  if (!m) return null;
  const [enlem, boylam] = [m[1], m[2]].map((s) => Number(s.replace(",", ".")));
  return { enlem, boylam };
}

let sonIstek = 0;
async function siraBekle() {
  const bekle = sonIstek + ARAMA_ARALIK_MS - Date.now();
  sonIstek = Math.max(Date.now(), sonIstek + ARAMA_ARALIK_MS);
  if (bekle > 0) await new Promise((r) => setTimeout(r, bekle));
}

const sonuc = (ad, ayrinti, lon, lat) => ({ ad, ayrinti, konum: [+lon.toFixed(5), +lat.toFixed(5)] });

// Metni yer listesine çevirir. Koordinatsa servise sormaz. Hata durumunda Error fırlatır.
export async function yerAra(metin) {
  const sorgu = metin.trim();
  if (sorgu.length < 2) throw new Error("Aramak için en az 2 karakter yazın.");

  const k = koordinatCoz(sorgu);
  if (k) {
    if (!turkiyedeMi(k.boylam, k.enlem)) throw new Error("Koordinat Türkiye sınırları dışında (enlem, boylam sırasıyla yazın).");
    return [sonuc(`${k.enlem.toFixed(4)}, ${k.boylam.toFixed(4)}`, "Girilen koordinat", k.boylam, k.enlem)];
  }

  await siraBekle();
  const adres = `${NOMINATIM}/search?format=jsonv2&limit=${SONUC_SAYISI}&countrycodes=tr&accept-language=tr&q=${encodeURIComponent(sorgu)}`;
  const y = await zamanAsimliGetir(adres);
  if (!y.ok) throw new Error(`Arama servisi yanıt vermedi (${y.status})`);
  const liste = await y.json();
  return liste
    .map((r) => sonuc(r.name || r.display_name.split(",")[0], r.display_name, Number(r.lon), Number(r.lat)))
    .filter((r) => turkiyedeMi(...r.konum));
}
