/**
 * Final swap: replace 13 products without Commons URLs using available pool (same category).
 */
const fs = require("fs");
const path = require("path");
const { slugify } = require("./slugify");
const POOL = require("./replacementProductPool");
const CATALOG_PATH = path.join(__dirname, "productKnowledgeBase/catalogData.js");

const MISSING = new Set([
  "msi-creator-z16", "amazfit-gtr-4", "amazfit-bip-5", "skullcandy-crusher-evo",
  "audio-technica-ath-m50x", "sennheiser-momentum-4-wireless", "saucony-endorphin-speed-3",
  "hoka-clifton-9", "skechers-d-lites", "patagonia-better-sweater-fleece",
  "patagonia-refugio-daypack", "dyson-pure-cool-link", "steelseries-aerox-5-wireless"
]);

function productKey(p) { return slugify(`${p.brand} ${p.model}`); }

function toCatalogEntry(raw) {
  const sub = raw.subcategory;
  return {
    brand: raw.brand, model: raw.model, subcategory: sub, category: raw.category,
    price: raw.price, stock: raw.stock || 40, tagline: raw.tagline,
    tags: [...new Set([raw.brand.toLowerCase(), sub.toLowerCase(), productKey(raw)])],
    specs: raw.specs || { Brand: raw.brand, Model: raw.model, Category: sub },
    features: raw.features || [`Genuine ${raw.brand} product`, "SmartCart verified listing", "Secure retail packaging"],
    wikiTitle: raw.wikiTitle
  };
}

function run() {
  const mod = require(CATALOG_PATH);
  const products = mod.PRODUCTS;
  const usedKeys = new Set(products.map(productKey));
  const poolAvail = POOL.filter((p) => !usedKeys.has(productKey(p)));
  const byCat = {};
  for (const p of poolAvail) (byCat[p.category] ||= []).push(p);

  let swaps = 0;
  for (let i = 0; i < products.length; i++) {
    const key = productKey(products[i]);
    if (!MISSING.has(key)) continue;
    const cat = products[i].category;
    const pick = (byCat[cat] || []).shift();
    if (!pick) { console.warn("No pool for", key, cat); continue; }
    products[i] = toCatalogEntry(pick);
    usedKeys.delete(key);
    usedKeys.add(productKey(pick));
    swaps++;
    console.log(`${key} -> ${productKey(pick)}`);
  }
  fs.writeFileSync(CATALOG_PATH, `/** SmartCart Product Knowledge Base — 200 verified branded products */
module.exports = { "PRODUCTS": ${JSON.stringify(products, null, 2)} };
`, "utf8");
  console.log("Swapped", swaps);
}

run();
