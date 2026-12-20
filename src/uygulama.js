// Uygulamanın giriş noktası: ayarlar, simülasyon, harita ve animasyonu birbirine bağlar.
import { simuleEt } from "./simulasyon.js";
import { tuketim } from "./bulanik/tuketim.js";
import { sarj, SARJ_ESIGI } from "./bulanik/sarj.js";
import { haritaKur } from "./harita/harita.js";
import { yedekKur } from "./harita/yedek.js";
import { profilKur } from "./arayuz/profil.js";
import { cikarimHtml, sayi } from "./arayuz/cikarimPaneli.js";

const $ = (id) => document.getElementById(id);
const HIZLAR = { yavas: 2, normal: 6, hizli: 20 }; // animasyon: saniyede kaç km
const MOLA_MS = 1800; // şarj durağında animasyonun bekleme süresi

const durum = { rota: null, sim: null, km: 0, oynuyor: false, bekleme: 0, sonOlay: -1, sonParca: -1 };
let gorunum = null;

const profil = profilKur($("profil"), (km) => { konumaGit(km); });

function ayarlar() {
  return {
    sicaklik: Number($("sicaklik").value),
    baslangicSoc: Number($("soc").value),
    kapasite: Number($("kapasite").value),
  };
}

function saatYaz(s) {
  const dk = Math.round(s * 60);
  return `${Math.floor(dk / 60)} sa ${dk % 60} dk`;
}

// --- Konum yardımcıları ---
function noktaVeIleri(km) {
  const o = durum.rota.ornekler;
  const adim = o[1][2] - o[0][2];
  const i = Math.min(o.length - 2, Math.max(0, Math.floor(km / adim)));
  const t = Math.min(1, (km - o[i][2]) / adim);
  const nokta = [o[i][0] + (o[i + 1][0] - o[i][0]) * t, o[i][1] + (o[i + 1][1] - o[i][1]) * t];
  const j = Math.min(o.length - 1, i + 4);
  return { nokta, ileri: [o[j][0], o[j][1]], yukseklik: o[i][3] + (o[i + 1][3] - o[i][3]) * t };
}

function parcaIndeksi(km) {
  const p = durum.sim.parcalar;
  let i = Math.min(p.length - 1, Math.floor(km));
  while (i > 0 && p[i].km0 > km) i--;
  while (i < p.length - 1 && p[i].km1 <= km) i++;
  return i;
}

function bitisKm() {
  return durum.sim.ozet.kaldigiKm ?? durum.rota.uzunlukKm;
}

