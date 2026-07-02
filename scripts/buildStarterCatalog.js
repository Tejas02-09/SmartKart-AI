const fs = require("fs");
const path = require("path");
const { MASTER_CATALOG } = require("./masterCatalog");

const TARGET = 85;
const photosDir = path.join(__dirname, "../frontend/public/products/photos");

function hasImage(imgKey) {
  return (
    fs.existsSync(path.join(photosDir, `${imgKey}.jpg`)) ||
    fs.existsSync(path.join(photosDir, `${imgKey}.svg`))
  );
}

const withImages = MASTER_CATALOG.filter((p) => hasImage(p.imgKey));
let selected = [...withImages];
if (selected.length < TARGET) {
  const ids = new Set(selected.map((p) => p.imgKey));
  for (const p of MASTER_CATALOG) {
    if (selected.length >= TARGET) break;
    if (!ids.has(p.imgKey)) {
      selected.push(p);
      ids.add(p.imgKey);
    }
  }
}
selected = selected.slice(0, TARGET);

const counts = {};
selected.forEach((p) => {
  counts[p.category] = (counts[p.category] || 0) + 1;
});

const lines = selected.map((p) => {
  const tagline = String(p.description || p.tagline || p.name).slice(0, 120);
  return `  item(${JSON.stringify(p.brand)}, ${JSON.stringify(p.name)}, ${JSON.stringify(p.category)}, ${p.price}, ${p.stock}, ${JSON.stringify(tagline)}),`;
});

const out = `/** Auto-generated starter marketplace catalog — ${selected.length} products */
const { enrichProduct } = require('./enrichProduct')
const { slugify } = require('./slugify')

function item(brand, name, category, price, stock, tagline) {
  const imgKey = slugify(\`\${brand} \${name}\`)
  return enrichProduct({ brand, name, category, price, stock, imgKey, tagline })
}

const CATALOG = [
${lines.join("\n")}
]

const counts = ${JSON.stringify(counts, null, 2)}
const CATEGORIES = ${JSON.stringify(Object.keys(counts).sort())}

module.exports = { CATALOG, counts, CATEGORIES }
`;

fs.writeFileSync(path.join(__dirname, "approvedCatalog.js"), out, "utf8");
console.log(`Wrote approvedCatalog.js with ${selected.length} products (${withImages.length} with photos)`);
console.log(counts);