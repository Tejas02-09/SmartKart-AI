/**
 * Swap catalog products missing curated URLs with replacementProductPool (same subcategory).
 * Run: node scripts/swapAllUncovered.js
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { CATALOG } = require("./productCatalog");
const { slugify } = require("./slugify");
const POOL = require("./replacementProductPool");
const CATALOG_PATH = path.join(__dirname, "productKnowledgeBase/catalogData.js");
const PHOTOS = path.join(__dirname, "../frontend/public/products/photos");

const FORCE = new Set([
  "asus-rog-swift-pg27aqdm-oled",
  "beats-studio-pro",
  "nothing-ear-2",
  "jbl-tour-one-m2",
  "jbl-tune-flex"
]);

function productKey(p) {
  return slugify(`${p.brand} ${p.model}`);
}

function hasLocal(p) {
  const files = [1, 2, 3].map((n) => path.join(PHOTOS, `${p.imgKey}-${n}.jpg`));
  if (!files.every((f) => fs.existsSync(f) && fs.statSync(f).size >= 8000)) return false;
  const hashes = files.map((f) => crypto.createHash("md5").update(fs.readFileSync(f)).digest("hex"));
  return new Set(hashes).size >= 3;
}

function toCatalogEntry(raw) {
  const sub = raw.subcategory;
  return {
    brand: raw.brand,
    model: raw.model,
    subcategory: sub,
    category: raw.category,
    price: raw.price,
    stock: raw.stock || 40,
    tagline: raw.tagline,
    tags: [...new Set([raw.brand.toLowerCase(), sub.toLowerCase(), slugify(`${raw.brand} ${raw.model}`)])],
    specs: raw.specs || { Brand: raw.brand, Model: raw.model, Category: sub },
    features: raw.features || [`Genuine ${raw.brand} product`, "SmartCart verified listing", "Secure retail packaging"],
    wikiTitle: raw.wikiTitle
  };
}

function run() {
  let curated = {};
  try { curated = require("./curatedProductImageUrls"); } catch { curated = {}; }

  const mod = require(CATALOG_PATH);
  const products = mod.PRODUCTS;
  const usedKeys = new Set(products.map(productKey));
  const poolAvail = POOL.filter((p) => !usedKeys.has(productKey(p)));
  const bySub = {};
  for (const p of poolAvail) (bySub[p.subcategory] ||= []).push(p);

  let swaps = 0;
  for (let i = 0; i < products.length; i++) {
    const p = products[i];
    const key = productKey(p);
    const imgKey = slugify(`${p.brand} ${p.model}`);
    const needsSwap = FORCE.has(key) || FORCE.has(imgKey)
      || ((!curated[imgKey] || curated[imgKey].length < 3) && !hasLocal({ imgKey }));
    if (!needsSwap) continue;

    const sub = p.subcategory;
    const pick = (bySub[sub] || []).shift();
    if (!pick) continue;

    products[i] = toCatalogEntry(pick);
    usedKeys.delete(key);
    usedKeys.add(productKey(pick));
    swaps++;
    console.log(`${key} -> ${productKey(pick)} (${pick.brand} ${pick.model})`);
  }

  fs.writeFileSync(CATALOG_PATH, `/** SmartCart Product Knowledge Base — 200 verified branded products */
module.exports = {
  "PRODUCTS": ${JSON.stringify(products, null, 2)}
};
`, "utf8");
  console.log(`\nSwapped ${swaps} uncovered products`);
}

run();
