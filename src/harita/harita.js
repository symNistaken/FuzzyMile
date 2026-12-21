// Türkiye haritası (eğik, arazili) ve üstünde giden 3B araba. İnternet ya da WebGL yoksa null döner; uygulama yedek görünüme geçer.
import { araba3bKur } from "./araba3b.js";

const MAPLIBRE = "https://unpkg.com/maplibre-gl@6.23.0/dist/maplibre-gl.mjs";
const MAPLIBRE_CSS = "https://unpkg.com/maplibre-gl@6.23.0/dist/maplibre-gl.css";
const STIL = "https://tiles.openfreemap.org/styles/liberty";
const ARAZI = "https://tiles.mapterhorn.com/tilejson.json";
const UYDU = "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2023_3857/default/g/{z}/{y}/{x}.jpg";
const TURKIYE = [[25.6, 35.8], [44.9, 42.2]];

// Tüketime göre çizgi rengi (kWh/100 km). Profil grafiği de aynı renkleri kullanır.
export const TUKETIM_RENK = [[-4, "#2f6690"], [12, "#2a9d5c"], [20, "#d99a00"], [28, "#c0392b"]];

const bekle = (ms, mesaj) => new Promise((_, red) => setTimeout(() => red(new Error(mesaj)), ms));

function yon([lon1, lat1], [lon2, lat2]) {
  const r = Math.PI / 180;
  const y = Math.sin((lon2 - lon1) * r) * Math.cos(lat2 * r);
  const x = Math.cos(lat1 * r) * Math.sin(lat2 * r) - Math.sin(lat1 * r) * Math.cos(lat2 * r) * Math.cos((lon2 - lon1) * r);
  return (Math.atan2(y, x) / r + 360) % 360;
}

const bos = { type: "FeatureCollection", features: [] };

