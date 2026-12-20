// Eğik (3B) harita: MapLibre GL JS + arazi yüksekliği. İnternet yoksa null döner, uygulama yedek görünüme geçer.
const MAPLIBRE = "https://unpkg.com/maplibre-gl@6.23.0/dist/maplibre-gl.mjs";
const MAPLIBRE_CSS = "https://unpkg.com/maplibre-gl@6.23.0/dist/maplibre-gl.css";
const STIL = "https://tiles.openfreemap.org/styles/liberty";
const ARAZI = "https://tiles.mapterhorn.com/tilejson.json";

// Tüketime göre çizgi rengi (kWh/100 km). Profil grafiği de aynı renkleri kullanır.
export const TUKETIM_RENK = [[-4, "#2f6690"], [12, "#2a9d5c"], [20, "#d99a00"], [28, "#c0392b"]];

function zamanAsimi(ms, mesaj) {
  return new Promise((_, red) => setTimeout(() => red(new Error(mesaj)), ms));
}

function cssYukle() {
  if (document.querySelector(`link[href="${MAPLIBRE_CSS}"]`)) return;
  const l = document.createElement("link");
  l.rel = "stylesheet"; l.href = MAPLIBRE_CSS;
  document.head.append(l);
}

function arabaElemani() {
  const el = document.createElement("div");
  el.className = "araba";
  el.innerHTML = `<svg viewBox="0 0 24 40" width="22" height="36" aria-hidden="true">
    <rect x="2" y="2" width="20" height="36" rx="7" fill="#123d2b" stroke="#fff" stroke-width="2"/>
    <rect x="5" y="9" width="14" height="7" rx="2" fill="#bfe3cf"/>
    <rect x="5" y="27" width="14" height="5" rx="2" fill="#8fb8a3"/>
  </svg>`;
  return el;
}

function yon([lon1, lat1], [lon2, lat2]) {
  const r = Math.PI / 180;
  const y = Math.sin((lon2 - lon1) * r) * Math.cos(lat2 * r);
  const x = Math.cos(lat1 * r) * Math.sin(lat2 * r) - Math.sin(lat1 * r) * Math.cos(lat2 * r) * Math.cos((lon2 - lon1) * r);
  return (Math.atan2(y, x) / r + 360) % 360;
}

export async function haritaKur(kap) {
  let ml;
  try {
    ml = await Promise.race([import(MAPLIBRE), zamanAsimi(8000, "Harita kütüphanesi yüklenemedi")]);
    cssYukle();
  } catch (h) {
    console.warn(h.message);
    return null;
  }

  let map;
  try {
    map = new ml.Map({ container: kap, style: STIL, center: [32, 39], zoom: 5, pitch: 55, maxPitch: 80, attributionControl: { compact: true } });
  } catch (h) {
    console.warn("WebGL yok ya da harita açılamadı:", h.message);
    return null;
  }
  try {
    await Promise.race([new Promise((ok) => map.once("load", ok)), zamanAsimi(10000, "Harita stili yüklenemedi")]);
  } catch (h) {
    console.warn(h.message);
    map.remove();
    return null;
  }

  map.addControl(new ml.NavigationControl({ visualizePitch: true }), "top-right");
  map.addSource("arazi", { type: "raster-dem", url: ARAZI });
  map.setTerrain({ source: "arazi", exaggeration: 1.4 });

  map.addSource("rota", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
  map.addLayer({ id: "rota-alt", type: "line", source: "rota", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#ffffff", "line-width": 9 } });
  map.addLayer({
    id: "rota", type: "line", source: "rota", layout: { "line-cap": "round", "line-join": "round" },
    paint: { "line-width": 5, "line-color": ["interpolate", ["linear"], ["get", "tuketim"], ...TUKETIM_RENK.flat()] },
  });
  map.addSource("istasyon", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
  map.addLayer({
    id: "istasyon", type: "circle", source: "istasyon",
    paint: {
      "circle-radius": 7, "circle-stroke-width": 2.5, "circle-stroke-color": "#123d2b",
      "circle-color": ["case", ["get", "durdu"], "#2a9d5c", "#ffffff"],
    },
  });
  map.addLayer({
    id: "istasyon-ad", type: "symbol", source: "istasyon",
    layout: { "text-field": ["get", "etiket"], "text-font": ["Noto Sans Regular"], "text-size": 12, "text-offset": [0, 1.4], "text-anchor": "top", "text-optional": true },
    paint: { "text-color": "#123d2b", "text-halo-color": "#fff", "text-halo-width": 1.5 },
  });

  const araba = new ml.Marker({ element: arabaElemani(), rotationAlignment: "map", pitchAlignment: "map" }).setLngLat([32, 39]).addTo(map);
  let sinirlar = null;
  let sonYon = null;

  return {
    tur: "harita",
    rotaCiz(rota, sim) {
      const ornek = rota.ornekler;
      const adim = ornek[1][2] - ornek[0][2];
      const parcalar = sim.parcalar.length ? sim.parcalar : rota.parcalar.map((p) => ({ ...p, tuketim: 0 }));
      const ozellikler = parcalar.map((p) => {
        const a = Math.floor(p.km0 / adim), b = Math.min(ornek.length - 1, Math.ceil(p.km1 / adim));
        return { type: "Feature", properties: { tuketim: p.tuketim }, geometry: { type: "LineString", coordinates: ornek.slice(a, b + 1).map((o) => [o[0], o[1]]) } };
      });
      map.getSource("rota").setData({ type: "FeatureCollection", features: ozellikler });
      const olaylar = new Map(sim.olaylar.filter((o) => o.tip === "istasyon").map((o) => [o.istasyon, o]));
      map.getSource("istasyon").setData({
        type: "FeatureCollection",
        features: rota.istasyonlar.map((s) => ({
          type: "Feature",
          properties: { durdu: !!olaylar.get(s)?.durdu, etiket: `${s.ad} (km ${Math.round(s.km)})` },
          geometry: { type: "Point", coordinates: s.konum },
        })),
      });
      const lon = ornek.map((o) => o[0]), lat = ornek.map((o) => o[1]);
      sinirlar = [[Math.min(...lon), Math.min(...lat)], [Math.max(...lon), Math.max(...lat)]];
      sonYon = null;
    },
    tumRota() {
      if (sinirlar) map.fitBounds(sinirlar, { padding: 60, pitch: 45, bearing: 0, duration: 800 });
    },
    arabaKonum(nokta, ileri, takip) {
      const y = yon(nokta, ileri);
      araba.setLngLat(nokta).setRotation(y);
      if (!takip) return;
      // Kamera yönü yumuşak dönsün: ani virajlarda sarsılmasın.
      if (sonYon === null) sonYon = y;
      let fark = ((y - sonYon + 540) % 360) - 180;
      sonYon = (sonYon + fark * 0.08 + 360) % 360;
      map.jumpTo({ center: nokta, bearing: sonYon, pitch: 62, zoom: 12.5 });
    },
    yenidenBoyutla() { map.resize(); },
  };
}
