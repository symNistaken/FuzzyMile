// Mamdani adımlarını gösteren grafikler (SVG ve canvas, dış kütüphane yok).
const sayi = (x, basamak = 0) => x.toLocaleString("tr-TR", { maximumFractionDigits: basamak, minimumFractionDigits: basamak });
const mu = (x) => sayi(x, x === 0 || x === 1 ? 0 : 2);

const grafikler = (() => {
  const RENK = ["#2f6690", "#18895e", "#b0532a"]; // her girdinin 1., 2., 3. kümesi
  const VURGU = "#18895e";
  const NS = "http://www.w3.org/2000/svg";

  function el(ad, ozellik = {}, metin) {
    const e = document.createElementNS(NS, ad);
    for (const [k, v] of Object.entries(ozellik)) e.setAttribute(k, v);
    if (metin !== undefined) e.textContent = metin;
    return e;
  }

  function olcek(tanim, W, H, p) {
    const [a, b] = tanim.aralik;
    return {
      sx: (v) => p.l + (v - a) / (b - a) * (W - p.l - p.r),
      sy: (m) => p.t + (1 - m) * (H - p.t - p.b),
    };
  }

  function kumeNoktalari([a, b, c, d]) {
    return [[a, a === b ? 1 : 0], [b, 1], [c, 1], [d, c === d ? 1 : 0]];
  }

  function eksen(svg, tanim, s, W, H, p) {
    const taban = s.sy(0);
    svg.append(el("line", { x1: p.l, x2: W - p.r, y1: taban, y2: taban, class: "eksen" }));
    svg.append(el("line", { x1: p.l, x2: p.l, y1: s.sy(1), y2: taban, class: "eksen" }));
    svg.append(el("text", { x: p.l - 6, y: s.sy(1) + 4, class: "etiket", "text-anchor": "end" }, "1"));
    svg.append(el("text", { x: p.l - 6, y: taban + 4, class: "etiket", "text-anchor": "end" }, "0"));
    const ticks = [...new Set(tanim.kumeler.flatMap((k) => k.kose))].sort((x, y) => x - y);
    for (const t of ticks) {
      svg.append(el("line", { x1: s.sx(t), x2: s.sx(t), y1: taban, y2: taban + 4, class: "eksen" }));
      svg.append(el("text", { x: s.sx(t), y: taban + 16, class: "etiket", "text-anchor": "middle" }, sayi(t)));
    }
    svg.append(el("text", { x: W - p.r, y: H - 2, class: "etiket", "text-anchor": "end" }, `${tanim.ad} (${tanim.birim})`));
  }

  function cizUyelik(svg, tanim, x, uyelik) {
    const W = 320, H = 175, p = { l: 22, r: 8, t: 24, b: 34 };
    const s = olcek(tanim, W, H, p);
    svg.replaceChildren();
    eksen(svg, tanim, s, W, H, p);
    tanim.kumeler.forEach((k, i) => {
      const nokta = kumeNoktalari(k.kose).map(([v, m]) => `${s.sx(v)},${s.sy(m)}`).join(" ");
      svg.append(el("polyline", { points: nokta, fill: "none", stroke: RENK[i], "stroke-width": 2 }));
      const orta = (k.kose[1] + k.kose[2]) / 2;
      svg.append(el("text", { x: s.sx(orta), y: p.t - 8, fill: RENK[i], class: "kumeAd", "text-anchor": "middle" }, k.ad));
    });
    svg.append(el("line", { x1: s.sx(x), x2: s.sx(x), y1: s.sy(1) - 4, y2: s.sy(0), class: "girdiCizgi" }));
    uyelik.forEach((m, i) => {
      if (m <= 0) return;
      svg.append(el("circle", { cx: s.sx(x), cy: s.sy(m), r: 4, fill: RENK[i] }));
      const sag = s.sx(x) < W - 70;
      svg.append(el("text", { x: s.sx(x) + (sag ? 7 : -7), y: s.sy(m) + 4, fill: RENK[i], class: "muEtiket", "text-anchor": sag ? "start" : "end" }, `μ=${mu(m)}`));
    });
  }

  function uyelikYazisi(tanim, x, uyelik) {
    const parca = tanim.kumeler.map((k, i) => `${k.ad.toLocaleLowerCase("tr")} ${mu(uyelik[i])}`);
    return `${tanim.ad} = ${sayi(x, Number.isInteger(x) ? 0 : 1)} ${tanim.birim} → ${parca.join(", ")}`;
  }

  function kuralTablolari(sonuc) {
    const { girdiler, cikis, KURALLAR } = model;
    const kap = document.getElementById("kuralTablolari");
    kap.replaceChildren();
    const aktif = new Map(sonuc.kurallar.map((k) => [`${k.h}${k.s}${k.e}`, k.guc]));
    girdiler.hiz.kumeler.forEach((hk, h) => {
      const tablo = document.createElement("table");
      const muH = sonuc.uyelik.hiz[h];
      tablo.innerHTML = `<caption>Hız: <strong>${hk.ad}</strong> <span class="${muH > 0 ? "acik" : ""}">(μ=${mu(muH)})</span></caption>`;
      const bas = tablo.insertRow();
      bas.innerHTML = `<th scope="col"></th>` + girdiler.egim.kumeler.map((ek, e) =>
        `<th scope="col">${ek.ad}<small>${mu(sonuc.uyelik.egim[e])}</small></th>`).join("");
      girdiler.sicaklik.kumeler.forEach((sk, s) => {
        const satir = tablo.insertRow();
        satir.innerHTML = `<th scope="row">${sk.ad}<small>${mu(sonuc.uyelik.sicaklik[s])}</small></th>`;
        girdiler.egim.kumeler.forEach((_, e) => {
          const hucre = satir.insertCell();
          const cikisKume = cikis.kumeler[KURALLAR[h][s][e]];
          const guc = aktif.get(`${h}${s}${e}`);
          hucre.textContent = cikisKume.kisa;
          hucre.title = model.kuralMetni({ h, s, e, sonuc: KURALLAR[h][s][e] });
          if (guc) {
            hucre.className = "aktif";
            hucre.style.background = `rgba(24, 137, 94, ${0.15 + 0.6 * guc})`;
            if (guc > 0.55) hucre.style.color = "#fff";
            hucre.innerHTML = `${cikisKume.kisa}<small>${mu(guc)}</small>`;
          }
        });
      });
      kap.append(tablo);
    });
  }

  function kuralListesi(sonuc) {
    const { girdiler, cikis } = model;
    const liste = document.getElementById("kuralListesi");
    liste.replaceChildren();
    for (const k of sonuc.kurallar) {
      const li = document.createElement("li");
      const [mh, ms, me] = k.uye;
      li.innerHTML = `EĞER hız <b>${girdiler.hiz.kumeler[k.h].ad.toLocaleLowerCase("tr")}</b> VE hava <b>${girdiler.sicaklik.kumeler[k.s].ad.toLocaleLowerCase("tr")}</b> VE yol <b>${girdiler.egim.kumeler[k.e].ad.toLocaleLowerCase("tr")}</b> İSE tüketim <b>${cikis.kumeler[k.sonuc].ad.toLocaleLowerCase("tr")}</b>` +
        `<span class="hesap">min(${mu(mh)}; ${mu(ms)}; ${mu(me)}) = ${mu(k.guc)}</span>`;
      liste.append(li);
    }
    document.getElementById("kuralSayisi").textContent = `27 kuraldan ${sonuc.kurallar.length} tanesi kısmen veya tamamen çalıştı; diğerlerinin gücü 0.`;
  }

  function kirpmaListesi(sonuc) {
    const ul = document.getElementById("kirpmaListesi");
    ul.replaceChildren();
    model.cikis.kumeler.forEach((k, i) => {
      const gucler = sonuc.kurallar.filter((r) => r.sonuc === i).map((r) => r.guc);
      if (!gucler.length) return;
      const li = document.createElement("li");
      li.textContent = gucler.length > 1
        ? `${k.ad}: max(${gucler.map(mu).join("; ")}) = ${mu(sonuc.kirpma[i])}`
        : `${k.ad}: ${mu(sonuc.kirpma[i])}`;
      ul.append(li);
    });
    document.getElementById("merkezSonuc").textContent = `z* ≈ ${sayi(sonuc.tuketim, 2)} kWh/100 km`;
  }

  function cizCikis(svg, sonuc) {
    const tanim = model.cikis;
    const W = 640, H = 230, p = { l: 24, r: 10, t: 26, b: 36 };
    const s = olcek(tanim, W, H, p);
    svg.replaceChildren();
    eksen(svg, tanim, s, W, H, p);
    tanim.kumeler.forEach((k, i) => {
      const nokta = kumeNoktalari(k.kose).map(([v, m]) => `${s.sx(v)},${s.sy(m)}`).join(" ");
      const kirp = sonuc.kirpma[i] > 0;
      svg.append(el("polyline", { points: nokta, fill: "none", class: kirp ? "cikisKume etkin" : "cikisKume" }));
      const orta = (k.kose[1] + k.kose[2]) / 2;
      svg.append(el("text", { x: s.sx(orta), y: p.t - 9, class: kirp ? "kumeAd koyu" : "kumeAd soluk", "text-anchor": "middle" }, k.ad));
      if (kirp) {
        svg.append(el("line", { x1: s.sx(k.kose[0]), x2: s.sx(k.kose[3]), y1: s.sy(sonuc.kirpma[i]), y2: s.sy(sonuc.kirpma[i]), class: "kirpCizgi" }));
      }
    });
    const egri = sonuc.egri;
    const alan = [`${s.sx(egri[0][0])},${s.sy(0)}`, ...egri.map(([x, m]) => `${s.sx(x)},${s.sy(m)}`), `${s.sx(egri.at(-1)[0])},${s.sy(0)}`].join(" ");
    svg.append(el("polygon", { points: alan, fill: VURGU, "fill-opacity": 0.28, stroke: VURGU, "stroke-width": 2 }));
    const zx = s.sx(sonuc.tuketim);
    svg.append(el("line", { x1: zx, x2: zx, y1: s.sy(1) - 2, y2: s.sy(0), class: "merkezCizgi" }));
    const sag = zx < W - 120;
    svg.append(el("text", { x: zx + (sag ? 6 : -6), y: s.sy(1) + 10, class: "merkezEtiket", "text-anchor": sag ? "start" : "end" }, `z* = ${sayi(sonuc.tuketim, 2)}`));
  }

  // Kontrol yüzeyi: eğim değişmedikçe yeniden hesaplanmaz.
  const SKALA = [10, 28];
  const ACIK = [236, 245, 240], KOYU = [12, 62, 42];
  function renk(t) {
    const r = Math.min(1, Math.max(0, (t - SKALA[0]) / (SKALA[1] - SKALA[0])));
    const c = ACIK.map((v, i) => Math.round(v + (KOYU[i] - v) * r));
    return `rgb(${c.join(",")})`;
  }
  let yuzeyOnbellek = { egim: null, resim: null };
  function cizYuzey(girdi) {
    const tuval = document.getElementById("yuzey");
    const ctx = tuval.getContext("2d");
    const W = tuval.width, H = tuval.height, p = { l: 52, r: 12, t: 12, b: 44 };
    const [h0, h1] = model.girdiler.hiz.aralik, [s0, s1] = model.girdiler.sicaklik.aralik;
    const sx = (v) => p.l + (v - h0) / (h1 - h0) * (W - p.l - p.r);
    const sy = (v) => H - p.b - (v - s0) / (s1 - s0) * (H - p.t - p.b);
    if (yuzeyOnbellek.egim !== girdi.egim) {
      ctx.clearRect(0, 0, W, H);
      const NX = 108, NY = 70;
      const gw = (W - p.l - p.r) / NX, gh = (H - p.t - p.b) / NY;
      for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
        const hiz = h0 + (i + 0.5) / NX * (h1 - h0);
        const sic = s0 + (j + 0.5) / NY * (s1 - s0);
        ctx.fillStyle = renk(model.cikarim(hiz, sic, girdi.egim).tuketim);
        ctx.fillRect(p.l + i * gw, H - p.b - (j + 1) * gh, gw + 0.6, gh + 0.6);
      }
      ctx.fillStyle = "#3d544b"; ctx.strokeStyle = "#3d544b"; ctx.font = "13px Segoe UI, Arial, sans-serif";
      ctx.textAlign = "center";
      for (const h of [5, 20, 40, 60, 80, 100, 120, 140]) { ctx.fillText(h, sx(h), H - p.b + 18); }
      ctx.fillText("Hız (km/sa)", (p.l + W - p.r) / 2, H - 6);
      ctx.textAlign = "right";
      for (const t of [-20, -10, 0, 10, 20, 30, 40, 50]) { ctx.fillText(t, p.l - 8, sy(t) + 4); }
      ctx.save(); ctx.translate(14, (p.t + H - p.b) / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = "center"; ctx.fillText("Sıcaklık (°C)", 0, 0); ctx.restore();
      yuzeyOnbellek = { egim: girdi.egim, resim: ctx.getImageData(0, 0, W, H) };
      document.getElementById("yuzeyEgim").textContent = `%${sayi(girdi.egim, 1)}`;
    } else {
      ctx.putImageData(yuzeyOnbellek.resim, 0, 0);
    }
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 3;
    ctx.strokeRect(sx(girdi.hiz) - 6, sy(girdi.sicaklik) - 6, 12, 12);
    ctx.strokeStyle = "#111"; ctx.lineWidth = 1.5;
    ctx.strokeRect(sx(girdi.hiz) - 6, sy(girdi.sicaklik) - 6, 12, 12);
  }

  function renkSkalasi() {
    const kutu = document.getElementById("renkSkala");
    if (kutu.childElementCount) return;
    for (let i = 0; i <= 20; i++) {
      const parca = document.createElement("i");
      parca.style.background = renk(SKALA[0] + (SKALA[1] - SKALA[0]) * i / 20);
      kutu.append(parca);
    }
  }

  function ciz(girdi, sonuc) {
    const g = model.girdiler;
    cizUyelik(document.getElementById("gHiz"), g.hiz, girdi.hiz, sonuc.uyelik.hiz);
    cizUyelik(document.getElementById("gSicaklik"), g.sicaklik, girdi.sicaklik, sonuc.uyelik.sicaklik);
    cizUyelik(document.getElementById("gEgim"), g.egim, girdi.egim, sonuc.uyelik.egim);
    document.getElementById("uHiz").textContent = uyelikYazisi(g.hiz, girdi.hiz, sonuc.uyelik.hiz);
    document.getElementById("uSicaklik").textContent = uyelikYazisi(g.sicaklik, girdi.sicaklik, sonuc.uyelik.sicaklik);
    document.getElementById("uEgim").textContent = uyelikYazisi(g.egim, girdi.egim, sonuc.uyelik.egim);
    kuralTablolari(sonuc);
    kuralListesi(sonuc);
    kirpmaListesi(sonuc);
    cizCikis(document.getElementById("gCikis"), sonuc);
    renkSkalasi();
    cizYuzey(girdi);
  }

  return { ciz };
})();
