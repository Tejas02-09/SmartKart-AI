const fs = require("fs");
const path = require("path");
const file = path.join(__dirname, "fetchAndVerifyImages200.js");
let s = fs.readFileSync(file, "utf8");
if (!s.includes("RAW_PRODUCTS")) {
  s = s.replace(
    'const { CATALOG } = require("./productCatalog");',
    'const { CATALOG: ENRICHED } = require("./productCatalog");\nconst RAW_PRODUCTS = require("./productKnowledgeBase/catalogData").PRODUCTS;'
  );
  s = s.replace(
    "for (const p of CATALOG) quotas[p.subcategory]",
    "for (const p of RAW_PRODUCTS) quotas[p.subcategory]"
  );
  s = s.replace(
    "const primary = CATALOG.filter",
    "const enrichedMap = Object.fromEntries(ENRICHED.map((p) => [p.imgKey, p]));\n    const primary = RAW_PRODUCTS.filter"
  );
  s = s.replace(
    "filled.push(p);",
    "filled.push({ ...p, imgKey: require('./slugify').slugify(`${p.brand} ${p.model}`), name: enrichedMap[require('./slugify').slugify(`${p.brand} ${p.model}`)]?.name || `${p.brand} ${p.model}`.trim() });"
  );
  s = s.replace(
    'console.log("Wrote:", MANIFEST, CURATED);',
    `const catalogOut = path.join(__dirname, "productKnowledgeBase/catalogData.js");
  fs.writeFileSync(catalogOut, \`/** Verified catalog — \${finalCatalog.length} products with images */\\nmodule.exports = { PRODUCTS: \${JSON.stringify(finalCatalog.map(({name,imgKey,...r})=>r), null, 2)} };\\n\`, "utf8");
  console.log("Wrote:", MANIFEST, CURATED, catalogOut);`
  );
  fs.writeFileSync(file, s, "utf8");
  console.log("patched fetch script");
} else console.log("already patched");