// bosluk: fitBounds için panellerin kapladığı alan { top, bottom, left, right }
export async function haritaKur(kap, bosluk) {
  let ml;
  try {
    ml = await Promise.race([import(MAPLIBRE), bekle(8000, "Harita kütüphanesi yüklenemedi")]);
    if (!document.querySelector(`link[href="${MAPLIBRE_CSS}"]`)) {
      document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: MAPLIBRE_CSS }));
    }
  } catch (h) {
    console.warn(h.message);
    return null;
  }

  let map;
  try {
    map = new ml.Map({ container: kap, style: STIL, bounds: TURKIYE, fitBoundsOptions: { padding: bosluk() }, pitch: 40, maxPitch: 75, attributionControl: { compact: true } });
    // "load" ilk ekrandaki tüm karoları bekler, yavaş ağda çok uzun sürebilir; katman eklemek için stilin hazır olması yeter.
    if (!map.isStyleLoaded()) await Promise.race([new Promise((ok) => map.once("style.load", ok)), bekle(12000, "Harita stili yüklenemedi")]);
  } catch (h) {
    console.warn(h.message);
    map?.remove();
    return null;
  }

  map.addControl(new ml.NavigationControl({ visualizePitch: true }), "top-right");
  const ilkEtiket = map.getStyle().layers.find((l) => l.type === "symbol")?.id;

  // Uydu görüntüsü (Sentinel-2, EOX) ve gölgelendirme; etiketlerin altına.
  map.addSource("uydu", { type: "raster", tiles: [UYDU], tileSize: 256, maxzoom: 15, attribution: "Sentinel-2 cloudless 2023 © EOX (CC BY-NC-SA 4.0)" });
  map.addLayer({ id: "uydu", type: "raster", source: "uydu", layout: { visibility: "none" } }, ilkEtiket);
  map.addSource("golge", { type: "raster-dem", url: ARAZI });
  map.addLayer({ id: "golge", type: "hillshade", source: "golge", paint: { "hillshade-exaggeration": 0.45, "hillshade-shadow-color": "#3d4a42" } }, ilkEtiket);
  map.addSource("arazi", { type: "raster-dem", url: ARAZI });
  map.setTerrain({ source: "arazi", exaggeration: 1.6 });
  map.setSky?.({ "sky-color": "#bcd5ea", "horizon-color": "#e6eef3", "fog-color": "#e6eef3", "sky-horizon-blend": 0.6, "horizon-fog-blend": 0.7, "fog-ground-blend": 0.3 });

  map.addSource("rota", { type: "geojson", data: bos, lineMetrics: false });
  map.addLayer({ id: "rota-alt", type: "line", source: "rota", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#ffffff", "line-width": ["interpolate", ["linear"], ["zoom"], 5, 6, 10, 11] } });
  map.addLayer({
    id: "rota", type: "line", source: "rota", layout: { "line-cap": "round", "line-join": "round" },
    paint: { "line-width": ["interpolate", ["linear"], ["zoom"], 5, 3.5, 10, 7], "line-color": ["interpolate", ["linear"], ["get", "tuketim"], ...TUKETIM_RENK.flat()] },
  });
  map.addSource("istasyon", { type: "geojson", data: bos });
  map.addLayer({
    id: "istasyon", type: "circle", source: "istasyon",
    paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 4.5, 10, 8], "circle-stroke-width": 2, "circle-stroke-color": "#123d2b", "circle-color": ["case", ["get", "durdu"], "#2a9d5c", "#ffffff"] },
  });
  map.addSource("sehir", { type: "geojson", data: bos });
  map.addLayer({ id: "sehir", type: "circle", source: "sehir", paint: { "circle-radius": 7, "circle-color": "#123d2b", "circle-stroke-color": "#fff", "circle-stroke-width": 2.5 } });
  map.addLayer({
    id: "sehir-ad", type: "symbol", source: "sehir",
    layout: { "text-field": ["get", "ad"], "text-font": ["Noto Sans Bold"], "text-size": 14, "text-offset": [0, 1.2], "text-anchor": "top" },
    paint: { "text-color": "#123d2b", "text-halo-color": "#fff", "text-halo-width": 2 },
  });

  // İstasyon bilgisi: tıklayınca açılan kutu
  const kutu = new ml.Popup({ closeButton: false, offset: 10, maxWidth: "260px" });
  map.on("click", "istasyon", (e) => {
    const p = e.features[0].properties;
    kutu.setLngLat(e.features[0].geometry.coordinates).setHTML(`<strong>${p.ad}</strong><br>km ${p.km}<br>${p.karar}`).addTo(map);
  });
  map.on("mouseenter", "istasyon", () => { map.getCanvas().style.cursor = "pointer"; });
  map.on("mouseleave", "istasyon", () => { map.getCanvas().style.cursor = ""; });

  // Haritadan yer seçimi: boş bir noktaya tıklanınca uygulama bir seçim kutusu açar (istasyon tıklaması ayrıdır).
  // closeOnClick kapalı: açık kutu varken yeni bir noktaya tıklamak kutuyu kapatmak yerine taşır.
  const secimKutu = new ml.Popup({ closeButton: true, closeOnClick: false, offset: 8, maxWidth: "280px", className: "secimKutu" });

  // 3B araba; olmazsa düz işaretçi
  let araba3b = await araba3bKur(map, ml).catch((h) => { console.warn(h); return null; });
  let isaret = null;
  if (!araba3b) {
    const el = document.createElement("div");
    el.className = "araba2b";
    isaret = new ml.Marker({ element: el, rotationAlignment: "map", pitchAlignment: "map" }).setLngLat([35, 39]).addTo(map);
  }

  let sinir = null;
  return {
    tur: "harita",
    araba3b: !!araba3b,
    rotaCiz(rota, sim) {
      const o = rota.ornekler;
      const adim = o[1][2] - o[0][2];
      const ozellikler = sim.parcalar.map((p) => {
        const a = Math.floor(p.km0 / adim), b = Math.min(o.length - 1, Math.ceil(p.km1 / adim));
        return { type: "Feature", properties: { tuketim: p.tuketim }, geometry: { type: "LineString", coordinates: o.slice(a, b + 1).map((n) => [n[0], n[1]]) } };
      });
      map.getSource("rota").setData({ type: "FeatureCollection", features: ozellikler });
      const olaylar = new Map(sim.olaylar.filter((x) => x.tip === "istasyon").map((x) => [x.istasyon, x]));
      map.getSource("istasyon").setData({
        type: "FeatureCollection",
        features: rota.istasyonlar.map((s) => {
          const ol = olaylar.get(s);
          const karar = !ol ? "Araç buraya ulaşamadı." : ol.durdu ? `Şarj edildi: aciliyet ${Math.round(ol.karar.sonuc)}/100` : `Geçildi: aciliyet ${Math.round(ol.karar.sonuc)}/100`;
          return { type: "Feature", properties: { ad: s.ad, km: Math.round(s.km), durdu: !!ol?.durdu, karar }, geometry: { type: "Point", coordinates: s.konum } };
        }),
      });
      map.getSource("sehir").setData({
        type: "FeatureCollection",
        features: [[rota.bas, o[0]], [rota.bit, o.at(-1)]].map(([ad, n]) => ({ type: "Feature", properties: { ad }, geometry: { type: "Point", coordinates: [n[0], n[1]] } })),
      });
      const lon = o.map((n) => n[0]), lat = o.map((n) => n[1]);
      sinir = [[Math.min(...lon), Math.min(...lat)], [Math.max(...lon), Math.max(...lat)]];
    },
    tumRota() {
      if (sinir) map.fitBounds(sinir, { padding: bosluk(), pitch: 45, bearing: 0, duration: 1200, maxZoom: 10 });
    },
    arabaKonum(nokta, ileri) {
      const a = yon(nokta, ileri);
      if (araba3b) araba3b.konumla(nokta, a);
      else isaret.setLngLat(nokta).setRotation(a);
    },
    katman(ad) {
      map.setLayoutProperty("uydu", "visibility", ad === "uydu" ? "visible" : "none");
    },
    yenidenBoyutla() { map.resize(); },
    // Boş bir noktaya tıklanınca fn([boylam, enlem]) çağrılır; sürükleme tıklama sayılmaz.
    tikla(fn) {
      map.on("click", (e) => {
        if (map.queryRenderedFeatures(e.point, { layers: ["istasyon"] }).length) return;
        fn([e.lngLat.lng, e.lngLat.lat]);
      });
    },
    balonAc(konum, icerik) { secimKutu.setLngLat(konum).setDOMContent(icerik).addTo(map); },
    balonKapat() { secimKutu.remove(); },
  };
}
