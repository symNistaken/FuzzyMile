// Sunum: grafikler uygulamanın kendi bulanık motoru ve çizim koduyla üretilir; sayılar uygulamayla aynıdır.
import { tuketim } from "../src/bulanik/tuketim.js";
import { sarj, SARJ_ESIGI } from "../src/bulanik/sarj.js";
import { uyelikGrafigi, cikisGrafigi } from "../src/arayuz/grafik.js";

const sayi = (x, b = 1) => Number(x).toLocaleString("tr-TR", { minimumFractionDigits: b, maximumFractionDigits: b });
const yer = (ad) => document.querySelector(`[data-grafik="${ad}"]`);
const baslikli = (g, svg) => `<figure><figcaption>${g.ad} <small>(${g.birim})</small></figcaption>${svg}</figure>`;

// 1. sistem: girdi kümeleri ve çıkış kümeleri
yer("tuketim-girdiler").innerHTML = [...tuketim.girdiler, tuketim.cikis].map((g) => baslikli(g, uyelikGrafigi(g, null))).join("");

// 1. sistem örneği
const t = tuketim.cikarim({ hiz: 70, sicaklik: 10, egim: 0 });
yer("tuketim-ornek").innerHTML = cikisGrafigi(tuketim, t);
document.querySelector('[data-sonuc="tuketim-ornek"]').textContent = `Ağırlık merkezi: ${sayi(t.sonuc, 2)} kWh/100 km`;

// 2. sistem: girdi kümeleri
yer("sarj-girdiler").innerHTML = sarj.girdiler.map((g) => baslikli(g, uyelikGrafigi(g, null))).join("");

// 2. sistem örneği ve varyasyonlar
const ornek = { batarya: 41, mesafe: 50, zorluk: 16.5 };
const s = sarj.cikarim(ornek);
yer("sarj-ornek").innerHTML = cikisGrafigi(sarj, s);
document.querySelector('[data-sonuc="sarj-ornek"]').textContent =
  `Aciliyet ${sayi(s.sonuc)} ${s.sonuc >= SARJ_ESIGI ? "≥" : "<"} ${SARJ_ESIGI} → ${s.sonuc >= SARJ_ESIGI ? "şarj et" : "devam et"}`;
const varyasyonlar = [
  ["Örnek", {}],
  ["Batarya %35", { batarya: 35 }],
  ["İstasyon 80 km", { mesafe: 80 }],
  ["Yol zorluğu 22", { zorluk: 22 }],
  ["İstasyon 20 km", { mesafe: 20 }],
  ["Batarya %70", { batarya: 70 }],
];
document.querySelector('[data-tablo="sarj-varyasyon"]').innerHTML =
  `<tr><th>Durum</th><th>Aciliyet</th><th>Karar</th></tr>` +
  varyasyonlar.map(([ad, d]) => {
    const a = sarj.cikarim({ ...ornek, ...d }).sonuc;
    const sarjEt = a >= SARJ_ESIGI;
    return `<tr${sarjEt ? ' class="sarjEt"' : ""}><td>${ad}</td><td>${sayi(a)}</td><td>${sarjEt ? "şarj et" : "devam"}</td></tr>`;
  }).join("");

// Gezinme: ok tuşları, boşluk, Page Up/Down, tıklama; adres çubuğunda #slayt numarası
const slaytlar = [...document.querySelectorAll(".slayt")];
let sira = Math.min(slaytlar.length - 1, Math.max(0, Number(location.hash.slice(1)) - 1 || 0));
function goster(i) {
  sira = Math.min(slaytlar.length - 1, Math.max(0, i));
  slaytlar.forEach((el, j) => el.classList.toggle("aktif", j === sira));
  document.getElementById("sayac").textContent = `${sira + 1} / ${slaytlar.length}`;
  history.replaceState(null, "", `#${sira + 1}`);
}
document.addEventListener("keydown", (e) => {
  if (["ArrowRight", "PageDown", " ", "Enter"].includes(e.key)) { e.preventDefault(); goster(sira + 1); }
  else if (["ArrowLeft", "PageUp", "Backspace"].includes(e.key)) { e.preventDefault(); goster(sira - 1); }
  else if (e.key === "Home") goster(0);
  else if (e.key === "End") goster(slaytlar.length - 1);
  else if (e.key === "f") document.documentElement.requestFullscreen?.();
});
document.getElementById("ileri").addEventListener("click", () => goster(sira + 1));
document.getElementById("geri").addEventListener("click", () => goster(sira - 1));
window.addEventListener("hashchange", () => goster(Number(location.hash.slice(1)) - 1 || 0));
goster(sira);
