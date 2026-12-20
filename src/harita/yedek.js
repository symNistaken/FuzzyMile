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

export function yedekKur(kap) {
  kap.innerHTML = `<p class="yedekNot">Harita yüklenemedi (internet bağlantısı ya da WebGL yok). Rota kuşbakışı gösteriliyor.</p>`;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "yedekSvg");
  kap.append(svg);
  let olcek = null, araba = null;

  return {
    tur: "yedek",
    rotaCiz(rota, sim) {
      svg.replaceChildren();
      const W = 1000, H = 600, P = 30;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      const o = rota.ornekler;
      const enlemKat = Math.cos((o[0][1] * Math.PI) / 180);
      const xs = o.map((n) => n[0] * enlemKat), ys = o.map((n) => n[1]);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const k = Math.min((W - 2 * P) / (x1 - x0 || 1), (H - 2 * P) / (y1 - y0 || 1));
      const ox = (W - (x1 - x0) * k) / 2, oy = (H - (y1 - y0) * k) / 2;
      olcek = ([lon, lat]) => [ox + (lon * enlemKat - x0) * k, H - oy - (lat - y0) * k];
      const adim = o[1][2] - o[0][2];
      const parcalar = sim.parcalar.length ? sim.parcalar : rota.parcalar;
      for (const p of parcalar) {
        const a = Math.floor(p.km0 / adim), b = Math.min(o.length - 1, Math.ceil(p.km1 / adim));
        const yol = document.createElementNS(NS, "polyline");
        yol.setAttribute("points", o.slice(a, b + 1).map((n) => olcek(n).join(",")).join(" "));
        yol.setAttribute("fill", "none");
        yol.setAttribute("stroke", tuketimRengi(p.tuketim ?? 0));
        yol.setAttribute("stroke-width", "5");
        yol.setAttribute("stroke-linecap", "round");
        svg.append(yol);
      }
      const durdu = new Set(sim.olaylar.filter((x) => x.durdu).map((x) => x.istasyon));
      for (const s of rota.istasyonlar) {
        const [x, y] = olcek(s.konum);
        const c = document.createElementNS(NS, "circle");
        Object.entries({ cx: x, cy: y, r: 7, fill: durdu.has(s) ? "#2a9d5c" : "#fff", stroke: "#123d2b", "stroke-width": 2.5 }).forEach(([a, v]) => c.setAttribute(a, v));
        svg.append(c);
      }
      araba = document.createElementNS(NS, "circle");
      Object.entries({ r: 9, fill: "#123d2b", stroke: "#fff", "stroke-width": 3 }).forEach(([a, v]) => araba.setAttribute(a, v));
      svg.append(araba);
    },
    tumRota() {},
    arabaKonum(nokta) {
      if (!olcek) return;
      const [x, y] = olcek(nokta);
      araba.setAttribute("cx", x);
      araba.setAttribute("cy", y);
    },
    yenidenBoyutla() {},
  };
}
