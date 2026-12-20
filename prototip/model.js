// Basit, açıklanabilir örnek model. Değerler gerçek bir araca göre kalibre edilmemiştir.
const model = (() => {
  // Trapez üyelik fonksiyonu. Üçgen için b = c verilir.
  function trapez(x, a, b, c, d) {
    if (x < a || x > d) return 0;
    const sol = a === b || x >= b ? 1 : (x - a) / (b - a);
    const sag = c === d || x <= c ? 1 : (d - x) / (d - c);
    return Math.max(0, Math.min(sol, sag));
  }

  // Girdi kümeleri. Komşu kümeler örtüşür: her noktada üyelikler toplamı 1'dir.
  const girdiler = {
    hiz: {
      ad: "Hız", birim: "km/sa", aralik: [5, 140],
      kumeler: [
        { ad: "Düşük", kose: [5, 5, 20, 60] },
        { ad: "Orta", kose: [20, 60, 60, 100] },
        { ad: "Yüksek", kose: [60, 100, 140, 140] },
      ],
    },
    sicaklik: {
      ad: "Sıcaklık", birim: "°C", aralik: [-20, 50],
      kumeler: [
        { ad: "Soğuk", kose: [-20, -20, 0, 20] },
        { ad: "Ilıman", kose: [0, 20, 20, 40] },
        { ad: "Sıcak", kose: [20, 40, 50, 50] },
      ],
    },
    egim: {
      ad: "Eğim", birim: "%", aralik: [-8, 8],
      kumeler: [
        { ad: "İniş", kose: [-8, -8, -4, 0] },
        { ad: "Düz", kose: [-4, 0, 0, 4] },
        { ad: "Çıkış", kose: [0, 4, 8, 8] },
      ],
    },
  };

  // Çıkış: tüketim (kWh/100 km), beş küme.
  const cikis = {
    ad: "Tüketim", birim: "kWh/100 km", aralik: [8, 32],
    kumeler: [
      { ad: "Çok az", kisa: "ÇA", kose: [8, 8, 10, 14] },
      { ad: "Az", kisa: "A", kose: [10, 14, 14, 18] },
      { ad: "Orta", kisa: "O", kose: [14, 18, 18, 22] },
      { ad: "Yüksek", kisa: "Y", kose: [18, 22, 22, 26] },
      { ad: "Çok yüksek", kisa: "ÇY", kose: [22, 26, 32, 32] },
    ],
  };

  // Kural tablosu: KURALLAR[hız][sıcaklık][eğim] = çıkış kümesi.
  // Sıralar: hız (Düşük, Orta, Yüksek), sıcaklık (Soğuk, Ilıman, Sıcak), eğim (İniş, Düz, Çıkış).
  const ÇA = 0, A = 1, O = 2, Y = 3, ÇY = 4;
  const KURALLAR = [
    // Düşük hız: dur-kalk; soğukta ısıtıcı km başına daha çok pay alır.
    [[O, Y, ÇY], [ÇA, A, Y], [A, O, Y]],
    // Orta hız: en verimli bölge.
    [[A, O, Y], [ÇA, A, Y], [A, A, Y]],
    // Yüksek hız: hava direnci baskın.
    [[Y, ÇY, ÇY], [O, Y, ÇY], [O, Y, ÇY]],
  ];

  const ADIM = 0.05; // Durulaştırmada örnekleme aralığı (kWh/100 km)

  function uyelikler(ad, x) {
    return girdiler[ad].kumeler.map((k) => trapez(x, ...k.kose));
  }

  // Yalnızca tüketimi hesaplar: kontrol yüzeyi gibi çok sayıda çağrı için.
  function cikarim(hiz, sicaklik, egim) {
    const mH = uyelikler("hiz", hiz), mS = uyelikler("sicaklik", sicaklik), mE = uyelikler("egim", egim);
    const kurallar = [];
    for (let h = 0; h < 3; h++) for (let s = 0; s < 3; s++) for (let e = 0; e < 3; e++) {
      const guc = Math.min(mH[h], mS[s], mE[e]); // VE = min
      if (guc > 0) kurallar.push({ h, s, e, sonuc: KURALLAR[h][s][e], guc, uye: [mH[h], mS[s], mE[e]] });
    }
    // Her çıkış kümesi, onu öneren kuralların en güçlüsüyle kırpılır (max).
    const kirpma = cikis.kumeler.map(() => 0);
    for (const k of kurallar) kirpma[k.sonuc] = Math.max(kirpma[k.sonuc], k.guc);

    // Birleştirme (max) ve ağırlık merkezi.
    const [alt, ust] = cikis.aralik;
    const egri = [];
    let pay = 0, payda = 0;
    for (let x = alt; x <= ust + 1e-9; x += ADIM) {
      let derece = 0;
      cikis.kumeler.forEach((k, i) => { if (kirpma[i] > 0) derece = Math.max(derece, Math.min(kirpma[i], trapez(x, ...k.kose))); });
      egri.push([x, derece]);
      pay += x * derece;
      payda += derece;
    }
    if (payda === 0) throw new Error("Bu girdi için kural bulunamadı.");
    return { tuketim: pay / payda, uyelik: { hiz: mH, sicaklik: mS, egim: mE }, kurallar, kirpma, egri };
  }

  function tahmin({ soc, hiz, sicaklik, egim, kapasite = 60 }) {
    const degerler = { soc, hiz, sicaklik, egim, kapasite };
    if (Object.values(degerler).some((v) => !Number.isFinite(v))) throw new Error("Tüm alanlara sayı girin.");
    if (soc < 0 || soc > 100 || hiz < 5 || hiz > 140 || sicaklik < -20 || sicaklik > 50 || egim < -8 || egim > 8 || kapasite <= 0 || kapasite > 200) {
      throw new Error("Girdiler gösterilen aralıklar içinde olmalı.");
    }

    const c = cikarim(hiz, sicaklik, egim);
    const rezerv = 10; // Gösterge %10'a indiğinde sürüşü bitirme varsayımı.
    const enerji = kapasite * Math.max(0, soc - rezerv) / 100;
    const menzil = 100 * enerji / c.tuketim;
    const kurallar = [...c.kurallar].sort((a, b) => b.guc - a.guc);
    const kuralDetaylari = kurallar.slice(0, 3).map((k) => ({ metin: kuralMetni(k), guc: k.guc }));
    const bazMenzil = 100 * enerji / 18; // Karşılaştırma için sabit varsayım; gerçek sonuç değil.
    return { ...c, kurallar, menzil, enerji, bazMenzil, kuralDetaylari, etkinKuralSayisi: kurallar.length };
  }

  function kuralMetni(k) {
    const g = girdiler;
    return `EĞER hız ${g.hiz.kumeler[k.h].ad.toLocaleLowerCase("tr")} VE hava ${g.sicaklik.kumeler[k.s].ad.toLocaleLowerCase("tr")} VE yol ${g.egim.kumeler[k.e].ad.toLocaleLowerCase("tr")} İSE tüketim ${cikis.kumeler[k.sonuc].ad.toLocaleLowerCase("tr")}`;
  }

  return { tahmin, cikarim, trapez, girdiler, cikis, KURALLAR, kuralMetni };
})();

if (typeof module !== "undefined") module.exports = model;
