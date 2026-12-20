// Genel Mamdani bulanık çıkarım motoru. Dış kütüphane yok.
// Bir sistem; girdi değişkenleri, bir çıkış değişkeni ve kural tablosundan oluşur.

// Trapez üyelik fonksiyonu [a, b, c, d]. Üçgen için b = c verilir.
export function trapez(x, [a, b, c, d]) {
  if (x < a || x > d) return 0;
  const sol = a === b || x >= b ? 1 : (x - a) / (b - a);
  const sag = c === d || x <= c ? 1 : (d - x) / (d - c);
  return Math.max(0, Math.min(sol, sag));
}

// tanim = {
//   ad,
//   girdiler: [{ anahtar, ad, birim, aralik: [min, max], kumeler: [{ ad, kose }] }],
//   cikis:    { anahtar, ad, birim, aralik, kumeler: [{ ad, kisa, kose }] },
//   kural(i, j, k, ...) -> çıkış kümesinin sırası   (girdi kümelerinin sıralarıyla çağrılır)
// }
export function sistemKur(tanim, adim = 0.05) {
  const { girdiler, cikis } = tanim;

  // Tüm kural bileşimlerini bir kez listele (3 girdi × 3 küme = 27 kural).
  const kurallar = [];
  (function dolas(sira) {
    if (sira.length === girdiler.length) {
      kurallar.push({ sira: [...sira], sonuc: tanim.kural(...sira) });
      return;
    }
    for (let i = 0; i < girdiler[sira.length].kumeler.length; i++) dolas([...sira, i]);
  })([]);

  function kirp(deger, [alt, ust]) { return Math.min(ust, Math.max(alt, deger)); }

  // degerler: { anahtar: sayı }. Sonuçla birlikte her adımın ayrıntısını döndürür.
  function cikarim(degerler) {
    // 1) Bulanıklaştırma
    const uyelik = girdiler.map((g) => {
      const x = kirp(degerler[g.anahtar], g.aralik);
      return g.kumeler.map((k) => trapez(x, k.kose));
    });

    // 2) Kural gücü: VE = min
    const calisan = [];
    for (const k of kurallar) {
      const uyeler = k.sira.map((s, i) => uyelik[i][s]);
      const guc = Math.min(...uyeler);
      if (guc > 0) calisan.push({ ...k, uyeler, guc });
    }

    // 3) Kırpma ve birleştirme: aynı çıkış kümesi için max
    const kirpma = cikis.kumeler.map(() => 0);
    for (const k of calisan) kirpma[k.sonuc] = Math.max(kirpma[k.sonuc], k.guc);

    // 4) Durulaştırma: ağırlık merkezi
    let pay = 0, payda = 0;
    const egri = [];
    for (let x = cikis.aralik[0]; x <= cikis.aralik[1] + 1e-9; x += adim) {
      let derece = 0;
      cikis.kumeler.forEach((k, i) => {
        if (kirpma[i] > 0) derece = Math.max(derece, Math.min(kirpma[i], trapez(x, k.kose)));
      });
      egri.push([x, derece]);
      pay += x * derece;
      payda += derece;
    }
    if (payda === 0) throw new Error(`${tanim.ad}: hiçbir kural çalışmadı.`);

    calisan.sort((a, b) => b.guc - a.guc);
    return { sonuc: pay / payda, uyelik, calisan, kirpma, egri };
  }

  // "EĞER hız orta VE ... İSE tüketim az" biçiminde okunur metin.
  function kuralMetni(k) {
    const kosullar = k.sira.map((s, i) => `${girdiler[i].ad.toLocaleLowerCase("tr")} ${girdiler[i].kumeler[s].ad.toLocaleLowerCase("tr")}`);
    return `EĞER ${kosullar.join(" VE ")} İSE ${cikis.ad.toLocaleLowerCase("tr")} ${cikis.kumeler[k.sonuc].ad.toLocaleLowerCase("tr")}`;
  }

  return { ...tanim, kurallar, cikarim, kuralMetni };
}
