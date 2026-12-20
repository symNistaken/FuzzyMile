// Seçilen iki il için rotayı bulur: önce hazır dosyalara bakar, yoksa (internet varsa) canlı hesaplar.
import { rotaHesapla, rotaTersCevir } from "./rotaHesapla.js";
import { yukseklikOkuyucu, tarayiciKaroGetir } from "./yukseklik.js";

const json = async (adres) => {
  const y = await fetch(adres);
  if (!y.ok) throw new Error(`${adres} okunamadı (${y.status})`);
  return y.json();
};

export async function rotaKaynagiKur() {
  const [iller, dizin] = await Promise.all([json("data/iller.json"), json("data/rotalar/index.json")]);
  iller.sort((a, b) => a.il.localeCompare(b.il, "tr"));
  let istasyonlar = null;
  let yukseklikOku = null;
  const canliOnbellek = new Map();

  function hazirMi(a, b) {
    return dizin.rotalar.some((r) => (r.bas === a && r.bit === b) || (r.bas === b && r.bit === a));
  }

  async function getir(a, b, ilerleme = () => {}) {
    if (a === b) throw new Error("Başlangıç ve varış aynı il olamaz.");
    const kayit = dizin.rotalar.find((r) => (r.bas === a && r.bit === b) || (r.bas === b && r.bit === a));
    if (kayit) {
      ilerleme("Hazır rota yükleniyor");
      const r = await json(`data/rotalar/${kayit.dosya}`);
      return { ...(r.bas === a ? r : rotaTersCevir(r)), kaynak: "hazir" };
    }
    const anahtar = `${a}|${b}`;
    if (!canliOnbellek.has(anahtar)) {
      istasyonlar ??= await json("data/istasyonlar.json");
      yukseklikOku ??= yukseklikOkuyucu(tarayiciKaroGetir);
      const bul = (ad) => iller.find((i) => i.il === ad);
      const is = rotaHesapla(bul(a), bul(b), { yukseklikOku, istasyonlar, ilerleme })
        .then((r) => ({ ...r, kaynak: "canli" }));
      canliOnbellek.set(anahtar, is);
      is.catch(() => canliOnbellek.delete(anahtar));
    }
    return canliOnbellek.get(anahtar);
  }

  return { iller, hazirMi, getir, kaynakMetni: dizin.kaynak };
}
