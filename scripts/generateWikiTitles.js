/** Auto-generate wikiProductTitles.js from catalog */
const fs = require("fs");
const path = require("path");
const { PRODUCTS } = require("./productKnowledgeBase/catalogData");

function wikiTitle(p) {
  if (p.wikiTitle) return p.wikiTitle;
  const model = String(p.model).replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
  const brand = p.brand;
  if (brand === "Apple" && /iphone/i.test(model)) return model.match(/iphone[^]*/i)?.[0].replace(/\s*\d+gb/i, "") || `IPhone ${model.replace(/iphone\s*/i, "")}`;
  if (brand === "Apple" && /macbook/i.test(model)) return model.includes("MacBook") ? model : `MacBook ${model}`;
  if (brand === "Apple" && /watch/i.test(model)) return model.replace(/\(.*\)/, "").trim();
  if (brand === "Apple" && /airpods/i.test(model)) return model;
  if (brand === "Apple" && /magic/i.test(model)) return model.replace(/with.*$/i, "").trim();
  if (brand === "Samsung" && /galaxy/i.test(model)) return `Samsung ${model}`;
  if (brand === "Google" && /pixel/i.test(model)) return model.replace(/\(\d+GB\)/i, "").trim();
  if (brand === "Sony" && /wh-|wf-/i.test(model)) return model;
  if (brand === "Nike") return model.split("(")[0].trim();
  if (brand === "Adidas") return model.split("(")[0].trim();
  return `${brand} ${model}`.trim();
}

const titles = {};
for (const p of PRODUCTS) {
  const { slugify } = require("./slugify");
  const imgKey = slugify(`${p.brand} ${p.model}`);
  titles[imgKey] = wikiTitle(p);
}

const out = path.join(__dirname, "wikiProductTitles.js");
const body = `/** Hardcoded Wikipedia page titles per imgKey — auto-generated for ${PRODUCTS.length} products */\nmodule.exports = ${JSON.stringify(titles, null, 2)};\n`;
fs.writeFileSync(out, body, "utf8");
console.log("Wrote", Object.keys(titles).length, "wiki titles to", out);
