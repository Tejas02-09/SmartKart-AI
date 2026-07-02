/**
 * Assign globally unique URLs from manualCuratedUrls (no HEAD — Wikimedia blocks HEAD).
 * Preserves all products with valid 3-image local sets.
 * Run: node scripts/assignUniqueManual.js
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { CATALOG } = require("./productCatalog");

const OUT = path.join(__dirname, "curatedProductImageUrls.js");
const PHOTOS = path.join(__dirname, "../frontend/public/products/photos");

let MANUAL = {};
try { MANUAL = require("./manualCuratedUrls.json"); } catch { MANUAL = {}; }
let PREV = {};
try { PREV = require("./curatedProductImageUrls"); } catch { PREV = {}; }

function hiRes(url) {
  return String(url || "").replace(/\/(\d+)px-/g, "/960px-");
}

function md5(buf) {
  return crypto.createHash("md5").update(buf).digest("hex");
}

function hasValidLocalSet(imgKey) {
  const files = [1, 2, 3].map((n) => path.join(PHOTOS, `${imgKey}-${n}.jpg`));
  if (!files.every((f) => fs.existsSync(f) && fs.statSync(f).size >= 8000)) return false;
  const hashes = files.map((f) => md5(fs.readFileSync(f)));
  return new Set(hashes).size >= 3;
}

function uniqueUrls(urls) {
  return [...new Set(urls.map(hiRes).filter(Boolean))];
}

function run() {
  const globalUrls = new Set();
  const curated = {};
  let locked = 0;

  for (const p of CATALOG) {
    if (!hasValidLocalSet(p.imgKey)) continue;
    const urls = uniqueUrls(PREV[p.imgKey] || MANUAL[p.imgKey] || []);
    if (urls.length >= 3) {
      for (const u of urls.slice(0, 3)) globalUrls.add(u);
      curated[p.imgKey] = urls.slice(0, 3);
    } else {
      curated[p.imgKey] = urls;
    }
    locked++;
  }

  let assigned = 0;
  for (const p of CATALOG) {
    if (curated[p.imgKey]?.length >= 3) continue;
    const candidates = uniqueUrls(MANUAL[p.imgKey] || PREV[p.imgKey] || []);
    const picked = [];
    for (const url of candidates) {
      if (globalUrls.has(url) || picked.includes(url)) continue;
      globalUrls.add(url);
      picked.push(url);
      if (picked.length >= 3) break;
    }
    if (picked.length >= 3) {
      curated[p.imgKey] = picked;
      assigned++;
    } else if (picked.length) {
      curated[p.imgKey] = picked;
    }
  }

  fs.writeFileSync(
    OUT,
    "/** Unique manual URLs — global dedup, no HEAD */\nmodule.exports = " + JSON.stringify(curated, null, 2) + ";\n",
    "utf8"
  );
  const full = CATALOG.filter((p) => curated[p.imgKey]?.length >= 3).length;
  console.log(`Locked local: ${locked}, newly assigned: ${assigned}, total 3-URL: ${full}/${CATALOG.length}, unique URLs: ${globalUrls.size}`);
}

run();
