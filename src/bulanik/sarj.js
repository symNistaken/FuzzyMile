// 2. sistem: şarj kararı. Araç bir şarj istasyonuna geldiğinde "burada şarj edeyim mi?" sorusunu cevaplar.
// Girdilerden biri (yol zorluğu) 1. sistemin çıktısıdır: iki sistem zincirleme çalışır.
import { sistemKur } from "./motor.js";

const B = 0, YK = 1, H = 2; // Bekleyebilir, Yakında şarj et, Hemen şarj et

// KURALLAR[batarya][mesafe][zorluk]
// Sıralar: batarya (Düşük, Orta, Yüksek), sıradaki istasyona mesafe (Yakın, Orta, Uzak), yol zorluğu (Kolay, Normal, Zor).
const KURALLAR = [
  // Batarya düşük: her durumda hemen şarj. Sıradaki istasyon yakın olsa bile ona güvenip beklemek risklidir
  // (dolu ya da arızalı olabilir); ayrıca "yakında" kararı her istasyonda yeniden ertelenip araç yolda kalıyordu.
  [[H, H, H], [H, H, H], [H, H, H]],
  // Batarya orta: karar mesafeye ve yola bağlı.
  [[B, B, YK], [B, YK, H], [YK, H, H]],
  // Batarya yüksek: ancak uzun ve zor bir yol varsa şarjı düşün.
  [[B, B, B], [B, B, YK], [B, YK, YK]],
];

export const sarj = sistemKur({
  ad: "Şarj kararı",
  girdiler: [
    {
      anahtar: "batarya", ad: "Batarya", birim: "%", aralik: [0, 100],
      kumeler: [
        { ad: "Düşük", kose: [0, 0, 20, 50] },
        { ad: "Orta", kose: [20, 50, 50, 80] },
        { ad: "Yüksek", kose: [50, 80, 100, 100] },
      ],
    },
    {
      anahtar: "mesafe", ad: "Sıradaki istasyon", birim: "km", aralik: [0, 150],
      kumeler: [
        { ad: "Yakın", kose: [0, 0, 20, 60] },
        { ad: "Orta", kose: [20, 60, 60, 100] },
        { ad: "Uzak", kose: [60, 100, 150, 150] },
      ],
    },
    {
      anahtar: "zorluk", ad: "Yol zorluğu", birim: "kWh/100 km", aralik: [8, 32],
      kumeler: [
        { ad: "Kolay", kose: [8, 8, 12, 18] },
        { ad: "Normal", kose: [12, 18, 18, 24] },
        { ad: "Zor", kose: [18, 24, 32, 32] },
      ],
    },
  ],
  cikis: {
    anahtar: "aciliyet", ad: "Şarj aciliyeti", birim: "/100", aralik: [0, 100],
    kumeler: [
      { ad: "Bekleyebilir", kisa: "B", kose: [0, 0, 20, 45] },
      { ad: "Yakında şarj et", kisa: "YK", kose: [25, 50, 50, 75] },
      { ad: "Hemen şarj et", kisa: "H", kose: [55, 80, 100, 100] },
    ],
  },
  kural: (b, m, z) => KURALLAR[b][m][z],
});

// Aciliyet bu eşiğe eşit ya da üstündeyse araç o istasyonda durur.
export const SARJ_ESIGI = 55; // "Yakında" kümesinin tepesi 50; eşik bunun biraz üstünde, karar "hemen"e kaydığında durulur.
