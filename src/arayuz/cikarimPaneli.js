// Bir bulanık çıkarımın adımlarını kısa ve okunur biçimde gösterir (her iki sistem için ortak).
export const sayi = (x, b = 0) => Number(x).toLocaleString("tr-TR", { minimumFractionDigits: b, maximumFractionDigits: b });
const mu = (x) => sayi(x, x === 0 || x === 1 ? 0 : 2);
const kucuk = (s) => s.toLocaleLowerCase("tr");

export function cikarimHtml(sistem, degerler, c, enFazlaKural = 4) {
  const uyelik = sistem.girdiler.map((g, i) => {
    const aktif = g.kumeler.map((k, j) => ({ ad: kucuk(k.ad), m: c.uyelik[i][j] })).filter((x) => x.m > 0);
    return `<li><span class="girdiAd">${g.ad}</span> ${sayi(degerler[g.anahtar], 1)} ${g.birim} → ${aktif.map((x) => `${x.ad} <b>${mu(x.m)}</b>`).join(", ")}</li>`;
  }).join("");

  const kurallar = c.calisan.slice(0, enFazlaKural).map((k) =>
    `<li>${sistem.kuralMetni(k)}<span class="hesap">min(${k.uyeler.map(mu).join("; ")}) = ${mu(k.guc)}</span></li>`).join("");
  const kalan = c.calisan.length - enFazlaKural;

  const kirpma = sistem.cikis.kumeler.map((k, i) => ({ ad: k.ad, m: c.kirpma[i] })).filter((x) => x.m > 0)
    .map((x) => `${x.ad} ${mu(x.m)}`).join(", ");

  return `
    <h4>1. Bulanıklaştırma</h4><ul class="uyelik">${uyelik}</ul>
    <h4>2. Çalışan kurallar (VE = min)</h4><ol class="kurallar">${kurallar}</ol>
    ${kalan > 0 ? `<p class="kucuk">… ve ${kalan} kural daha (27 kuraldan toplam ${c.calisan.length} tanesi çalıştı)</p>` : `<p class="kucuk">27 kuraldan ${c.calisan.length} tanesi çalıştı.</p>`}
    <h4>3. Kırpma (max)</h4><p>${kirpma}</p>
    <h4>4. Ağırlık merkezi</h4><p class="sonucDeger">${sayi(c.sonuc, 1)} ${sistem.cikis.birim}</p>`;
}
