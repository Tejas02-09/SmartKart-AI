const { PRODUCTS: BASE_PRODUCTS } = require("./catalogData");
const verifiedPath = require("path").join(__dirname, "verifiedProducts.json");
const fs = require("fs");
const PRODUCTS = fs.existsSync(verifiedPath)
  ? require("./verifiedProducts.json")
  : BASE_PRODUCTS;
const { enrichPremium } = require("./enrichPremium");
const CATALOG = PRODUCTS.map(enrichPremium);
const counts = {};
const subcounts = {};
for (const p of CATALOG) {
  counts[p.category] = (counts[p.category] || 0) + 1;
  subcounts[p.subcategory] = (subcounts[p.subcategory] || 0) + 1;
}
module.exports = { CATALOG, counts, subcounts, CATALOG_SIZE: CATALOG.length };
