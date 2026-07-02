/**
 * Build verifiedProductImages.json from existing local {imgKey}-1/2/3.jpg files.
 * MD5 dedup — one unique image set per product.
 * Run: node scripts/buildManifestFromLocal.js
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { CATALOG } = require("./productCatalog");
const { PHOTOS_DIR, fileOk } = require("../utils/productImageUtils");

const MANIFEST = path.join(__dirname, "verifiedProductImages.json");
const MIN_IMAGES = 3;
const TYPES = ["front", "rear", "angle"];

function md5(abs) {
  return crypto.createHash("md5").update(fs.readFileSync(abs)).digest("hex");
}

function run() {
  const verified = {};
  const usedHashes = new Map();
  let ok = 0;

  for (const p of CATALOG) {
    const files = [];
    const hashes = [];
    for (let n = 1; n <= MIN_IMAGES; n++) {
      const abs = path.join(PHOTOS_DIR, `${p.imgKey}-${n}.jpg`);
      if (!fileOk(abs)) break;
      const h = md5(abs);
      if (hashes.includes(h)) break;
      if (usedHashes.has(h) && usedHashes.get(h) !== p.imgKey) break;
      hashes.push(h);
      usedHashes.set(h, p.imgKey);
      files.push(`/products/photos/${p.imgKey}-${n}.jpg`);
    }
    if (files.length < MIN_IMAGES) continue;
    verified[p.imgKey] = {
      brand: p.brand,
      model: p.model,
      name: p.name,
      subcategory: p.subcategory,
      files,
      alts: files.map((_, i) => `${p.name} ${TYPES[i] || "view"}`),
      types: TYPES.slice(0, files.length)
    };
    ok++;
  }

  fs.writeFileSync(MANIFEST, JSON.stringify({
    _policy: "Local verified — 3 unique images per product with MD5 dedup",
    _photosDir: "frontend/public/products/photos/",
    verified
  }, null, 2), "utf8");

  console.log(`Manifest: ${ok}/${CATALOG.length} products with 3 verified local images`);
}

run();
