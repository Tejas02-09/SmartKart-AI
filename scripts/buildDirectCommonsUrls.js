/**
 * Build curatedProductImageUrls.js using Commons Special:FilePath (no API rate limits).
 * Run: node scripts/buildDirectCommonsUrls.js && node scripts/downloadCuratedImages.js
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const https = require("https");
const { CATALOG } = require("./productCatalog");
const WIKI = require("./wikiProductTitles");
const PREMIUM = require("./premiumImageUrls");
const DIRECT = require("./directImageUrls");

const OUT = path.join(__dirname, "curatedProductImageUrls.js");
const UA = "SmartCart/1.0";
const MIN_BYTES = 8000;

function strip(m) { return String(m || "").replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim(); }

function fileNameGuesses(p) {
  const g = [];
  const model = strip(p.model);
  const brand = p.brand;
  g.push(`${brand}_${model}`.replace(/\s+/g, "_"));
  g.push(`${brand} ${model}`.replace(/\s+/g, "_"));
  g.push(model.replace(/\s+/g, "_"));
  if (brand === "Apple" && /iphone/i.test(model)) g.push(`IPhone_${model.replace(/iphone\s*/i, "").replace(/\s+/g, "_")}`);
  if (brand === "Samsung" && /galaxy/i.test(model)) g.push(`Samsung_${model.replace(/\s+/g, "_")}`);
  if (brand === "Google" && /pixel/i.test(model)) g.push(`Google_${model.replace(/\s+/g, "_")}`);
  return [...new Set(g.filter(Boolean))];
}

function commonsPath(name) {
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(name.replace(/ /g, "_"))}.jpg`;
}

function headOk(url) {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": UA } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve(headOk(res.headers.location));
      }
      const len = Number(res.headers["content-length"] || 0);
      res.resume();
      resolve(res.statusCode === 200 && (len === 0 || len >= MIN_BYTES));
    }).on("error", () => resolve(false));
  });
}

async function urlsForProduct(p, existing = {}) {
  const urls = [];
  const add = async (u) => {
    if (!u || urls.includes(u)) return;
    if (await headOk(u)) urls.push(u);
  };
  if (DIRECT[p.imgKey]) await add(DIRECT[p.imgKey]);
  for (const u of (existing[p.imgKey] || [])) await add(u);
  for (const name of fileNameGuesses(p)) {
    await add(commonsPath(name));
    if (urls.length >= 3) break;
  }
  const wikiTitle = WIKI[p.imgKey] || PREMIUM[p.imgKey];
  if (wikiTitle && urls.length < 3) await add(commonsPath(wikiTitle.replace(/ /g, "_")));
  return urls.slice(0, 3);
}

async function run() {
  let existing = {};
  try { existing = require("./curatedProductImageUrls"); } catch {}
  const curated = { ...existing };
  let ok = Object.values(curated).filter((u) => u?.length >= 3).length;
  for (let i = 0; i < CATALOG.length; i++) {
    const p = CATALOG[i];
    if (curated[p.imgKey]?.length >= 3) continue;
    process.stdout.write(`[${i + 1}/${CATALOG.length}] ${p.imgKey} ... `);
    const urls = await urlsForProduct(p, existing);
    if (urls.length >= 3) {
      curated[p.imgKey] = urls;
      ok++;
      console.log(`OK (${urls.length})`);
    } else {
      console.log(`SKIP (${urls.length})`);
    }
  }
  fs.writeFileSync(OUT, `/** Verified Wikimedia URLs per imgKey */\nmodule.exports = ${JSON.stringify(curated, null, 2)};\n`, "utf8");
  console.log(`\nCurated: ${ok}/${CATALOG.length}`);
}

if (require.main === module) run().catch((e) => { console.error(e); process.exit(1); });
