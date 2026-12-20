// Uygulamanın giriş noktası: şehir seçimi, simülasyon, harita, animasyon ve paneller.
import { simuleEt } from "./simulasyon.js";
import { tuketim } from "./bulanik/tuketim.js";
import { sarj, SARJ_ESIGI } from "./bulanik/sarj.js";
import { rotaKaynagiKur } from "./rota/rotaKaynagi.js";
import { saglikKontrolu, yerAra } from "./rota/yerArama.js";
import { haritaKur } from "./harita/harita.js";
import { yedekKur } from "./harita/yedek.js";
import { profilKur } from "./arayuz/profil.js";
import { cikarimHtml, sayi } from "./arayuz/cikarimPaneli.js";

const $ = (id) => document.getElementById(id);
const HIZLAR = { yavas: 5, normal: 15, hizli: 40 }; // animasyon: saniyede kaç km
const MOLA_MS = 1800; // şarj durağında animasyonun bekleme süresi
const MEVSIMLER = [["Kış", -2], ["Bahar", 15], ["Yaz", 28]];
const SAGLIK_ARALIK_MS = 60000; // arama, rota ve yükseklik servislerinin canlı kontrol aralığı
const YOLA_UZAK_KM = 3;         // seçilen nokta yola bundan uzaksa kullanıcı uyarılır

const durum = { rota: null, sim: null, km: 0, oynuyor: false, bekleme: 0, sonOlay: -1, sonParca: -1, istek: 0 };
let gorunum = null, kaynak = null;

const profil = profilKur($("profil"), (km) => konumaGit(km));

// Haritada rota çerçevelenirken panellerin kapladığı alan
function bosluk() {
  const st = getComputedStyle(document.documentElement);
  const px = (ad) => parseFloat(st.getPropertyValue(ad));
  const sagAcik = !document.body.classList.contains("sagKapali");
  let left = px("--sol") + 50, right = sagAcik ? px("--sag") + 90 : 70;
  const top = 70, bottom = px("--alt") + 50;
  // Dar ekranda boşluklar haritadan büyük olursa MapLibre çerçeveleyemez: rotaya en az 300 px bırak.
  const fazla = left + right + 300 - innerWidth;
  if (fazla > 0) { const k = Math.max(0, 1 - fazla / (left + right)); left *= k; right *= k; }
  return { top, left, right, bottom: Math.min(bottom, Math.max(0, innerHeight - top - 200)) };
}

function ayarlar() {
  return { sicaklik: Number($("sicaklik").value), baslangicSoc: Number($("soc").value), kapasite: Number($("kapasite").value) };
}

const saatYaz = (s) => { const dk = Math.round(s * 60); return `${Math.floor(dk / 60)} sa ${dk % 60} dk`; };

// --- Konum yardımcıları ---
function noktaVeIleri(km) {
  const o = durum.rota.ornekler;
  const adim = o[1][2] - o[0][2];
  const i = Math.min(o.length - 2, Math.max(0, Math.floor(km / adim)));
  const t = Math.min(1, Math.max(0, (km - o[i][2]) / adim));
  const nokta = [o[i][0] + (o[i + 1][0] - o[i][0]) * t, o[i][1] + (o[i + 1][1] - o[i][1]) * t];
  const j = Math.min(o.length - 1, i + 2);
  const ileri = j > i ? [o[j][0], o[j][1]] : [o[i + 1][0], o[i + 1][1]];
  return { nokta, ileri, yukseklik: o[i][3] + (o[i + 1][3] - o[i][3]) * t };
}

function parcaIndeksi(km) {
  const p = durum.sim.parcalar;
  let i = Math.min(p.length - 1, Math.max(0, Math.floor(km)));
  while (i > 0 && p[i].km0 > km) i--;
  while (i < p.length - 1 && p[i].km1 <= km) i++;
  return i;
}

const bitisKm = () => durum.sim.ozet.kaldigiKm ?? durum.rota.uzunlukKm;

