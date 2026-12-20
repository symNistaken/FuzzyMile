// Seçilen iki yer için rotayı bulur: önce hazır dosyalara bakar, yoksa (internet varsa) canlı hesaplar.
// Yer = { ad, konum: [boylam, enlem], il: bool }. İl merkezleri hazır rota arayabilir; aranan serbest konumlar her zaman canlı hesaplanır.
import { rotaHesapla, rotaTersCevir } from "./rotaHesapla.js";
import { yukseklikOkuyucu, tarayiciKaroGetir } from "./yukseklik.js";

const json = async (adres) => {
  const y = await fetch(adres);
  if (!y.ok) throw new Error(`${adres} okunamadı (${y.status})`);
  return y.json();
};

const ayniKonum = (a, b) => a.konum[0] === b.konum[0] && a.konum[1] === b.konum[1];

export async function rotaKaynagiKur() {
  const [iller, dizin] = await Promise.all([json("data/iller.json"), json("data/rotalar/index.json")]);
  iller.sort((a, b) => a.il.localeCompare(b.il, "tr"));
  let istasyonlar = null;
  let yukseklikOku = null;
  const canliOnbellek = new Map();

  const ilYeri = (i) => ({ ad: i.il, konum: i.konum, il: true });
  const yerler = new Map(iller.map((i) => [i.il, ilYeri(i)]));

  function hazirKayit(a, b) {
    if (!a.il || !b.il) return null;
    return dizin.rotalar.find((r) => (r.bas === a.ad && r.bit === b.ad) || (r.bas === b.ad && r.bit === a.ad)) ?? null;
  }

  const hazirMi = (a, b) => hazirKayit(a, b) !== null;

  async function getir(a, b, ilerleme = () => {}) {
    if (ayniKonum(a, b)) throw new Error("Başlangıç ve varış aynı yer olamaz.");
    const kayit = hazirKayit(a, b);
    if (kayit) {
      ilerleme("Hazır rota yükleniyor");
      const r = await json(`data/rotalar/${kayit.dosya}`);
      return { ...(r.bas === a.ad ? r : rotaTersCevir(r)), kaynak: "hazir" };
    }
    const anahtar = `${a.konum}|${b.konum}`;
    if (!canliOnbellek.has(anahtar)) {
      istasyonlar ??= await json("data/istasyonlar.json");
      yukseklikOku ??= yukseklikOkuyucu(tarayiciKaroGetir);
      const is = rotaHesapla({ il: a.ad, konum: a.konum }, { il: b.ad, konum: b.konum }, { yukseklikOku, istasyonlar, ilerleme })
        .then((r) => ({ ...r, kaynak: "canli" }));
      canliOnbellek.set(anahtar, is);
      is.catch(() => canliOnbellek.delete(anahtar));
    }
    return canliOnbellek.get(anahtar);
  }

  // Aranan bir yeri seçilebilir hale getirir; aynı konum bir daha eklenmez.
  function yerEkle(ad, konum) {
    const anahtar = `ozel:${konum}`;
    if (!yerler.has(anahtar)) yerler.set(anahtar, { ad, konum, il: false });
    return anahtar;
  }

  return { iller, yerler, yerEkle, hazirMi, getir, kaynakMetni: dizin.kaynak };
}
