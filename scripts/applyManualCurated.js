/**
 * Merge manualCuratedUrls.json + existing curated into curatedProductImageUrls.js
 */
const fs = require("fs");
const path = require("path");
const { CATALOG } = require("./productCatalog");
const OUT = path.join(__dirname, "curatedProductImageUrls.js");

let manual = {};
try { manual = require("./manualCuratedUrls.json"); } catch { manual = {}; }
let existing = {};
try { existing = require("./curatedProductImageUrls"); } catch { existing = {}; }

const curated = { ...existing };
for (const [k, urls] of Object.entries(manual)) {
  if (urls?.length >= 3) curated[k] = urls.slice(0, 3);
}

fs.writeFileSync(
  OUT,
  "/** Merged proven Wikimedia URLs */\nmodule.exports = " + JSON.stringify(curated, null, 2) + ";\n",
  "utf8"
);
const ok = CATALOG.filter((p) => curated[p.imgKey]?.length >= 3).length;
console.log(`Merged curated: ${ok}/${CATALOG.length}`);
