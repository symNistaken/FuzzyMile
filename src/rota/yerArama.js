// Serbest konum seçimi: OpenStreetMap verisiyle yer arama (Photon) ve dış servislerin canlı sağlık kontrolü.
// Photon, Nominatim'in aksine yazarken öneri (autocomplete) için yapılmış; yine de ücretsiz ve garantisiz bir servistir:
// sağlık kontrolü başarısız olursa arayüz yalnızca il önerilerini gösterir.
import { KARO_ADRESI } from "./yukseklik.js";

const PHOTON = "https://photon.komoot.io/api/";
const OSRM = "https://router.project-osrm.org";
const ZAMAN_ASIMI_MS = 5000;
const UZAK_GETIRILEN = 12; // sıralayınca ilçe ve iller kesilmesin diye fazla istenir
const UZAK_ONERI_SAYISI = 6;
const IL_ONERI_SAYISI = 5;
// Şarj istasyonu verisi (EPDK) yalnızca Türkiye'yi kapsar; sınırın dışındaki noktalar kabul edilmez.
const TURKIYE = { enlemMin: 35.5, enlemMax: 42.3, boylamMin: 25.6, boylamMax: 44.9 };

export const turkiyedeMi = (lon, lat) =>
  lat >= TURKIYE.enlemMin && lat <= TURKIYE.enlemMax && lon >= TURKIYE.boylamMin && lon <= TURKIYE.boylamMax;

async function zamanAsimliGetir(adres, dis, headers) {
  const kontrol = new AbortController();
  const zamanlayici = setTimeout(() => kontrol.abort(), ZAMAN_ASIMI_MS);
  dis?.addEventListener("abort", () => kontrol.abort(), { once: true });
  try {
    return await fetch(adres, { signal: kontrol.signal, headers });
  } finally {
    clearTimeout(zamanlayici);
  }
}

async function ayakta(adres) {
  try {
    return (await zamanAsimliGetir(adres)).ok;
  } catch {
    return false;
  }
}

const photonAdresi = (sorgu, adet) => {
  const { enlemMin, enlemMax, boylamMin, boylamMax } = TURKIYE;
  return `${PHOTON}?q=${encodeURIComponent(sorgu)}&limit=${adet}&bbox=${boylamMin},${enlemMin},${boylamMax},${enlemMax}`;
};

