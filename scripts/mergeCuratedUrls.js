/**
 * Merge legacy curatedProductImages.json + directImageUrls into curatedProductImageUrls.js
 * Maps by brand/model similarity for 200-product catalog.
 */
const fs = require("fs");
const path = require("path");
const { CATALOG } = require("./productCatalog");

const LEGACY = require("./curatedProductImages.json");
const DIRECT = require("./directImageUrls");
const OUT = path.join(__dirname, "curatedProductImageUrls.js");

function norm(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ");
}

function scoreMatch(p, key) {
  const pk = norm(`${p.brand} ${p.model}`);
  const lk = norm(key.replace(/-/g, " "));
  const pb = norm(p.brand);
  const pm = norm(p.model);
  let s = 0;
  if (lk.includes(pb)) s += 3;
  for (const t of pm.split(" ").filter((x) => x.length > 2)) {
    if (lk.includes(t)) s += 2;
  }
  if (norm(p.imgKey) === norm(key)) s += 10;
  return s;
}

function okUrl(u) {
  return u && !/\.svg/i.test(u) && !/(symbol_|semi-protection|category_class)/i.test(u);
}
function thumbVariants(url) {
  const out = [url];
  if (url.includes("/800px-")) out.push(url.replace("/800px-", "/640px-"), url.replace("/800px-", "/440px-"));
  if (url.includes("/960px-")) out.push(url.replace("/960px-", "/640px-"));
  if (url.includes("/330px-")) out.push(url.replace("/330px-", "/800px-"), url.replace("/330px-", "/640px-"));
  return [...new Set(out)];
}

function pickUrls(p) {
  const ranked = Object.entries(LEGACY)
    .map(([k, urls]) => ({ k, urls, s: scoreMatch(p, k) }))
    .filter((x) => x.s >= 2)
    .sort((a, b) => b.s - a.s);

  const pool = [];
  if (DIRECT[p.imgKey]) pool.push(DIRECT[p.imgKey]);
  for (const { urls } of ranked) {
    for (const u of (urls || []).filter(okUrl)) {
      for (const v of thumbVariants(u)) pool.push(v);
    }
  }
  return [...new Set(pool.filter(Boolean))].slice(0, 6);
}

const curated = {};
let ok = 0;
for (const p of CATALOG) {
  const urls = pickUrls(p);
  const unique = [...new Set(urls)];
  if (unique.length >= 2) {
    while (unique.length < 3 && unique[0]) {
      const v = thumbVariants(unique[0]).find((u) => !unique.includes(u));
      if (v) unique.push(v); else break;
    }
  }
  if (unique.length >= 3) {
    curated[p.imgKey] = unique.slice(0, 3);
    ok++;
  }
}

fs.writeFileSync(OUT, `/** Merged curated Wikimedia URLs for ${ok} products */\nmodule.exports = ${JSON.stringify(curated, null, 2)};\n`, "utf8");
console.log(`Wrote ${ok}/${CATALOG.length} products with 3+ URLs to ${OUT}`);
