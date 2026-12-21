// Yükseklik profili + batarya (SOC) grafiği. Araba konumu dikey çizgiyle gösterilir; tıklayınca o km'ye atlanır.
import { tuketimRengi } from "../harita/yedek.js";

export function profilKur(tuval, atla) {
  const ctx = tuval.getContext("2d");
  let rota = null, sim = null, taban = null;
  const P = { l: 52, r: 44, t: 14, b: 26 };

  function boyutla() {
    const oran = window.devicePixelRatio || 1;
    const { width, height } = tuval.getBoundingClientRect();
    tuval.width = Math.round(width * oran);
    tuval.height = Math.round(height * oran);
    ctx.setTransform(oran, 0, 0, oran, 0, 0);
    return { W: width, H: height };
  }

  function olcek(W, H) {
    const yuk = rota.ornekler.map((o) => o[3]);
    const yMin = Math.floor(Math.min(...yuk) / 100) * 100, yMax = Math.ceil(Math.max(...yuk) / 100) * 100 + 100;
    return {
      x: (km) => P.l + (km / rota.uzunlukKm) * (W - P.l - P.r),
      yY: (m) => H - P.b - ((m - yMin) / (yMax - yMin)) * (H - P.t - P.b),
      yS: (s) => H - P.b - (s / 100) * (H - P.t - P.b),
      yMin, yMax,
    };
  }

  function ciz() {
    if (!rota) return;
    const { W, H } = boyutla();
    const s = olcek(W, H);
    ctx.clearRect(0, 0, W, H);
    ctx.font = "11px Segoe UI, Arial, sans-serif";

    // Tüketim şeridi (alt kenar)
    for (const p of sim.parcalar) {
      ctx.fillStyle = tuketimRengi(p.tuketim);
      ctx.fillRect(s.x(p.km0), H - P.b + 2, Math.max(1, s.x(p.km1) - s.x(p.km0)) + 0.5, 5);
    }

    // Yükseklik alanı
    ctx.beginPath();
    ctx.moveTo(s.x(0), s.yY(s.yMin));
    for (const o of rota.ornekler) ctx.lineTo(s.x(o[2]), s.yY(o[3]));
    ctx.lineTo(s.x(rota.uzunlukKm), s.yY(s.yMin));
    ctx.closePath();
    ctx.fillStyle = "#e3e9e6";
    ctx.fill();
    ctx.strokeStyle = "#9aaba3";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Eksenler
    ctx.fillStyle = "#4a5f57";
    ctx.textAlign = "right";
    ctx.fillText(`${s.yMax} m`, P.l - 6, P.t + 8);
    ctx.fillText(`${s.yMin} m`, P.l - 6, H - P.b);
    ctx.textAlign = "left";
    ctx.fillText("%100", W - P.r + 6, s.yS(100) + 4);
    ctx.fillText("%0", W - P.r + 6, s.yS(0));
    ctx.textAlign = "center";
    const adim = rota.uzunlukKm > 200 ? 50 : rota.uzunlukKm > 60 ? 20 : 5;
    for (let k = 0; k <= rota.uzunlukKm; k += adim) ctx.fillText(`${k}`, s.x(k), H - 6);

    // İstasyonlar
    for (const o of sim.olaylar.filter((x) => x.tip === "istasyon")) {
      const x = s.x(o.km);
      ctx.strokeStyle = o.durdu ? "#2a9d5c" : "#9aaba3";
      ctx.setLineDash(o.durdu ? [] : [3, 3]);
      ctx.beginPath(); ctx.moveTo(x, P.t); ctx.lineTo(x, H - P.b); ctx.stroke();
      ctx.setLineDash([]);
    }

    // SOC çizgisi
    ctx.beginPath();
    sim.parcalar.forEach((p, i) => {
      if (i === 0) ctx.moveTo(s.x(p.km0), s.yS(p.socBas));
      else ctx.lineTo(s.x(p.km0), s.yS(p.socBas));
      ctx.lineTo(s.x(p.km1), s.yS(p.socSon));
    });
    ctx.strokeStyle = "#123d2b";
    ctx.lineWidth = 2.2;
    ctx.stroke();

    const bitti = sim.olaylar.find((o) => o.tip === "bitti");
    if (bitti) {
      ctx.fillStyle = "#a3361b";
      ctx.textAlign = "center";
      ctx.fillText("batarya bitti", s.x(bitti.km), s.yS(0) - 8);
    }
    taban = ctx.getImageData(0, 0, tuval.width, tuval.height);
  }

  tuval.addEventListener("click", (e) => {
    if (!rota) return;
    const { left, width } = tuval.getBoundingClientRect();
    const km = ((e.clientX - left - P.l) / (width - P.l - P.r)) * rota.uzunlukKm;
    atla(Math.min(rota.uzunlukKm, Math.max(0, km)));
  });
  // Pencere ya da panel (alt sayfa, sekme) boyutu değişince yeniden çizilir.
  new ResizeObserver(() => ciz()).observe(tuval);

  return {
    ayarla(r, s) { rota = r; sim = s; ciz(); },
    imlec(km) {
      if (!taban) return;
      const oran = window.devicePixelRatio || 1;
      ctx.putImageData(taban, 0, 0);
      const W = tuval.width / oran, H = tuval.height / oran;
      const x = olcek(W, H).x(km);
      ctx.strokeStyle = "#a3361b";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, P.t - 4); ctx.lineTo(x, H - P.b); ctx.stroke();
    },
  };
}