// --- Paneller ---
function ozetiYaz() {
  const o = durum.sim.ozet;
  $("ozet").innerHTML = `
    <div><small>Sonuç</small><strong class="${o.vardi ? "" : "uyari"}">${o.vardi ? "Hedefe vardı" : `km ${sayi(o.kaldigiKm)}'de batarya bitti`}</strong></div>
    <div><small>Mesafe</small><strong>${sayi(durum.rota.uzunlukKm)}</strong><span>km</span></div>
    <div><small>Toplam süre</small><strong>${saatYaz(o.sureSaat)}</strong></div>
    <div><small>Şarj molası</small><strong>${o.sarjSayisi}</strong><span>/ ${durum.rota.istasyonlar.length} istasyon</span></div>
    <div><small>Ort. tüketim</small><strong>${sayi(o.ortalamaTuketim, 1)}</strong><span>kWh/100 km</span></div>
    <div><small>Varışta batarya</small><strong>%${sayi(o.kalanSoc)}</strong></div>`;

  // Aynı rota ve araç, üç mevsimde
  const a = ayarlar();
  const satirlar = MEVSIMLER.map(([ad, s]) => {
    const z = simuleEt(durum.rota, { ...a, sicaklik: s }).ozet;
    return `<tr class="${s === a.sicaklik ? "secili" : ""}"><td>${ad} (${s} °C)</td><td>${sayi(z.ortalamaTuketim, 1)}</td><td>${z.sarjSayisi}</td><td>${z.vardi ? saatYaz(z.sureSaat) : "varamadı"}</td></tr>`;
  }).join("");
  $("mevsimler").innerHTML = `<tr><th>Mevsim</th><th>kWh/100</th><th>Mola</th><th>Süre</th></tr>${satirlar}`;
}

function anlikYaz(i) {
  const p = durum.sim.parcalar[i];
  const oran = Math.min(1, Math.max(0, (durum.km - p.km0) / (p.km1 - p.km0)));
  const soc = p.socBas + (p.socSon - p.socBas) * oran;
  const { yukseklik } = noktaVeIleri(durum.km);
  $("anlik").innerHTML = `
    <div><small>Konum</small><strong>${sayi(durum.km)} <span>/ ${sayi(durum.rota.uzunlukKm)} km</span></strong></div>
    <div><small>Batarya</small><strong>%${sayi(soc)}</strong></div>
    <div><small>Hız</small><strong>${p.hiz} <span>km/sa</span></strong></div>
    <div><small>Eğim</small><strong>%${sayi(p.egim, 1)}</strong></div>
    <div><small>Rakım</small><strong>${sayi(yukseklik)} <span>m</span></strong></div>
    <div><small>Tüketim</small><strong>${sayi(p.tuketim, 1)} <span>kWh/100 km</span></strong></div>`;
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
    <div class="aciliyet" aria-label="Şarj aciliyeti ${yuzde}/100"><div class="dolgu" style="width:${yuzde}%"></div><div class="esik" style="left:${SARJ_ESIGI}%"></div></div>
    <p class="karar ${olay.durdu ? "durdu" : ""}">Aciliyet ${yuzde}/100 → ${olay.durdu ? `şarj et (%${sayi(olay.socOnce)} → %${sayi(olay.socSonra)}, ${Math.round(olay.sureSaat * 60)} dk)` : "devam et"}</p>
    <p class="kucuk">Sıradaki ${olay.sonrakiKm >= durum.rota.uzunlukKm - 0.01 ? "durak hedef" : "istasyon"}: ${sayi(olay.girdi.mesafe)} km ileride. Eşik: ${SARJ_ESIGI}.</p>
    ${cikarimHtml(sarj, olay.girdi, olay.karar, 3)}`;
}

function cerceve(km) {
  durum.km = km;
  const { nokta, ileri } = noktaVeIleri(km);
  gorunum.arabaKonum(nokta, ileri);
  profil.imlec(km);
  anlikYaz(parcaIndeksi(km));
  const ist = durum.sim.olaylar.filter((o) => o.tip === "istasyon");
  let son = -1;
  ist.forEach((o, i) => { if (o.km <= km) son = i; });
  if (son !== durum.sonOlay) {
    durum.sonOlay = son;
    kararYaz(ist[son]);
    if (son >= 0) sekmeSec("sarj");
    return ist[son];
  }
  return null;
}

