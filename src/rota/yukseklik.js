// Arazi yüksekliği: AWS "terrarium" karolarından okunur (ücretsiz, anahtarsız, CORS açık).
// Karonun nasıl indirilip çözüleceği dışarıdan verilir: tarayıcıda canvas, Node'da kendi PNG çözücümüz.
export const KARO_ADRESI = (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
export const KARO_ZOOM = 9; // ~240 m piksel; 1 km'lik parçalar için yeterli

// karoGetir(z, x, y) -> Promise<{ genislik, yukseklik, piksel (RGBA ya da RGB), kanal }>
export function yukseklikOkuyucu(karoGetir, z = KARO_ZOOM) {
  const onbellek = new Map();
  const karo = (x, y) => {
    const k = `${x}/${y}`;
    if (!onbellek.has(k)) onbellek.set(k, karoGetir(z, x, y));
    return onbellek.get(k);
  };

  async function oku(lon, lat) {
    const n = 2 ** z;
    const px = ((lon + 180) / 360) * n;
    const r = (lat * Math.PI) / 180;
    const py = ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n;
    const x = Math.floor(px), y = Math.floor(py);
    const k = await karo(x, y);
    const i = Math.min(k.genislik - 1, Math.floor((px - x) * k.genislik));
    const j = Math.min(k.yukseklik - 1, Math.floor((py - y) * k.yukseklik));
    const o = (j * k.genislik + i) * k.kanal;
    const [R, G, B] = [k.piksel[o], k.piksel[o + 1], k.piksel[o + 2]];
    return R * 256 + G + B / 256 - 32768;
  }

  // Noktalar sırayla okunur; aynı karoya düşenler önbellekten gelir.
  return async (noktalar) => {
    const sonuc = [];
    for (const [lon, lat] of noktalar) sonuc.push(await oku(lon, lat));
    return sonuc;
  };
}

// Tarayıcı için karo çözücü (canvas).
export async function tarayiciKaroGetir(z, x, y) {
  const yanit = await fetch(KARO_ADRESI(z, x, y));
  if (!yanit.ok) throw new Error(`Yükseklik karosu alınamadı (${yanit.status})`);
  const resim = await createImageBitmap(await yanit.blob());
  const tuval = new OffscreenCanvas(resim.width, resim.height);
  const ctx = tuval.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(resim, 0, 0);
  return { genislik: resim.width, yukseklik: resim.height, piksel: ctx.getImageData(0, 0, resim.width, resim.height).data, kanal: 4 };
}
