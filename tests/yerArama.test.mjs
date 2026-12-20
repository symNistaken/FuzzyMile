// Çalıştırma (proje kökünde): node --test tests/yerArama.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { koordinatCoz, turkiyedeMi, yerAra } from "../src/rota/yerArama.js";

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

test("Türkiye dışındaki koordinat reddedilir", async () => {
  await assert.rejects(yerAra("48.85, 2.35"), /Türkiye sınırları dışında/);
});

test("çok kısa arama reddedilir", async () => {
  await assert.rejects(yerAra("a"), /en az 2 karakter/);
});

test("koordinat araması servise sormadan sonuç verir", async () => {
  const [yer] = await yerAra("39.92, 32.85");
  assert.deepEqual(yer.konum, [32.85, 39.92]);
});
