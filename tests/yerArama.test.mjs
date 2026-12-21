// Çalıştırma (proje kökünde): node --test tests/yerArama.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { anlikOneriGoster, koordinatYeri, photonOnerisi, tekrarsiz, tersOnerisi, yerSirasi, koordinatCoz, koordinatOnerisi, ilOner, sadelestir, turkiyedeMi } from "../src/rota/yerArama.js";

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

const ozellik = (p, koordinat = [32.85, 39.92]) => ({ properties: p, geometry: { coordinates: koordinat } });

test("il ve ilçe (admin_level 4 ve 6) en öne, sokaklar yerleşimlerden sonra sıralanır", () => {
  const sira = (p) => yerSirasi(p);
  assert.equal(sira({ osm_key: "place", osm_value: "city", extra: { admin_level: "4" } }), 0);
  assert.equal(sira({ osm_key: "place", osm_value: "town", extra: { admin_level: "6" } }), 0);
  assert.ok(sira({ osm_key: "place", osm_value: "village" }) < sira({ osm_key: "place", osm_value: "suburb" }));
  assert.ok(sira({ osm_key: "place", osm_value: "suburb" }) < sira({ osm_key: "highway" }));
  assert.ok(sira({ osm_key: "highway" }) < sira({ osm_key: "shop" }));
});

test("ilçe önerisinin alt satırı ili, mahalleninki ilçeyi ve ili gösterir; tür öneki yoktur", () => {
  const ilce = photonOnerisi(ozellik({ name: "Çankaya", osm_key: "place", osm_value: "town", extra: { admin_level: "6" }, state: "Ankara" }));
  assert.equal(ilce.ayrinti, "Ankara");
  const mahalle = photonOnerisi(ozellik({ name: "Yıldızevler", osm_key: "place", osm_value: "quarter", district: "Çankaya", state: "Ankara" }));
  assert.equal(mahalle.ayrinti, "Çankaya, Ankara");
});

test("sokak önerisinin alt satırı mahalle, ilçe, il sırasıyla; etiket adı da içerir", () => {
  const sokak = photonOnerisi(ozellik({ name: "Çağlar Sokak", osm_key: "highway", osm_value: "residential", district: "Velibaba", city: "Pendik", state: "İstanbul" }));
  assert.equal(sokak.ayrinti, "Velibaba, Pendik, İstanbul");
  assert.equal(sokak.etiket, "Çağlar Sokak, Velibaba, Pendik, İstanbul");
});

test("alt satırda adın kendisi ve tekrar eden il adı yazılmaz; POI için sokak yazılır", () => {
  const yer = photonOnerisi(ozellik({ name: "Çağlar Eczane", osm_key: "amenity", osm_value: "pharmacy", street: "101. Sokak", district: "Beştelsiz", city: "İstanbul", state: "İstanbul" }));
  assert.equal(yer.ayrinti, "101. Sokak, Beştelsiz, İstanbul");
});

test("il önerisinin bağlı yeri yoksa alt satıra ülke yazılır", () => {
  const il = photonOnerisi(ozellik({ name: "İstanbul", osm_key: "place", osm_value: "city", extra: { admin_level: "4" }, state: "İstanbul", country: "Türkiye" }));
  assert.equal(il.ayrinti, "Türkiye");
  assert.equal(il.etiket, "İstanbul");
});

test("aynı sokağın aynı mahalledeki parçaları tek öneri olur, farklı mahalleler kalır", () => {
  const f = (district, osm_value = "residential") => photonOnerisi(ozellik({ name: "Çağlar Sokak", osm_key: "highway", osm_value, district, city: "Pendik", state: "İstanbul" }));
  const sonuc = tekrarsiz([f("Velibaba"), f("Velibaba", "primary_link"), f("Batı")]);
  assert.deepEqual(sonuc.map((o) => o.ayrinti), ["Velibaba, Pendik, İstanbul", "Batı, Pendik, İstanbul"]);
});

test("koordinat yeri: ad koordinatın kendisi, konum [boylam, enlem], il değil", () => {
  const yer = koordinatYeri(32.85, 39.92);
  assert.equal(yer.ad, "39.9200, 32.8500");
  assert.deepEqual(yer.konum, [32.85, 39.92]);
  assert.equal(yer.il, false);
});

test("ters arama: konum tıklanan nokta, ad ve etiket bulunan yerdir", () => {
  const f = ozellik({ name: "Çağlar Sokak", osm_key: "highway", district: "Velibaba", city: "Pendik", state: "İstanbul" });
  const yer = tersOnerisi(f, 29.25, 40.91);
  assert.deepEqual(yer.konum, [29.25, 40.91]);
  assert.equal(yer.ad, "Çağlar Sokak");
  assert.equal(yer.ayrinti, "Velibaba, Pendik, İstanbul");
  assert.equal(yer.etiket, "Çağlar Sokak, Velibaba, Pendik, İstanbul");
});

test("ters arama: adı olmayan kayıtta sokak adı kullanılır", () => {
  const f = ozellik({ housenumber: "5", street: "Menekşe 2 Caddesi", district: "Kızılay", city: "Çankaya", state: "Ankara" });
  const yer = tersOnerisi(f, 32.85, 39.92);
  assert.equal(yer.ad, "Menekşe 2 Caddesi");
  assert.equal(yer.etiket, "Menekşe 2 Caddesi, Kızılay, Çankaya, Ankara");
});

test("ters arama: yakında kayıt ya da ad yoksa null döner", () => {
  assert.equal(tersOnerisi(undefined, 34, 39), null);
  assert.equal(tersOnerisi(ozellik({ osm_key: "place" }), 34, 39), null);
});
