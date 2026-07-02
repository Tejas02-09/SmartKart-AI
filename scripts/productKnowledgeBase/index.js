/** Product Knowledge Base — full 6-category SmartCart catalog (~800 products). */
const { PRODUCTS } = require("./catalogData");
const { enrichCatalog800 } = require("../catalog800/enrichCatalog800");

const CATALOG_ALL = PRODUCTS.map(enrichCatalog800);
const CATALOG = CATALOG_ALL;
const counts = {};
const subcounts = {};
for (const p of CATALOG) {
  counts[p.category] = (counts[p.category] || 0) + 1;
  subcounts[p.subcategory] = (subcounts[p.subcategory] || 0) + 1;
}

module.exports = {
  CATALOG,
  CATALOG_ALL,
  counts,
  subcounts,
  CATALOG_SIZE: CATALOG.length
};