function konumaGit(km) {
  if (!durum.rota) return;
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
  if (durum.bekleme > 0) durum.bekleme -= dt * 1000;
  else {
    const yeniKm = Math.min(bitisKm(), durum.km + dt * HIZLAR[$("hizSecimi").value]);
    const olay = cerceve(yeniKm);
    if (olay?.durdu) durum.bekleme = MOLA_MS;
    if (yeniKm >= bitisKm()) { oynatDurdur(false); return; }
  }
  requestAnimationFrame(dongu);
}

function oynatDurdur(oyna = !durum.oynuyor) {
  if (!durum.rota) return;
  if (oyna && durum.km >= bitisKm()) konumaGit(0);
  durum.oynuyor = oyna;
  $("oynat").textContent = oyna ? "Duraklat" : "Oynat";
  if (oyna) { sekmeSec("tuketim"); requestAnimationFrame(dongu); }
}

// --- Rota ve ayarlar ---
function yenidenHesapla() {
  if (!durum.rota) return;
  durum.sim = simuleEt(durum.rota, ayarlar());
  durum.sonParca = -1;
  gorunum.rotaCiz(durum.rota, durum.sim);
  profil.ayarla(durum.rota, durum.sim);
  ozetiYaz();
  konumaGit(Math.min(durum.km, bitisKm()));
}

function durumYaz(metin, tur = "") {
  $("rotaDurum").textContent = metin;
  $("rotaDurum").className = `kucuk durum ${tur}`;
}

async function rotaYukle() {
  const a = kaynak.yerler.get($("bas").value), b = kaynak.yerler.get($("bit").value);
  oynatDurdur(false);
  if (a.konum[0] === b.konum[0] && a.konum[1] === b.konum[1]) { durumYaz("Başlangıç ve varış farklı olmalı.", "hata"); return; }
  const istek = ++durum.istek;
  durumYaz(kaynak.hazirMi(a, b) ? "Hazır rota yükleniyor…" : "Rota canlı hesaplanıyor…", "yukleniyor");
  try {
    const rota = await kaynak.getir(a, b, (m) => { if (istek === durum.istek) durumYaz(`${m}…`, "yukleniyor"); });
    if (istek !== durum.istek) return; // bu arada başka bir rota seçildi
    durum.rota = rota;
    durum.km = 0;
    const uyari = rota.yolaUzaklikKm > YOLA_UZAK_KM ? ` Seçilen nokta yola ${sayi(rota.yolaUzaklikKm, 1)} km uzak; rota en yakın yoldan başlar/biter.` : "";
    durumYaz(`${rota.kaynak === "hazir" ? "Hazır rota" : "Canlı hesaplandı"}: ${sayi(rota.uzunlukKm)} km, ${rota.istasyonlar.length} şarj istasyonu.${uyari}`);
    yenidenHesapla();
    gorunum.tumRota();
  } catch (h) {
    if (istek !== durum.istek) return;
    console.error(h);
    durumYaz(navigator.onLine ? `Rota hesaplanamadı: ${h.message}` : "Bu şehir çifti için hazır rota yok; canlı hesaplama internet ister.", "hata");
    saglikGuncelle(); // servis düştüyse arama kutusunu hemen kapat
  }
}

// --- Serbest konum: servis sağlığı ve yer arama ---
async function saglikGuncelle() {
  const { serbestKonum } = await saglikKontrolu();
  $("aramaKutusu").hidden = !serbestKonum;
  $("aramaKapali").hidden = serbestKonum;
  // Aranan yerler canlı rota ister: servisler kapalıyken seçilemez (zaten seçili olan, görünür kalır).
  document.querySelectorAll(".ozelYer option").forEach((o) => { o.disabled = !serbestKonum; });
}

function aramaDurumYaz(metin, tur = "") {
  $("aramaDurum").textContent = metin;
  $("aramaDurum").className = `kucuk durum ${tur}`;
}

function yerSec(hedef, yer) {
  const anahtar = kaynak.yerEkle(yer.ad, yer.konum);
  for (const id of ["bas", "bit"]) {
    const grup = document.querySelector(`#${id} .ozelYer`);
    if (![...grup.children].some((o) => o.value === anahtar)) grup.append(new Option(yer.ad, anahtar));
    grup.querySelectorAll("option").forEach((o) => { o.disabled = false; });
  }
  ozelGrupGoster();
  $(hedef).value = anahtar;
  rotaYukle();
}

