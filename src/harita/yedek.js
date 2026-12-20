// İnternet ya da WebGL yoksa kullanılan sade görünüm: rotanın kuşbakışı çizimi (SVG).
import { TUKETIM_RENK } from "./harita.js";

const NS = "http://www.w3.org/2000/svg";

export function tuketimRengi(t) {
  const r = TUKETIM_RENK;
  if (t <= r[0][0]) return r[0][1];
  for (let i = 1; i < r.length; i++) {
    if (t <= r[i][0]) {
      const [x0, c0] = r[i - 1], [x1, c1] = r[i];
      const k = (t - x0) / (x1 - x0);
      const a = parseInt(c0.slice(1), 16), b = parseInt(c1.slice(1), 16);
      const kanal = (s) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * k);
      return `rgb(${kanal(16)},${kanal(8)},${kanal(0)})`;
    }
  }
  return r.at(-1)[1];
}

function el(ad, ozellik = {}, metin) {
  const e = document.createElementNS(NS, ad);
  for (const [k, v] of Object.entries(ozellik)) e.setAttribute(k, v);
  if (metin !== undefined) e.textContent = metin;
  return e;
}

// iller: tüm il merkezleri, Türkiye'nin ana hatlarını sezdirmek için nokta olarak çizilir.
export function yedekKur(kap, iller) {
  kap.classList.add("yedek");
  kap.innerHTML = `<p class="yedekNot">Harita yüklenemedi (internet ya da WebGL yok). Rota kuşbakışı gösteriliyor.</p>`;
  const svg = el("svg", { class: "yedekSvg", viewBox: "0 0 1000 520", preserveAspectRatio: "xMidYMid meet" });
  kap.append(svg);
  // Türkiye sınır kutusuna göre sabit ölçek: tüm rotalar aynı haritada.
  const [x0, x1, y0, y1] = [25.6, 44.9, 35.8, 42.2];
  const kat = Math.cos((39 * Math.PI) / 180);
  const k = Math.min(960 / ((x1 - x0) * kat), 480 / (y1 - y0));
  const olcek = ([lon, lat]) => [20 + (lon - x0) * kat * k, 500 - (lat - y0) * k];
  let araba = null;

  return {
    tur: "yedek",
    araba3b: false,
    rotaCiz(rota, sim) {
      svg.replaceChildren();
      for (const i of iller) {
        const [x, y] = olcek(i.konum);
        svg.append(el("circle", { cx: x, cy: y, r: 2.5, fill: "#9aaba3" }));
      }
      const o = rota.ornekler;
      const adim = o[1][2] - o[0][2];
      for (const p of sim.parcalar) {
        const a = Math.floor(p.km0 / adim), b = Math.min(o.length - 1, Math.ceil(p.km1 / adim));
        svg.append(el("polyline", { points: o.slice(a, b + 1).map((n) => olcek(n).join(",")).join(" "), fill: "none", stroke: tuketimRengi(p.tuketim), "stroke-width": 4, "stroke-linecap": "round" }));
      }
      const durdu = new Set(sim.olaylar.filter((x) => x.durdu).map((x) => x.istasyon));
      for (const s of rota.istasyonlar) {
        const [x, y] = olcek(s.konum);
        svg.append(el("circle", { cx: x, cy: y, r: 5, fill: durdu.has(s) ? "#2a9d5c" : "#fff", stroke: "#123d2b", "stroke-width": 2 }));
      }
      for (const [ad, n] of [[rota.bas, o[0]], [rota.bit, o.at(-1)]]) {
        const [x, y] = olcek(n);
        svg.append(el("circle", { cx: x, cy: y, r: 6, fill: "#123d2b" }));
        svg.append(el("text", { x, y: y - 10, "text-anchor": "middle", class: "yedekAd" }, ad));
      }
      araba = el("circle", { r: 8, fill: "#a3361b", stroke: "#fff", "stroke-width": 3 });
      svg.append(araba);
    },
    tumRota() {},
    arabaKonum(nokta) {
      if (!araba) return;
      const [x, y] = olcek(nokta);
      araba.setAttribute("cx", x);
      araba.setAttribute("cy", y);
    },
    katman() {},
    yenidenBoyutla() {},
  };
}
