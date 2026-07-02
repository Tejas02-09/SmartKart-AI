/**
 * Build manifest from local photos with strict MD5 dedup (unique across catalog).
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { CATALOG } = require("./productCatalog");
const PHOTOS = path.join(__dirname, "../frontend/public/products/photos");
const MANIFEST = path.join(__dirname, "verifiedProductImages.json");
const MIN_BYTES = 8000;
const MIN_IMAGES = 3;

function md5(abs) {
  return crypto.createHash("md5").update(fs.readFileSync(abs)).digest("hex");
}

function run() {
  const globalHashes = new Map();
  const verified = {};
  let ok = 0;

  for (const p of CATALOG) {
    const files = [];
    const hashes = [];
    for (let n = 1; n <= MIN_IMAGES; n++) {
      const abs = path.join(PHOTOS, `${p.imgKey}-${n}.jpg`);
      if (!fs.existsSync(abs) || fs.statSync(abs).size < MIN_BYTES) break;
      const h = md5(abs);
      if (hashes.includes(h)) break;
      if (globalHashes.has(h) && globalHashes.get(h) !== p.imgKey) break;
      hashes.push(h);
      globalHashes.set(h, p.imgKey);
      files.push(`/products/photos/${p.imgKey}-${n}.jpg`);
    }
    if (files.length < MIN_IMAGES) continue;
    verified[p.imgKey] = {
      brand: p.brand,
      model: p.model,
      name: p.name,
      subcategory: p.subcategory,
      files,
      alts: files.map((_, i) => `${p.name} ${["front", "rear", "angle"][i]}`),
      types: ["front", "rear", "angle"]
    };
    ok++;
  }

  fs.writeFileSync(MANIFEST, JSON.stringify({
    _policy: "Strict local MD5 dedup — 3 unique images per product",
    _photosDir: "frontend/public/products/photos/",
    verified
  }, null, 2), "utf8");

  console.log(`Strict manifest: ${ok}/${CATALOG.length}`);
  return ok;
}

if (require.main === module) run();
module.exports = { run };
