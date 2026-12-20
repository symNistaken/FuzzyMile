// Küçük PNG çözücü (Node): yalnızca 8 bit RGB/RGBA, taramasız (interlace yok) dosyalar. Terrarium karoları bu biçimde.
import { inflateSync } from "node:zlib";

export function pngCoz(tampon) {
  let p = 8, genislik, yukseklik, renkTuru, idat = [];
  while (p < tampon.length) {
    const uzunluk = tampon.readUInt32BE(p);
    const tur = tampon.toString("ascii", p + 4, p + 8);
    const veri = tampon.subarray(p + 8, p + 8 + uzunluk);
    if (tur === "IHDR") {
      genislik = veri.readUInt32BE(0); yukseklik = veri.readUInt32BE(4);
      if (veri[8] !== 8 || veri[12] !== 0) throw new Error("Desteklenmeyen PNG");
      renkTuru = veri[9];
    } else if (tur === "IDAT") idat.push(veri);
    else if (tur === "IEND") break;
    p += 12 + uzunluk;
  }
  const kanal = renkTuru === 6 ? 4 : renkTuru === 2 ? 3 : 0;
  if (!kanal) throw new Error("Desteklenmeyen PNG renk türü");
  const ham = inflateSync(Buffer.concat(idat));
  const satir = genislik * kanal;
  const piksel = new Uint8Array(satir * yukseklik);
  for (let y = 0; y < yukseklik; y++) {
    const f = ham[y * (satir + 1)];
    const kaynak = ham.subarray(y * (satir + 1) + 1, (y + 1) * (satir + 1));
    const o = y * satir;
    for (let x = 0; x < satir; x++) {
      const a = x >= kanal ? piksel[o + x - kanal] : 0;
      const b = y > 0 ? piksel[o - satir + x] : 0;
      const c = x >= kanal && y > 0 ? piksel[o - satir + x - kanal] : 0;
      let v = kaynak[x];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      piksel[o + x] = v & 255;
    }
  }
  return { genislik, yukseklik, piksel, kanal };
}
