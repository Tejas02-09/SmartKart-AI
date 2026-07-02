const fs = require("fs");
const path = require("path");
const file = path.join(__dirname, "buildCatalog200.js");
let s = fs.readFileSync(file, "utf8");
if (s.includes("function ensureTags")) {
  console.log("already patched");
  process.exit(0);
}
s = s.replace(
  "function productKey(p) {",
  `function ensureTags(raw, subcategory) {
  const tags = [...(raw.tags || [])];
  tags.push(raw.brand.toLowerCase(), raw.model.toLowerCase(), subcategory.toLowerCase());
  return [...new Set(tags.map((t) => String(t).toLowerCase().trim()).filter(Boolean))].slice(0, 12);
}

function productKey(p) {`
);
s = s.replace(
  "tags: raw.tags || [raw.brand.toLowerCase(), raw.model.toLowerCase().split(/\\s+/)[0], subcategory.toLowerCase()],",
  "tags: ensureTags(raw, subcategory),"
);
s = s.replace(
  "price: raw.price,",
  "price: subcategory === \"Home Appliances\" ? Math.max(raw.price, 1499) : raw.price,"
);
fs.writeFileSync(file, s, "utf8");
console.log("patched buildCatalog200.js");
