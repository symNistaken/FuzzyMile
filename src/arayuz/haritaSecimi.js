// Haritada tıklanan noktanın seçim kutusunun içeriği: bulunan adres ve "Buradan" / "Buraya" düğmeleri.
import { koordinatYeri, tersAra, turkiyedeMi } from "../rota/yerArama.js";

const metinli = (etiket, ozellik, metin) => Object.assign(document.createElement(etiket), ozellik, { textContent: metin });

// konum: [boylam, enlem]; aktif: serbest konum servisleri sağlıklı mı; sec(hedef, yer): hedef "bas" ya da "bit".
export function secimIcerigi({ konum: [lon, lat], aktif, sec }) {
  const kutu = Object.assign(document.createElement("div"), { className: "secimIcerik" });
  if (!aktif) {
    kutu.append(metinli("small", {}, "Haritadan yer seçimi şu an kullanılamıyor (arama, rota ya da yükseklik servisi yanıt vermiyor)."));
    return kutu;
  }
  if (!turkiyedeMi(lon, lat)) {
    kutu.append(metinli("small", {}, "Seçilen nokta Türkiye sınırları dışında."));
    return kutu;
  }

  let yer = koordinatYeri(lon, lat); // adres bulunana kadar (bulunamazsa hep) koordinat kullanılır
  const ad = metinli("strong", {}, yer.ad);
  const altSatir = metinli("small", {}, "Adres aranıyor…");
  const dugmeler = Object.assign(document.createElement("div"), { className: "secimDugmeler" });
  for (const [etiket, hedef] of [["Buradan", "bas"], ["Buraya", "bit"]]) {
    const dugme = metinli("button", { type: "button" }, etiket);
    dugme.addEventListener("click", () => sec(hedef, yer));
    dugmeler.append(dugme);
  }
  kutu.append(ad, altSatir, dugmeler);

  tersAra(lon, lat)
    .then((bulunan) => {
      if (!bulunan) { altSatir.textContent = "Yakında kayıtlı yer bulunamadı; koordinat kullanılacak."; return; }
      yer = bulunan;
      ad.textContent = bulunan.ad;
      altSatir.textContent = bulunan.ayrinti;
    })
    .catch(() => { altSatir.textContent = "Adres alınamadı; koordinat kullanılacak."; });
  return kutu;
}
