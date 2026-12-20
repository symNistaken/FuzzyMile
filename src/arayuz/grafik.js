// Bulanık adımların küçük SVG grafikleri (dış kütüphane yok).
//  - uyelikGrafigi: bir girdinin kümeleri, girdi değeri (dikey çizgi) ve kesiştiği üyelik dereceleri
//  - cikisGrafigi: çıkış kümeleri, kırpılıp birleştirilmiş alan ve ağırlık merkezi
const G = 320, PAY = { sol: 8, sag: 8, ust: 14, alt: 16 };
const yuvarla = (x) => Math.round(x * 10) / 10;
const sayi = (x, b = 0) => Number(x).toLocaleString("tr-TR", { minimumFractionDigits: b, maximumFractionDigits: b });

function olcek([min, max], yukseklik) {
  const iw = G - PAY.sol - PAY.sag, ih = yukseklik - PAY.ust - PAY.alt;
  return {
    x: (v) => yuvarla(PAY.sol + ((v - min) / (max - min)) * iw),
    y: (m) => yuvarla(PAY.ust + (1 - m) * ih),
  };
}

// Trapezin köşeleri: aralığın dışına taşanları kırp.
function trapezNoktalari(kose, aralik, o) {
  const [a, b, c, d] = kose.map((v) => Math.min(aralik[1], Math.max(aralik[0], v)));
  return `${o.x(a)},${o.y(a === b ? 1 : 0)} ${o.x(b)},${o.y(1)} ${o.x(c)},${o.y(1)} ${o.x(d)},${o.y(c === d ? 1 : 0)}`;
}

function eksen([min, max], o, h) {
  const y = h - PAY.alt;
  return `<line x1="${o.x(min)}" y1="${y}" x2="${o.x(max)}" y2="${y}" class="gEksen"/>` +
    `<text x="${o.x(min)}" y="${h - 3}" class="gSayi">${sayi(min)}</text>` +
    `<text x="${o.x(max)}" y="${h - 3}" class="gSayi" text-anchor="end">${sayi(max)}</text>`;
}

// Küme adı tepesinin ortasına; kenardaki kümelerde içe doğru hizalanır.
function kumeEtiketi(kose, aralik, o, ad, aktif) {
  const [, b, c] = kose.map((v) => Math.min(aralik[1], Math.max(aralik[0], v)));
  const x = o.x((b + c) / 2);
  const hiza = x < 40 ? "start" : x > G - 40 ? "end" : "middle";
  return `<text x="${hiza === "start" ? Math.max(x, PAY.sol) : hiza === "end" ? Math.min(x, G - PAY.sag) : x}" y="${PAY.ust - 4}" class="gKume${aktif ? " aktif" : ""}" text-anchor="${hiza}">${ad}</text>`;
}

// deger null ise yalnızca kümeler çizilir (sunumda kümeleri tanıtmak için).
export function uyelikGrafigi(girdi, deger, uyelikler) {
  const h = 74, o = olcek(girdi.aralik, h);
  if (deger == null) {
    const kumeler = girdi.kumeler.map((k) => `<polyline points="${trapezNoktalari(k.kose, girdi.aralik, o)}" class="gCizgi aktif"/>` +
      kumeEtiketi(k.kose, girdi.aralik, o, (girdi.kumeler.length > 3 ? k.kisa : k.ad.toLocaleLowerCase("tr")), true)).join("");
    return `<svg class="grafik" viewBox="0 0 ${G} ${h}" role="img" aria-label="${girdi.ad} kümeleri">${eksen(girdi.aralik, o, h)}${kumeler}</svg>`;
  }
  const x = Math.min(girdi.aralik[1], Math.max(girdi.aralik[0], deger));
  const kumeler = girdi.kumeler.map((k, i) => {
    const aktif = uyelikler[i] > 0;
    return `<polyline points="${trapezNoktalari(k.kose, girdi.aralik, o)}" class="gCizgi${aktif ? " aktif" : ""}"/>` +
      kumeEtiketi(k.kose, girdi.aralik, o, k.ad.toLocaleLowerCase("tr"), aktif);
  }).join("");
  const kesisim = uyelikler.map((m) => m > 0
    ? `<line x1="${o.x(x)}" y1="${o.y(m)}" x2="${o.x(girdi.aralik[0])}" y2="${o.y(m)}" class="gKesik"/><circle cx="${o.x(x)}" cy="${o.y(m)}" r="3" class="gNokta"/>`
    : "").join("");
  return `<svg class="grafik" viewBox="0 0 ${G} ${h}" role="img" aria-label="${girdi.ad} üyelik fonksiyonları, değer ${sayi(deger, 1)} ${girdi.birim}">
    ${eksen(girdi.aralik, o, h)}${kumeler}
    <line x1="${o.x(x)}" y1="${PAY.ust - 2}" x2="${o.x(x)}" y2="${h - PAY.alt}" class="gDeger"/>${kesisim}
  </svg>`;
}

export function cikisGrafigi(sistem, c) {
  const { cikis } = sistem;
  const h = 110, o = olcek(cikis.aralik, h);
  const kisaAd = cikis.kumeler.length > 3; // 6 küme dar grafiğe tam adla sığmıyor
  const kumeler = cikis.kumeler.map((k, i) =>
    `<polyline points="${trapezNoktalari(k.kose, cikis.aralik, o)}" class="gCizgi${c.kirpma[i] > 0 ? " aktif" : ""}"/>` +
    kumeEtiketi(k.kose, cikis.aralik, o, kisaAd ? k.kisa : k.ad.toLocaleLowerCase("tr"), c.kirpma[i] > 0)).join("");
  // Birleştirilmiş (kırpılmış kümelerin max'ı) alan; çok noktayı seyrelt.
  const adim = Math.max(1, Math.floor(c.egri.length / 160));
  const alan = c.egri.filter((_, i) => i % adim === 0 || i === c.egri.length - 1).map(([x, m]) => `${o.x(x)},${o.y(m)}`);
  const taban = h - PAY.alt;
  const alanYolu = `${o.x(cikis.aralik[0])},${taban} ${alan.join(" ")} ${o.x(cikis.aralik[1])},${taban}`;
  const mx = o.x(c.sonuc);
  return `<svg class="grafik" viewBox="0 0 ${G} ${h}" role="img" aria-label="${cikis.ad} çıkış kümeleri, birleştirilmiş alan ve ağırlık merkezi ${sayi(c.sonuc, 1)}">
    ${eksen(cikis.aralik, o, h)}
    <polygon points="${alanYolu}" class="gAlan"/>${kumeler}
    <line x1="${mx}" y1="${PAY.ust}" x2="${mx}" y2="${taban}" class="gMerkez"/>
    <text x="${mx}" y="${taban - 5}" dx="${mx > G - 70 ? -4 : 4}" text-anchor="${mx > G - 70 ? "end" : "start"}" class="gMerkezYazi">${sayi(c.sonuc, 1)}</text>
  </svg>`;
}

// Grafikte kısaltma kullanıldıysa altına açıklaması.
export function kisaltmalar(sistem) {
  const k = sistem.cikis.kumeler;
  return k.length > 3 ? k.map((x) => `${x.kisa}: ${x.ad.toLocaleLowerCase("tr")}`).join(", ") : "";
}
