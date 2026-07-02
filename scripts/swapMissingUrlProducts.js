/**
 * Swap the 21 catalog products still missing curated URLs with available pool items.
 */
const fs = require("fs");
const path = require("path");
const { CATALOG } = require("./productCatalog");
const { slugify } = require("./slugify");
const POOL = require("./replacementProductPool");
const CATALOG_PATH = path.join(__dirname, "productKnowledgeBase/catalogData.js");

const MISSING = [
  "asus-zenbook-14-oled-ux3405",
  "msi-creator-z16",
  "hp-spectre-x360-14",
  "acer-predator-helios-16",
  "amazfit-gtr-4",
  "amazfit-bip-5",
  "sennheiser-hd-660s2",
  "audio-technica-ath-m50x",
  "sennheiser-momentum-4-wireless",
  "boat-airdopes-800",
  "oneplus-55-u1s-4k-android-tv",
  "lg-ultragear-27gn950",
  "asics-gel-kayano-30",
  "asics-gel-nimbus-25",
  "saucony-endorphin-speed-3",
  "hoka-clifton-9",
  "skechers-d-lites",
  "patagonia-better-sweater-fleece",
  "patagonia-refugio-daypack",
  "dyson-v15-detect-absolute",
  "steelseries-aerox-5-wireless"
];

function productKey(p) {
  return slugify(`${p.brand} ${p.model}`);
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
  const mod = require(CATALOG_PATH);
  const products = mod.PRODUCTS;
  const usedKeys = new Set(products.map(productKey));
  const poolAvail = POOL.filter((p) => !usedKeys.has(productKey(p)));
  const bySub = {};
  for (const p of poolAvail) (bySub[p.subcategory] ||= []).push(p);

  let swaps = 0;
  for (let i = 0; i < products.length; i++) {
    const key = productKey(products[i]);
    if (!MISSING.includes(key)) continue;
    const sub = products[i].subcategory;
    const pick = (bySub[sub] || []).shift();
    if (!pick) {
      console.warn("No replacement for", key, sub);
      continue;
    }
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
  console.log(`Swapped ${swaps} products`);
}

run();
