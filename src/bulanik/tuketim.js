// 1. sistem: hız, sıcaklık ve eğimden tüketim (kWh/100 km).
// Prototipteki sistemle aynı; tek fark inişte "geri kazanım" kümesi (rejeneratif frenleme).
import { sistemKur } from "./motor.js";

// Çıkış kümelerinin sıraları
const GK = 0, CA = 1, A = 2, O = 3, Y = 4, CY = 5;

// KURALLAR[hız][sıcaklık][eğim]
// Sıralar: hız (Düşük, Orta, Yüksek), sıcaklık (Soğuk, Ilıman, Sıcak), eğim (İniş, Düz, Çıkış).
const KURALLAR = [
  // Düşük hız: dur-kalk; soğukta ısıtıcı km başına daha çok pay alır. Yavaş inişte frenle enerji geri kazanılır.
  [[O, Y, CY], [GK, A, Y], [A, O, Y]],
  // Orta hız: en verimli bölge.
  [[A, O, Y], [GK, A, Y], [A, A, Y]],
  // Yüksek hız: hava direnci baskın; inişte bile geri kazanım az.
  [[Y, CY, CY], [O, Y, CY], [O, Y, CY]],
];

export const tuketim = sistemKur({
  ad: "Tüketim",
  girdiler: [
    {
      anahtar: "hiz", ad: "Hız", birim: "km/sa", aralik: [5, 140],
      kumeler: [
        { ad: "Düşük", kose: [5, 5, 20, 60] },
        { ad: "Orta", kose: [20, 60, 60, 100] },
        { ad: "Yüksek", kose: [60, 100, 140, 140] },
      ],
    },
    {
      anahtar: "sicaklik", ad: "Sıcaklık", birim: "°C", aralik: [-20, 50],
      kumeler: [
        { ad: "Soğuk", kose: [-20, -20, 0, 20] },
        { ad: "Ilıman", kose: [0, 20, 20, 40] },
        { ad: "Sıcak", kose: [20, 40, 50, 50] },
      ],
    },
    {
      anahtar: "egim", ad: "Eğim", birim: "%", aralik: [-8, 8],
      kumeler: [
        { ad: "İniş", kose: [-8, -8, -4, 0] },
        { ad: "Düz", kose: [-4, 0, 0, 4] },
        { ad: "Çıkış", kose: [0, 4, 8, 8] },
      ],
    },
  ],
  cikis: {
    anahtar: "tuketim", ad: "Tüketim", birim: "kWh/100 km", aralik: [-8, 32],
    kumeler: [
      { ad: "Geri kazanım", kisa: "GK", kose: [-8, -8, -4, 2] },
      { ad: "Çok az", kisa: "ÇA", kose: [8, 8, 10, 14] },
      { ad: "Az", kisa: "A", kose: [10, 14, 14, 18] },
      { ad: "Orta", kisa: "O", kose: [14, 18, 18, 22] },
      { ad: "Yüksek", kisa: "Y", kose: [18, 22, 22, 26] },
      { ad: "Çok yüksek", kisa: "ÇY", kose: [22, 26, 32, 32] },
    ],
  },
  kural: (h, s, e) => KURALLAR[h][s][e],
});