function ozelGrupGoster() {
  document.querySelectorAll(".ozelYer").forEach((g) => { g.hidden = g.children.length === 0; });
}

function sonuclariGoster(liste) {
  const ul = $("aramaSonuc");
  ul.replaceChildren();
  for (const yer of liste) {
    const ad = Object.assign(document.createElement("strong"), { textContent: yer.ad });
    const ayrinti = Object.assign(document.createElement("small"), { textContent: yer.ayrinti, title: yer.ayrinti });
    const secim = Object.assign(document.createElement("div"), { className: "secim" });
    for (const [etiket, hedef] of [["Nereden", "bas"], ["Nereye", "bit"]]) {
      const dugme = Object.assign(document.createElement("button"), { type: "button", textContent: etiket });
      dugme.addEventListener("click", () => yerSec(hedef, yer));
      secim.append(dugme);
    }
    const satir = document.createElement("li");
    satir.append(ad, ayrinti, secim);
    ul.append(satir);
  }
}

async function aramaYap(olay) {
  olay.preventDefault();
  $("aramaDugme").disabled = true;
  aramaDurumYaz("Aranıyor…", "yukleniyor");
  try {
    const liste = await yerAra($("aramaMetin").value);
    sonuclariGoster(liste);
    aramaDurumYaz(liste.length ? "Sonuçtan başlangıç ya da varışı seçin." : "Sonuç bulunamadı.");
  } catch (h) {
    $("aramaSonuc").replaceChildren();
    aramaDurumYaz(h.message, "hata");
    saglikGuncelle();
  } finally {
    $("aramaDugme").disabled = false;
  }
}

function sekmeSec(ad) {
  document.querySelectorAll("[data-sekme]").forEach((b) => b.setAttribute("aria-selected", b.dataset.sekme === ad));
  document.querySelectorAll("[data-icerik]").forEach((d) => { d.hidden = d.dataset.icerik !== ad; });
}

async function basla() {
  kaynak = await rotaKaynagiKur();
  for (const id of ["bas", "bit"]) {
    const ozel = Object.assign(document.createElement("optgroup"), { className: "ozelYer", label: "Aranan yerler", hidden: true });
    $(id).replaceChildren(ozel, ...kaynak.iller.map((i) => new Option(i.il, i.il)));
  }
  $("bas").value = "İstanbul";
  $("bit").value = "Ankara";
  $("aramaKutusu").addEventListener("submit", aramaYap);
  saglikGuncelle();
  setInterval(saglikGuncelle, SAGLIK_ARALIK_MS);
  addEventListener("online", saglikGuncelle);
  addEventListener("offline", saglikGuncelle);

  const yedekIstendi = new URLSearchParams(location.search).has("yedek"); // internetsiz sunum provası için
  gorunum = (!yedekIstendi && (await haritaKur($("harita"), bosluk))) || yedekKur($("harita"), kaynak.iller);
  document.body.classList.toggle("yedekGorunum", gorunum.tur === "yedek");

  $("bas").addEventListener("change", rotaYukle);
  $("bit").addEventListener("change", rotaYukle);
  $("degistir").addEventListener("click", () => { [$("bas").value, $("bit").value] = [$("bit").value, $("bas").value]; rotaYukle(); });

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

  document.querySelectorAll("[data-sekme]").forEach((b) => b.addEventListener("click", () => sekmeSec(b.dataset.sekme)));
  const sagPanel = (acik) => {
    document.body.classList.toggle("sagKapali", !acik);
    $("bulanik").hidden = !acik;
    $("bulanikAc").hidden = acik;
  };
  $("bulanikKapat").addEventListener("click", () => sagPanel(false));
  $("bulanikAc").addEventListener("click", () => sagPanel(true));

  document.querySelectorAll("[data-katman]").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("[data-katman]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    gorunum.katman(b.dataset.katman);
  }));
  if (gorunum.tur === "yedek") document.querySelector(".katmanlar").hidden = true;

  await rotaYukle();
}

basla().catch((h) => {
  console.error(h);
  $("hata").textContent = `Uygulama başlatılamadı: ${h.message}. Sayfayı bir yerel sunucu üzerinden açtığınızdan emin olun (README).`;
  $("hata").hidden = false;
});