// --- Ekran güncelleme ---
function ozetiYaz() {
  const o = durum.sim.ozet;
  $("ozet").innerHTML = `
    <div><small>Sonuç</small><strong class="${o.vardi ? "" : "uyari"}">${o.vardi ? "Hedefe vardı" : `km ${sayi(o.kaldigiKm)}'de batarya bitti`}</strong></div>
    <div><small>Toplam süre</small><strong>${saatYaz(o.sureSaat)}</strong></div>
    <div><small>Şarj molası</small><strong>${o.sarjSayisi}</strong></div>
    <div><small>Ort. tüketim</small><strong>${sayi(o.ortalamaTuketim, 1)}</strong><span>kWh/100 km</span></div>
    <div><small>Varışta batarya</small><strong>%${sayi(o.kalanSoc)}</strong></div>
    <div><small>Şarj edilen</small><strong>${sayi(o.sarjKwh, 1)}</strong><span>kWh</span></div>`;
}

function anlikYaz(i) {
  const p = durum.sim.parcalar[i];
  const oran = (durum.km - p.km0) / (p.km1 - p.km0);
  const soc = p.socBas + (p.socSon - p.socBas) * Math.min(1, Math.max(0, oran));
  const { yukseklik } = noktaVeIleri(durum.km);
  $("anlik").innerHTML = `
    <div><small>Konum</small><strong>km ${sayi(durum.km)}</strong><span>/ ${sayi(durum.rota.uzunlukKm)}</span></div>
    <div><small>Batarya</small><strong>%${sayi(soc)}</strong></div>
    <div><small>Hız</small><strong>${p.hiz}</strong><span>km/sa</span></div>
    <div><small>Eğim</small><strong>%${sayi(p.egim, 1)}</strong></div>
    <div><small>Rakım</small><strong>${sayi(yukseklik)}</strong><span>m</span></div>
    <div><small>Tüketim</small><strong>${sayi(p.tuketim, 1)}</strong><span>kWh/100 km</span></div>`;

  if (i !== durum.sonParca) {
    durum.sonParca = i;
    const degerler = { hiz: p.hiz, sicaklik: ayarlar().sicaklik, egim: p.egim };
    $("tuketimAdimlari").innerHTML = cikarimHtml(tuketim, degerler, tuketim.cikarim(degerler), 3);
  }
}

function kararYaz(olay) {
  const kutu = $("sarjAdimlari");
  if (!olay) {
    kutu.innerHTML = `<p class="kucuk">Araç bir şarj istasyonuna geldiğinde karar burada gösterilir.</p>`;
    return;
  }
  const yuzde = Math.round(olay.karar.sonuc);
  kutu.innerHTML = `
    <p class="istasyonAd">${olay.istasyon.ad} <span>km ${sayi(olay.km)}</span></p>
    <div class="aciliyet" aria-label="Şarj aciliyeti ${yuzde}/100">
      <div class="dolgu" style="width:${yuzde}%"></div><div class="esik" style="left:${SARJ_ESIGI}%"></div>
    </div>
    <p class="karar ${olay.durdu ? "durdu" : ""}">Aciliyet ${yuzde}/100 → ${olay.durdu ? `şarj et (%${sayi(olay.socOnce)} → %${sayi(olay.socSonra)}, ${Math.round(olay.sureSaat * 60)} dk)` : "devam et"}</p>
    <p class="kucuk">Sıradaki ${olay.sonrakiKm >= durum.rota.uzunlukKm - 0.01 ? "durak hedef" : "istasyon"}: ${sayi(olay.girdi.mesafe)} km ileride. Yol zorluğu, o aralık için 1. sistemin tahmin ettiği ortalama tüketimdir. Eşik: ${SARJ_ESIGI}.</p>
    ${cikarimHtml(sarj, olay.girdi, olay.karar, 3)}`;
}

function cerceve(km) {
  durum.km = km;
  const { nokta, ileri } = noktaVeIleri(km);
  gorunum.arabaKonum(nokta, ileri, $("takip").checked && durum.oynuyor);
  profil.imlec(km);
  anlikYaz(parcaIndeksi(km));
  // Geçilen son istasyon kararı
  const ist = durum.sim.olaylar.filter((o) => o.tip === "istasyon");
  let son = -1;
  ist.forEach((o, i) => { if (o.km <= km) son = i; });
  if (son !== durum.sonOlay) {
    durum.sonOlay = son;
    kararYaz(ist[son]);
    return ist[son];
  }
  return null;
}

function konumaGit(km) {
  durum.sonOlay = -2;
  durum.bekleme = 0;
  cerceve(Math.min(km, bitisKm()));
}

// --- Animasyon ---
let oncekiZaman = null;
function dongu(zaman) {
  if (!durum.oynuyor) { oncekiZaman = null; return; }
  const dt = oncekiZaman === null ? 0 : (zaman - oncekiZaman) / 1000;
  oncekiZaman = zaman;
  if (durum.bekleme > 0) {
    durum.bekleme -= dt * 1000;
  } else {
    const yeniKm = Math.min(bitisKm(), durum.km + dt * HIZLAR[$("hizSecimi").value]);
    const olay = cerceve(yeniKm);
    if (olay?.durdu) durum.bekleme = MOLA_MS;
    if (yeniKm >= bitisKm()) { oynatDurdur(false); return; }
  }
  requestAnimationFrame(dongu);
}

function oynatDurdur(oyna = !durum.oynuyor) {
  if (oyna && durum.km >= bitisKm()) konumaGit(0);
  durum.oynuyor = oyna;
  $("oynat").textContent = oyna ? "Duraklat" : "Oynat";
  if (oyna) requestAnimationFrame(dongu);
  else if (!$("takip").checked) gorunum.tumRota();
}

// --- Rota ve ayarlar ---
function yenidenHesapla() {
  durum.sim = simuleEt(durum.rota, ayarlar());
  durum.sonParca = -1;
  gorunum.rotaCiz(durum.rota, durum.sim);
  profil.ayarla(durum.rota, durum.sim);
  ozetiYaz();
  konumaGit(Math.min(durum.km, bitisKm()));
}

async function rotaYukle(id) {
  oynatDurdur(false);
  durum.rota = await (await fetch(`data/rotalar/${id}.json`)).json();
  durum.km = 0;
  $("rotaAciklama").textContent = `${durum.rota.aciklama} ${sayi(durum.rota.uzunlukKm)} km, ${durum.rota.istasyonlar.length} şarj istasyonu.`;
  yenidenHesapla();
  gorunum.tumRota();
}

async function basla() {
  // Adres çubuğuna ?yedek eklenirse harita hiç denenmez (internetsiz sunum provası için).
  const yedekIstendi = new URLSearchParams(location.search).has("yedek");
  gorunum = (!yedekIstendi && (await haritaKur($("harita")))) || yedekKur($("harita"));
  document.body.classList.toggle("yedekGorunum", gorunum.tur === "yedek");

  const liste = await (await fetch("data/rotalar/index.json")).json();
  $("rota").innerHTML = liste.map((r) => `<option value="${r.id}">${r.ad} (${sayi(r.uzunlukKm)} km)</option>`).join("");
  $("rota").addEventListener("change", (e) => rotaYukle(e.target.value));

  document.querySelectorAll("[data-sicaklik]").forEach((d) => d.addEventListener("click", () => {
    $("sicaklik").value = d.dataset.sicaklik;
    document.querySelectorAll("[data-sicaklik]").forEach((x) => x.setAttribute("aria-pressed", x === d));
    yenidenHesapla();
  }));
  $("sicaklik").addEventListener("change", () => {
    document.querySelectorAll("[data-sicaklik]").forEach((x) => x.setAttribute("aria-pressed", x.dataset.sicaklik === $("sicaklik").value));
    yenidenHesapla();
  });
  $("soc").addEventListener("input", () => { $("socDeger").textContent = `%${$("soc").value}`; });
  $("soc").addEventListener("change", yenidenHesapla);
  $("kapasite").addEventListener("change", yenidenHesapla);
  $("oynat").addEventListener("click", () => oynatDurdur());
  $("basaSar").addEventListener("click", () => { oynatDurdur(false); konumaGit(0); gorunum.tumRota(); });
  $("takip").addEventListener("change", () => { if (!$("takip").checked) gorunum.tumRota(); });

  await rotaYukle(liste[0].id);
}

basla().catch((h) => {
  console.error(h);
  $("hata").textContent = `Uygulama başlatılamadı: ${h.message}. Sayfayı bir yerel sunucu üzerinden açtığınızdan emin olun (README).`;
  $("hata").hidden = false;
});
