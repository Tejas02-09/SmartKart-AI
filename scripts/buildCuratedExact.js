/** Build curated URLs from exact legacy key matches + validated probe */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const https = require("https");
const { CATALOG } = require("./productCatalog");
const LEGACY = require("./curatedProductImages.json");
const SLOW = (() => { try { return require("./curatedProductImageUrls"); } catch { return {}; } })();
const OUT = path.join(__dirname, "curatedProductImageUrls.js");
const UA = "Mozilla/5.0 (compatible; SmartCartBot/1.0)";
const MIN = 8000;
const BAD = /\.svg|symbol_|logo\)|wordmark/i;

function probe(url) {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": UA } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume(); return resolve(probe(res.headers.location));
      }
      const c = []; res.on("data", (x) => c.push(x));
      res.on("end", () => resolve(res.statusCode === 200 && Buffer.concat(c).length >= MIN ? url : null));
    }).on("error", () => resolve(null));
  });
}

function variants(u) {
  const out = [u];
  for (const w of ["960", "800", "640"]) out.push(u.replace(/\/\d+px-/, `/${w}px-`));
  return [...new Set(out)];
}

async function pick(p) {
  const pool = [...(SLOW[p.imgKey] || []), ...(LEGACY[p.imgKey] || [])].filter((u) => u && !BAD.test(u));
  const ok = [];
  for (const u of [...new Set(pool.flatMap(variants))]) {
    const good = await probe(u);
    if (good && !ok.includes(good)) ok.push(good);
    if (ok.length >= 3) break;
  }
  return ok.slice(0, 3);
}

(async () => {
  const curated = { ...SLOW };
  let ok = Object.values(curated).filter((u) => u?.length >= 3).length;
  for (const p of CATALOG) {
    if (curated[p.imgKey]?.length >= 3) continue;
    process.stdout.write(`${p.imgKey} ... `);
    const urls = await pick(p);
    if (urls.length >= 3) { curated[p.imgKey] = urls; ok++; console.log("OK"); }
    else console.log(`skip ${urls.length}`);
  }
  fs.writeFileSync(OUT, `module.exports = ${JSON.stringify(curated, null, 2)};\n`, "utf8");
  console.log(`Total ${ok}/${CATALOG.length}`);
})();
