// Büyük şehirler arasındaki hazır rotaları üretir: data/rotalar/<a>__<b>.json ve data/rotalar/index.json
// Çalıştırma (proje kökünde, internet gerekir):  node tools/rota_olustur.mjs
// Daha önce üretilen rotaların güzergâhı yeniden indirilmez, yalnızca istasyonları data/istasyonlar.json'a göre yenilenir.
// Baştan üretmek için data/rotalar klasörünü silin.
// Hazır olmayan şehir çiftleri, uygulamada internet varsa canlı hesaplanır (aynı kod: src/rota/rotaHesapla.js).
import { readFile, writeFile, mkdir, access } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { rotaHesapla, istasyonBul } from "../src/rota/rotaHesapla.js";
import { yukseklikOkuyucu, KARO_ADRESI } from "../src/rota/yukseklik.js";
import { pngCoz } from "./png.mjs";

export const HAZIR_SEHIRLER = [
  "İstanbul", "Ankara", "İzmir", "Bursa", "Antalya", "Konya", "Adana", "Gaziantep",
  "Kayseri", "Samsun", "Trabzon", "Eskişehir", "Diyarbakır", "Erzurum", "Van", "Edirne",
];

export const slug = (s) => s.toLocaleLowerCase("tr").replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u").replace(/â/g, "a").replace(/[^a-z0-9]+/g, "-");

const KARO_KLASORU = join(tmpdir(), "fuzzymile-karolar");
const var_mi = (p) => access(p).then(() => true, () => false);

async function karoGetir(z, x, y) {
  const dosya = join(KARO_KLASORU, `${z}-${x}-${y}.png`);
  let tampon;
  if (await var_mi(dosya)) tampon = await readFile(dosya);
  else {
    for (let i = 0; i < 4 && !tampon; i++) {
      try {
        const yanit = await fetch(KARO_ADRESI(z, x, y));
        if (yanit.ok) tampon = Buffer.from(await yanit.arrayBuffer());
      } catch {}
      if (!tampon) await new Promise((r) => setTimeout(r, 2000 * 2 ** i));
    }
    if (!tampon) throw new Error(`Karo alınamadı: ${z}/${x}/${y}`);
    await writeFile(dosya, tampon);
  }
  return pngCoz(tampon);
}

const iller = JSON.parse(await readFile("data/iller.json", "utf8"));
const istasyonlar = JSON.parse(await readFile("data/istasyonlar.json", "utf8"));
const bul = (ad) => iller.find((i) => i.il === ad) ?? (() => { throw new Error(`İl bulunamadı: ${ad}`); })();
await mkdir("data/rotalar", { recursive: true });
await mkdir(KARO_KLASORU, { recursive: true });
const yukseklikOku = yukseklikOkuyucu(karoGetir);

const ozet = [];
const sehirler = HAZIR_SEHIRLER.map(bul);
for (let i = 0; i < sehirler.length; i++) {
  for (let j = i + 1; j < sehirler.length; j++) {
    const [a, b] = [sehirler[i], sehirler[j]];
    const dosya = `data/rotalar/${slug(a.il)}__${slug(b.il)}.json`;
    let r;
    if (await var_mi(dosya)) {
      r = JSON.parse(await readFile(dosya, "utf8"));
      r.istasyonlar = istasyonBul(r.ornekler, r.uzunlukKm, istasyonlar);
      await writeFile(dosya, JSON.stringify(r));
    }
    else {
      process.stdout.write(`${a.il} – ${b.il} … `);
      r = await rotaHesapla(a, b, { yukseklikOku, istasyonlar });
      r.olusturulma = new Date().toISOString().slice(0, 10);
      await writeFile(dosya, JSON.stringify(r));
      console.log(`${r.uzunlukKm} km, ${r.istasyonlar.length} istasyon`);
      await new Promise((res) => setTimeout(res, 1200)); // OSRM demo sunucusuna nazik davran
    }
    ozet.push({ bas: a.il, bit: b.il, dosya: dosya.replace("data/rotalar/", ""), uzunlukKm: r.uzunlukKm });
  }
}
await writeFile("data/rotalar/index.json", JSON.stringify({
  kaynak: "Güzergâh ve hız: OSRM / OpenStreetMap. Yükseklik: AWS Terrain Tiles (terrarium). İstasyonlar: EPDK şarj istasyonu listesi. © OpenStreetMap katkıcıları, ODbL.",
  rotalar: ozet,
}, null, 1));
console.log(`Bitti: ${ozet.length} rota.`);
