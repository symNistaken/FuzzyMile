// Telefonda alt sayfa: üç yükseklik (küçük, orta, büyük), tutamaçla sürükleme ve bölüm sekmeleri.
// Masaüstünde sayfa kartlara dağılır (CSS), bu modül hiçbir şey yapmaz.
const sayfa = document.querySelector(".sayfa");
const telefon = matchMedia("(max-width: 800px)");

const SIRA = ["kucuk", "orta", "buyuk"];
const KUCUK_PX = 128;       // tutamaç ve sekmeler görünür
const ORAN = { orta: 0.5, buyuk: 0.88 };
const SURUKLEME_ESIGI_PX = 6; // bundan az hareket tıklama sayılır

const aramaAlti = () => Math.ceil(document.querySelector(".arama").getBoundingClientRect().bottom) + 8;
const yukseklik = (boy) => {
  if (boy === "kucuk") return KUCUK_PX;
  const px = Math.round(innerHeight * ORAN[boy]);
  return boy === "buyuk" ? Math.min(px, innerHeight - aramaAlti()) : px; // büyük sayfa arama kartını örtmez
};

function uygula(boy, bildir = true) {
  sayfa.dataset.boy = boy;
  document.documentElement.dataset.sayfaBoy = boy; // Harita/Uydu düğmeleri büyük sayfada gizlenir
  const px = telefon.matches ? yukseklik(boy) : null;
  sayfa.style.setProperty("--sayfa-yuk", px ? `${px}px` : "");
  // Harita rotayı sayfanın üstünde çerçeveler: yükseklik CSS'e px olarak bildirilir.
  if (px) document.documentElement.style.setProperty("--harita-alt", `${px + 12}px`);
  else document.documentElement.style.removeProperty("--harita-alt");
  if (bildir) window.dispatchEvent(new CustomEvent("sayfaboyut")); // harita rotayı yeniden çerçeveler
}

function enYakin(px) {
  return SIRA.reduce((en, boy) => (Math.abs(yukseklik(boy) - px) < Math.abs(yukseklik(en) - px) ? boy : en));
}

function surukle(ust) {
  let baslangicY = 0, baslangicPx = 0, hareket = 0, aktif = false;

  ust.addEventListener("pointerdown", (e) => {
    if (!telefon.matches || e.target.closest("[role=tab]")) return;
    aktif = true;
    hareket = 0;
    baslangicY = e.clientY;
    baslangicPx = sayfa.getBoundingClientRect().height;
    ust.setPointerCapture(e.pointerId);
    sayfa.classList.add("surukleniyor");
  });
  ust.addEventListener("pointermove", (e) => {
    if (!aktif) return;
    const fark = baslangicY - e.clientY;
    hareket = Math.max(hareket, Math.abs(fark));
    const px = Math.min(yukseklik("buyuk"), Math.max(KUCUK_PX, baslangicPx + fark));
    sayfa.style.setProperty("--sayfa-yuk", `${px}px`);
  });
  const bitir = () => {
    if (!aktif) return;
    aktif = false;
    sayfa.classList.remove("surukleniyor");
    if (hareket < SURUKLEME_ESIGI_PX) {
      // Tıklama: bir sonraki yüksekliğe geç (küçük, orta, büyük, tekrar küçük)
      uygula(SIRA[(SIRA.indexOf(sayfa.dataset.boy) + 1) % SIRA.length]);
    } else {
      uygula(enYakin(sayfa.getBoundingClientRect().height));
    }
  };
  ust.addEventListener("pointerup", bitir);
  ust.addEventListener("pointercancel", bitir);
}

function sekmeler() {
  const dugmeler = [...sayfa.querySelectorAll("[data-sayfa-sekme]")];
  for (const d of dugmeler) {
    d.addEventListener("click", () => {
      sayfa.dataset.aktif = d.dataset.sayfaSekme;
      for (const x of dugmeler) x.setAttribute("aria-selected", String(x === d));
      if (sayfa.dataset.boy === "kucuk") uygula("orta"); // kapalıyken sekmeye basınca açılır
    });
  }
}

if (sayfa) {
  surukle(sayfa.querySelector(".sayfaUst"));
  sekmeler();
  telefon.addEventListener("change", () => uygula(sayfa.dataset.boy));
  addEventListener("resize", () => uygula(sayfa.dataset.boy, false));
  uygula(sayfa.dataset.boy, false);
}

// Masaüstünde alttaki grafik küçültülebilir: yalnızca oynatıcı şeridi kalır, harita alanı genişler.
// Tutamaç tıklanınca değişir; aşağı sürüklenince küçülür, yukarı sürüklenince büyür.
const altDugme = document.getElementById("altKucult");
if (altDugme) {
  const ESIK_PX = 12;
  let baslangicY = null;
  let surukledi = false;

  const kucult = (kucuk) => {
    document.documentElement.classList.toggle("altKucuk", kucuk);
    altDugme.setAttribute("aria-expanded", String(!kucuk));
    const ad = kucuk ? "Grafiği büyüt" : "Grafiği küçült";
    altDugme.title = ad;
    altDugme.setAttribute("aria-label", ad);
    window.dispatchEvent(new CustomEvent("sayfaboyut")); // harita rotayı yeniden çerçeveler
  };

  altDugme.addEventListener("pointerdown", (e) => { baslangicY = e.clientY; surukledi = false; altDugme.setPointerCapture(e.pointerId); });
  altDugme.addEventListener("pointerup", (e) => {
    if (baslangicY === null) return;
    const fark = e.clientY - baslangicY;
    baslangicY = null;
    if (Math.abs(fark) < ESIK_PX) return; // tıklama: click olayı halleder
    surukledi = true;
    kucult(fark > 0);
  });
  altDugme.addEventListener("pointercancel", () => { baslangicY = null; });
  altDugme.addEventListener("click", () => {
    if (surukledi) { surukledi = false; return; }
    kucult(!document.documentElement.classList.contains("altKucuk"));
  });
}
