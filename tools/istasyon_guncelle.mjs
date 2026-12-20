// data/istasyonlar.json dosyasını EPDK'nın resmi şarj istasyonu listesinden üretir.
// Kaynak: https://apigateway.epdk.gov.tr/sarjIstasyonlari (anahtarsız, tüm lisanslı istasyonlar)
// Çalıştırma (proje kökünde):  node tools/istasyon_guncelle.mjs [indirilen.json]
// EPDK istek sınırına (429) takılırsa veri tarayıcıdan ya da curl ile indirilip dosya olarak verilebilir:
//   curl -X GET -H "Content-Type: application/json" -d "{}" https://apigateway.epdk.gov.tr/sarjIstasyonlari/ -o epdk.json
// Yalnızca halka açık ve en az bir DC (hızlı şarj) soketi olan istasyonlar alınır: simülasyon 50 kW ile şarj eder.
// Çıktı: [[boylam, enlem, ad, en yüksek DC gücü kW], ...]
import { readFile, writeFile } from "node:fs/promises";
import { request } from "node:https";

// API, GET isteğinde boş bir JSON gövdesi ister; fetch GET ile gövde gönderemediği için https modülü kullanılır.
const metin = process.argv[2] ? await readFile(process.argv[2], "utf8") : await new Promise((ok, red) => {
  const istek = request("https://apigateway.epdk.gov.tr/sarjIstasyonlari/", { method: "GET", headers: { "Content-Type": "application/json", "Content-Length": 2, "User-Agent": "FuzzyMile-ders-projesi", Accept: "*/*" } }, (y) => {
    if (y.statusCode !== 200) return red(new Error(`EPDK yanıt vermedi (${y.statusCode})`));
    let v = "";
    y.setEncoding("utf8");
    y.on("data", (p) => (v += p));
    y.on("end", () => ok(v));
  });
  istek.on("error", red);
  istek.end("{}");
});
const { data } = JSON.parse(metin);

const liste = [];
for (const s of data) {
  if (s.hizmetSekli !== "HALKA_ACIK") continue;
  const dc = (s.soketler ?? []).filter((k) => k.soketTipi === "DC").map((k) => Number(k.soketGucu) || 0);
  if (!dc.length) continue;
  const [lon, lat] = [Number(s.boylam), Number(s.enlem)];
  if (!(lon > 25.5 && lon < 45 && lat > 35.7 && lat < 42.2)) continue; // hatalı koordinatlar
  liste.push([+lon.toFixed(5), +lat.toFixed(5), (s.sarjIstasyonuAdi || s.marka || "Şarj istasyonu").trim().slice(0, 60), Math.max(...dc)]);
}
await writeFile("data/istasyonlar.json", JSON.stringify(liste));
console.log(`EPDK: ${data.length} kayıt, halka açık DC: ${liste.length}`);