// Serbest konum için üç servis de gerekir: arama, rota ve yükseklik karosu.
export async function saglikKontrolu() {
  const [arama, rota, yukseklik] = await Promise.all([
    ayakta(photonAdresi("ankara", 1)),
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

// Türkçe harfleri ve büyük/küçük farkını yok sayan karşılaştırma metni: "İstanbul" ve "istanbul" aynıdır.
export const sadelestir = (s) =>
  s.toLocaleLowerCase("tr").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i");

// İl merkezlerinden anında (internetsiz) öneri: önce başı eşleşenler, sonra içinde geçenler.
export function ilOner(metin, iller) {
  const q = sadelestir(metin.trim());
  if (!q) return [];
  const basi = [], icinde = [];
  for (const i of iller) {
    const ad = sadelestir(i.il);
    if (ad.startsWith(q)) basi.push(i);
    else if (ad.includes(q)) icinde.push(i);
  }
  return [...basi, ...icinde].slice(0, IL_ONERI_SAYISI)
    .map((i) => ({ ad: i.il, ayrinti: "İl merkezi", konum: i.konum, il: true }));
}

const oneri = (ad, ayrinti, lon, lat) => ({ ad, ayrinti, konum: [+lon.toFixed(5), +lat.toFixed(5)], il: false });

// --- Anlık konum (tarayıcı konum özelliği; https ya da localhost gerekir) ---
const ANLIK_AD = "Konumum";
const KONUM_ZAMAN_ASIMI_MS = 10000;
const KONUM_HATALARI = {
  1: "Konum izni verilmedi; tarayıcı adres çubuğundan izin verin.",
  2: "Konum belirlenemedi.",
  3: "Konum zaman aşımına uğradı.",
};

export const anlikKonumDestekleniyor = () => typeof navigator !== "undefined" && "geolocation" in navigator;

// Liste başında "Konumum" önerisi: kutu boşken ya da yazılan "konumum"un başıysa ("kon", "konum" ...).
export const anlikOneriGoster = (metin) => {
  const q = sadelestir(metin.trim());
  return q === "" || ANLIK_AD.toLocaleLowerCase("tr").startsWith(q);
};

export const anlikOnerisi = () => ({ ad: ANLIK_AD, ayrinti: "Anlık konumunu kullan", anlik: true });

// Tarayıcıdan konumu ister; izin verilmezse ya da Türkiye dışındaysa Error fırlatır.
export function anlikKonum() {
  return new Promise((coz, reddet) => {
    if (!anlikKonumDestekleniyor()) return reddet(new Error("Tarayıcı konum özelliğini desteklemiyor."));
    navigator.geolocation.getCurrentPosition(
      ({ coords: { longitude: lon, latitude: lat } }) => {
        if (!turkiyedeMi(lon, lat)) reddet(new Error("Konumun Türkiye sınırları dışında."));
        else coz(oneri(ANLIK_AD, `${lat.toFixed(4)}, ${lon.toFixed(4)}`, lon, lat));
      },
      (h) => reddet(new Error(KONUM_HATALARI[h.code] ?? "Konum alınamadı.")),
      { timeout: KONUM_ZAMAN_ASIMI_MS, maximumAge: 60000 },
    );
  });
}

// Koordinat girildiyse tek öneri üretir (servise sormaz); Türkiye dışındaysa hata fırlatır. Koordinat değilse null.
export function koordinatOnerisi(metin) {
  const k = koordinatCoz(metin);
  if (!k) return null;
  if (!turkiyedeMi(k.boylam, k.enlem)) throw new Error("Koordinat Türkiye sınırları dışında (enlem, boylam sırasıyla yazın).");
  return [oneri(`${k.enlem.toFixed(4)}, ${k.boylam.toFixed(4)}`, "Girilen koordinat", k.boylam, k.enlem)];
}

// OSM etiketinden Türkçe tür adı ve sıralama önceliği (küçük = önce). İlçe: admin_level 6 olan yerleşim.
const YERLESIM_TURLERI = {
  city: ["Şehir", 1], town: ["Kasaba", 1], village: ["Köy", 2], hamlet: ["Köy", 2],
  suburb: ["Mahalle", 3], quarter: ["Mahalle", 3], neighbourhood: ["Mahalle", 3], locality: ["Yer", 4],
};

export function yerTuru(p) {
  if (p.osm_key === "place") {
    const seviye = p.extra?.admin_level;
    if (seviye === "4") return { ad: "İl", sira: 0 };
    if (seviye === "6") return { ad: "İlçe", sira: 0 };
    if (YERLESIM_TURLERI[p.osm_value]) return { ad: YERLESIM_TURLERI[p.osm_value][0], sira: YERLESIM_TURLERI[p.osm_value][1] };
  }
  return { ad: "Yer", sira: 5 };
}

// Photon sonucunu öneriye çevirir. Alt satır: "İlçe · Ankara", "Mahalle · Çankaya, Ankara".
export function photonOnerisi(f) {
  const p = f.properties;
  const tur = yerTuru(p);
  const bagli = [p.district ?? p.city, p.state].filter((x, i, d) => x && x !== p.name && d.indexOf(x) === i).join(", ");
  return { ...oneri(p.name, [tur.ad, bagli].filter(Boolean).join(" · "), ...f.geometry.coordinates), sira: tur.sira };
}

// Photon'dan yer önerileri: ilçe ve iller önce, sonra köy ve mahalleler. Hata durumunda Error fırlatır; `sinyal` ile iptal edilebilir.
export async function yerAra(metin, sinyal) {
  const y = await zamanAsimliGetir(photonAdresi(metin.trim(), UZAK_GETIRILEN), sinyal, { "Accept-Language": "tr" }); // yer adları Türkçe gelsin (lang parametresi tr'yi desteklemiyor)
  if (!y.ok) throw new Error(`Arama servisi yanıt vermedi (${y.status})`);
  const { features = [] } = await y.json();
  return features
    .filter((f) => f.properties?.name && turkiyedeMi(...f.geometry.coordinates))
    .map(photonOnerisi)
    .sort((a, b) => a.sira - b.sira) // sort kararlı: aynı türde Photon sırası korunur
    .slice(0, UZAK_ONERI_SAYISI);
}
