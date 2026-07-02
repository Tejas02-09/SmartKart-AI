/**
 * Swap catalog products lacking Commons coverage with replacementProductPool items.
 * Picks pool entries not already present in the catalog (same subcategory).
 * Run: node scripts/swapUncoveredCatalog.js
 */
const fs = require("fs");
const path = require("path");
const { CATALOG } = require("./productCatalog");
const { slugify } = require("./slugify");
const POOL = require("./replacementProductPool");
const CATALOG_PATH = path.join(__dirname, "productKnowledgeBase/catalogData.js");

const FORCE_REPLACE = new Set([
  "beats-studio-pro",
  "nothing-ear-2",
  "nothing-phone-2a",
  "ralph-lauren-classic-fit-polo-shirt",
  "h-m-regular-fit-cotton-t-shirt",
  "oneplus-nord-ce-3",
  "realme-gt-6-256gb",
  "huawei-p60-pro"
]);

function productKey(p) {
  return slugify(`${p.brand} ${p.model}`);
}

function toCatalogEntry(raw) {
  const sub = raw.subcategory;
  const tags = [...new Set([
    raw.brand.toLowerCase(),
    ...String(raw.model).toLowerCase().split(/\s+/).slice(0, 3),
    sub.toLowerCase(),
    slugify(`${raw.brand} ${raw.model}`)
  ])];
  return {
    brand: raw.brand,
    model: raw.model,
    subcategory: sub,
    category: raw.category,
    price: raw.price,
    stock: raw.stock || 40,
    tagline: raw.tagline,
    tags,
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
  for (const p of poolAvail) {
    (bySub[p.subcategory] ||= []).push(p);
  }

  let swaps = 0;
  for (let i = 0; i < products.length; i++) {
    const key = productKey(products[i]);
    if (!FORCE_REPLACE.has(key)) continue;
    const sub = products[i].subcategory;
    const pick = (bySub[sub] || []).shift();
    if (!pick) {
      console.warn("No pool replacement for", key, sub);
      continue;
    }
    products[i] = toCatalogEntry(pick);
    usedKeys.delete(key);
    usedKeys.add(productKey(pick));
    swaps++;
    console.log(`Swapped ${key} -> ${productKey(pick)} (${pick.brand} ${pick.model})`);
  }

  const body = `/** SmartCart Product Knowledge Base — 200 verified branded products */
module.exports = {
  "PRODUCTS": ${JSON.stringify(products, null, 2)}
};
`;
  fs.writeFileSync(CATALOG_PATH, body, "utf8");
  console.log(`\nApplied ${swaps} catalog swaps`);
}

run();
