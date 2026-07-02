/**
 * Download verified images ONLY from scripts/curatedProductImageUrls.js.
 * Builds verifiedProductImages.json manifest with MD5 dedup (min 3 images).
 * Run: node scripts/buildCuratedImageUrls.js && node scripts/downloadCuratedImages.js
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const https = require("https");
const crypto = require("crypto");
const { CATALOG } = require("./productCatalog");

const PHOTOS_DIR = path.join(__dirname, "../frontend/public/products/photos");
const MANIFEST = path.join(__dirname, "verifiedProductImages.json");
const MIN_BYTES = 8000;
const MIN_IMAGES = 3;
const UA = "Mozilla/5.0 (compatible; SmartCartBot/1.0; +https://smartcart.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let CURATED = {};
try { CURATED = require("./curatedProductImageUrls"); } catch { CURATED = {}; }

function md5(buf) { return crypto.createHash("md5").update(buf).digest("hex"); }

function download(url, retries = 5) {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": UA, Accept: "image/*" } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve(download(res.headers.location, retries));
      }
      if (res.statusCode === 429 && retries > 0) {
        res.resume();
        const wait = 15000 + (5 - retries) * 10000;
        return setTimeout(() => resolve(download(url, retries - 1)), wait);
      }
      if (res.statusCode !== 200) { res.resume(); return resolve(null); }
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => {
        const buf = Buffer.concat(chunks);
        if (buf.length < MIN_BYTES) return resolve(null);
        resolve(buf);
      });
    }).on("error", () => resolve(null));
  });
}

const TYPES = ["front", "rear", "angle", "lifestyle", "detail"];

function hasValidLocalSet(imgKey, usedHashes) {
  const files = [];
  const hashes = [];
  for (let n = 1; n <= MIN_IMAGES; n++) {
    const abs = path.join(PHOTOS_DIR, `${imgKey}-${n}.jpg`);
    if (!fs.existsSync(abs) || fs.statSync(abs).size < MIN_BYTES) return null;
    const h = md5(fs.readFileSync(abs));
    if (hashes.includes(h)) return null;
    if (usedHashes.has(h) && usedHashes.get(h) !== imgKey) return null;
    hashes.push(h);
    files.push(`/products/photos/${imgKey}-${n}.jpg`);
  }
  return files.length >= MIN_IMAGES ? { files, hashes } : null;
}

async function run() {
  fs.mkdirSync(PHOTOS_DIR, { recursive: true });
  const verified = {};
  const usedHashes = new Map();
  let ok = 0;
  let skip = 0;
  let kept = 0;

  for (let i = 0; i < CATALOG.length; i++) {
    const p = CATALOG[i];
    const urls = CURATED[p.imgKey];
    process.stdout.write(`[${i + 1}/${CATALOG.length}] ${p.imgKey} ... `);

    const existing = hasValidLocalSet(p.imgKey, usedHashes);
    if (existing) {
      for (const h of existing.hashes) usedHashes.set(h, p.imgKey);
      verified[p.imgKey] = {
        brand: p.brand,
        model: p.model,
        name: p.name,
        subcategory: p.subcategory,
        files: existing.files,
        alts: existing.files.map((_, n) => `${p.name} ${TYPES[n] || "view"}`),
        types: TYPES.slice(0, existing.files.length),
        sourceUrls: (urls || []).slice(0, MIN_IMAGES)
      };
      ok++;
      kept++;
      console.log("KEEP (local)");
      continue;
    }

    if (!urls || urls.length < MIN_IMAGES) {
      skip++;
      console.log("SKIP (no curated URLs)");
      continue;
    }

    const files = [];
    const alts = [];
    const types = [];
    let failed = false;

    const urlPool = [...urls];
    for (let n = 0; n < MIN_IMAGES; n++) {
      const dest = path.join(PHOTOS_DIR, `${p.imgKey}-${n + 1}.jpg`);
      let buf = null;
      let pickedUrl = null;
      while (urlPool.length && !buf) {
        const u = urlPool.shift();
        const candidate = await download(u);
        await sleep(4000 + Math.floor(Math.random() * 2000));
        if (!candidate) continue;
        const hash = md5(candidate);
        if (usedHashes.has(hash) && usedHashes.get(hash) !== p.imgKey) continue;
        buf = candidate;
        pickedUrl = u;
      }
      if (!buf) { failed = true; break; }
      const hash = md5(buf);
      if (usedHashes.has(hash) && usedHashes.get(hash) !== p.imgKey) {
        failed = true;
        break;
      }
      usedHashes.set(hash, p.imgKey);
      fs.writeFileSync(dest, buf);
      files.push(`/products/photos/${p.imgKey}-${n + 1}.jpg`);
      alts.push(`${p.name} ${TYPES[n] || "view"}`);
      types.push(TYPES[n] || "front");
    }

    if (failed || files.length < MIN_IMAGES) {
      skip++;
      console.log("SKIP (download/dedup failed)");
      continue;
    }

    verified[p.imgKey] = {
      brand: p.brand,
      model: p.model,
      name: p.name,
      subcategory: p.subcategory,
      files,
      alts,
      types,
      sourceUrls: urls.slice(0, MIN_IMAGES)
    };
    ok++;
    console.log(`OK (${files.length} images)`);
    const productDelay = 30000 + Math.floor(Math.random() * 30000);
    await sleep(productDelay);
  }

  fs.writeFileSync(MANIFEST, JSON.stringify({
    _policy: "Curated verified — 3 unique images per product from curatedProductImageUrls.js",
    _photosDir: "frontend/public/products/photos/",
    verified
  }, null, 2), "utf8");

  console.log(`\nVerified: ${ok}/${CATALOG.length}, kept local: ${kept}, skipped: ${skip}`);
  console.log(`Manifest: ${MANIFEST}`);
  console.log("Next: node scripts/seedBrandedCatalog.js");
}

if (require.main === module) {
  run().catch((e) => { console.error(e); process.exit(1); });
}
module.exports = { run };
