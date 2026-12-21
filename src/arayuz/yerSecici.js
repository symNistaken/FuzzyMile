// Yazdıkça öneri çıkaran yer seçici (combobox). Öneriler: il merkezleri (anında, internetsiz) ve
// servisler sağlıklıysa OpenStreetMap araması (Photon, kısa bir bekleyişten sonra).
import {
  anlikKonum, anlikKonumDestekleniyor, anlikOneriGoster, anlikOnerisi,
  ilOner, koordinatOnerisi, sadelestir, yerAra,
} from "../rota/yerArama.js";

const BEKLEME_MS = 350;   // yazmayı bırakınca servise sormadan önce beklenen süre
const EN_AZ_HARF = 3;     // servise sormak için gereken en az karakter

// girdi: <input>, liste: <ul>, iller: iller.json, uzakAktif(): servisler sağlıklı mı,
// secildi(yer): kullanıcı bir öneri seçince, hata(): servis hata verince.
// Kutuya yazılan metin: Google Haritalar gibi tam etiket ("Çağlar Sokak, Velibaba, Pendik, İstanbul"); yoksa kısa ad.
const yazi = (yer) => yer.etiket ?? yer.ad;

export function yerSeciciKur({ girdi, liste, iller, uzakAktif, secildi, hata = () => {} }) {
  let secili = null;
  let oneriler = [];
  let aktif = -1;
  let durumMetni = "";
  let istek = 0;
  let zamanlayici = null;
  let kontrol = null;
  let konumAliniyor = false; // izin penceresi odağı çalar; bu sırada liste kapanmasın

  const acikMi = () => !liste.hidden;

  function ciz() {
    const satirlar = oneriler.map((o, i) => {
      const ad = Object.assign(document.createElement("strong"), { textContent: o.ad });
      const ayrinti = Object.assign(document.createElement("small"), { textContent: o.ayrinti });
      const li = document.createElement("li");
      li.id = `${liste.id}-${i}`;
      li.setAttribute("role", "option");
      if (o.anlik) li.className = "anlik";
      li.setAttribute("aria-selected", String(i === aktif));
      li.dataset.sira = i;
      li.append(ad, ayrinti);
      return li;
    });
    if (durumMetni) {
      const li = Object.assign(document.createElement("li"), { className: "durum", textContent: durumMetni });
      li.setAttribute("role", "presentation");
      satirlar.push(li);
    }
    liste.replaceChildren(...satirlar);
    liste.hidden = satirlar.length === 0;
    girdi.setAttribute("aria-expanded", String(!liste.hidden));
    if (aktif >= 0) girdi.setAttribute("aria-activedescendant", `${liste.id}-${aktif}`);
    else girdi.removeAttribute("aria-activedescendant");
  }

  function kapat() {
    ++istek; // bekleyen uzak aramanın sonucu artık gösterilmez
    clearTimeout(zamanlayici);
    kontrol?.abort();
    oneriler = [];
    aktif = -1;
    durumMetni = "";
    ciz();
  }

  // Tarayıcıdan anlık konumu ister; izin penceresi açılırsa liste açık kalır.
  async function anlikSec() {
    konumAliniyor = true;
    ++istek;
    oneriler = [];
    aktif = -1;
    durumMetni = "Konum alınıyor…";
    ciz();
    try {
      const yer = await anlikKonum();
      konumAliniyor = false;
      sec(yer);
    } catch (h) {
      konumAliniyor = false;
      durumMetni = h.message;
      ciz();
    }
  }

  function sec(o) {
    if (o.anlik) { anlikSec(); return; }
    secili = o;
    girdi.value = yazi(o);
    kapat();
    secildi(o);
  }

  async function uzakAra(metin, no) {
    kontrol = new AbortController();
    try {
      const uzak = await yerAra(metin, kontrol.signal);
      if (no !== istek) return;
      const ilAdlari = new Set(oneriler.map((o) => sadelestir(o.ad)));
      oneriler = [...oneriler, ...uzak.filter((o) => !ilAdlari.has(sadelestir(o.ad)))];
      if (aktif < 0 && oneriler.length) aktif = 0;
      durumMetni = oneriler.length ? "" : "Sonuç bulunamadı.";
    } catch {
      if (no !== istek) return; // bu arada yeni bir şey yazıldı ya da liste kapandı
      durumMetni = "Arama servisi yanıt vermedi; yalnızca iller öneriliyor.";
      hata();
    }
    ciz();
  }

  // Anlık konum da canlı rota ister: servisler kapalıyken (yalnızca iller) sunulmaz.
  const konumSunulur = () => anlikKonumDestekleniyor() && uzakAktif();

  function yazildi() {
    const no = ++istek;
    clearTimeout(zamanlayici);
    kontrol?.abort();
    const metin = girdi.value;
    durumMetni = "";
    let koordinat = null;
    try {
      koordinat = koordinatOnerisi(metin);
    } catch (h) {
      durumMetni = h.message; // Türkiye dışı koordinat
    }
    const koordinatMi = koordinat !== null || durumMetni !== "";
    oneriler = koordinat ?? (koordinatMi ? [] : ilOner(metin, iller));
    if (konumSunulur() && !koordinatMi && anlikOneriGoster(metin)) oneriler = [anlikOnerisi(), ...oneriler];
    aktif = oneriler.length ? 0 : -1;
    if (!koordinatMi && uzakAktif() && metin.trim().length >= EN_AZ_HARF) {
      durumMetni = "Aranıyor…";
      zamanlayici = setTimeout(() => uzakAra(metin, no), BEKLEME_MS);
    }
    ciz();
  }

  girdi.addEventListener("input", yazildi);
  girdi.addEventListener("focus", () => {
    girdi.select();
    if (konumSunulur()) { oneriler = [anlikOnerisi()]; aktif = -1; ciz(); } // seçili metin yerine yazılırsa liste yenilenir
  });
  girdi.addEventListener("blur", () => {
    if (konumAliniyor) return;
    kapat();
    if (secili) girdi.value = yazi(secili); // seçilmemiş yarım metin geri alınır
  });
  girdi.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!oneriler.length) return;
      e.preventDefault();
      aktif = (aktif + (e.key === "ArrowDown" ? 1 : -1) + oneriler.length) % oneriler.length;
      ciz();
    } else if (e.key === "Enter" && acikMi() && aktif >= 0) {
      e.preventDefault();
      sec(oneriler[aktif]);
    } else if (e.key === "Escape" && acikMi()) {
      e.preventDefault();
      kapat();
    }
  });
  // mousedown: tıklama girdinin odağını kaybettirip listeyi kapatmasın.
  liste.addEventListener("mousedown", (e) => {
    const li = e.target.closest("li[data-sira]");
    if (!li) return;
    e.preventDefault();
    sec(oneriler[Number(li.dataset.sira)]);
  });

  return {
    yer: () => secili,
    ayarla(yer) { secili = yer; girdi.value = yazi(yer); },
  };
}
