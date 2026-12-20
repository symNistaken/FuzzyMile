// Çalıştırma (proje kökünde): node --test tests/yerArama.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { anlikOneriGoster, koordinatCoz, koordinatOnerisi, ilOner, sadelestir, turkiyedeMi } from "../src/rota/yerArama.js";

const iller = [
  { il: "Adana", konum: [35.3, 37.0] },
  { il: "Ankara", konum: [32.85, 39.92] },
  { il: "Çanakkale", konum: [26.4, 40.15] },
  { il: "Iğdır", konum: [44.0, 39.9] },
  { il: "İstanbul", konum: [28.97, 41.0] },
  { il: "Şanlıurfa", konum: [38.8, 37.15] },
];

test("virgül ve boşlukla yazılan koordinatı enlem, boylam olarak çözer", () => {
  assert.deepEqual(koordinatCoz("39.92, 32.85"), { enlem: 39.92, boylam: 32.85 });
  assert.deepEqual(koordinatCoz("39.92 32.85"), { enlem: 39.92, boylam: 32.85 });
  assert.deepEqual(koordinatCoz("39,92; 32,85"), { enlem: 39.92, boylam: 32.85 });
});

test("koordinat olmayan metin null döner", () => {
  assert.equal(koordinatCoz("Kızılcahamam"), null);
  assert.equal(koordinatCoz("Ankara 06"), null);
});

test("Türkiye sınırı kontrolü", () => {
  assert.equal(turkiyedeMi(32.85, 39.92), true);
  assert.equal(turkiyedeMi(2.35, 48.85), false);
});

test("Türkiye dışındaki koordinat öneri üretirken hata verir", () => {
  assert.throws(() => koordinatOnerisi("48.85, 2.35"), /Türkiye sınırları dışında/);
});

test("koordinat girilince servise sormadan tek öneri üretir", () => {
  const [yer] = koordinatOnerisi("39.92, 32.85");
  assert.deepEqual(yer.konum, [32.85, 39.92]);
  assert.equal(yer.il, false);
});

test("koordinat olmayan metinde koordinatOnerisi null döner", () => {
  assert.equal(koordinatOnerisi("Ankara"), null);
});

test("sadeleştirme Türkçe harf ve büyük/küçük farkını yok sayar", () => {
  assert.equal(sadelestir("İSTANBUL"), "istanbul");
  assert.equal(sadelestir("Şanlıurfa"), "sanliurfa");
  assert.equal(sadelestir("IĞDIR"), "igdir");
});

test("il önerisi: başı eşleşenler önce, sonra içinde geçenler", () => {
  assert.deepEqual(ilOner("an", iller).map((o) => o.ad), ["Ankara", "Adana", "Çanakkale", "İstanbul", "Şanlıurfa"]);
});

test("il önerisi ASCII yazımı da bulur", () => {
  assert.deepEqual(ilOner("istanbul", iller).map((o) => o.ad), ["İstanbul"]);
  assert.deepEqual(ilOner("sanli", iller).map((o) => o.ad), ["Şanlıurfa"]);
});

test("il önerisi boş metinde boş liste döner ve il işaretlidir", () => {
  assert.deepEqual(ilOner("  ", iller), []);
  assert.equal(ilOner("ankara", iller)[0].il, true);
});

test("Konumum önerisi: boş kutuda ve \"konum\" başlangıcında çıkar, başka yazıda çıkmaz", () => {
  assert.equal(anlikOneriGoster(""), true);
  assert.equal(anlikOneriGoster("kon"), true);
  assert.equal(anlikOneriGoster("Konumum"), true);
  assert.equal(anlikOneriGoster("ankara"), false);
});
