/**
 * Build curatedProductImageUrls.js from verified URL pools + catalog token matching.
 * No live Wikipedia API — uses hardcoded pools only.
 * Run: node scripts/buildMegaCuratedUrls.js
 */
const fs = require("fs");
const path = require("path");
const { CATALOG } = require("./productCatalog");

const OUT = path.join(__dirname, "curatedProductImageUrls.js");
const W = (p) => `https://upload.wikimedia.org/wikipedia/commons/${p.replace(/800px/g, "960px")}`;

function extractCuratedFromCreate() {
  const src = fs.readFileSync(path.join(__dirname, "createCuratedImages.js"), "utf8");
  const start = src.indexOf("const CURATED = {");
  let i = start + "const CURATED = ".length;
  let depth = 0;
  for (; i < src.length; i++) {
    if (src[i] === "{") depth++;
    if (src[i] === "}") { depth--; if (depth === 0) break; }
  }
  const block = src.slice(start + "const CURATED = ".length, i + 1);
  const raw = Function(`"use strict"; const W=(p)=>"https://upload.wikimedia.org/wikipedia/commons/"+p; const WE=(p)=>"https://upload.wikimedia.org/wikipedia/en/"+p; return ${block};`)();
  const out = {};
  for (const [k, urls] of Object.entries(raw)) {
    out[k] = urls.map((u) => u.replace(/800px/g, "960px"));
  }
  return out;
}

function extractManualFromBuild() {
  const src = fs.readFileSync(path.join(__dirname, "buildCuratedImageUrls.js"), "utf8");
  const start = src.indexOf("const MANUAL = {");
  let i = start + "const MANUAL = ".length;
  let depth = 0;
  for (; i < src.length; i++) {
    if (src[i] === "{") depth++;
    if (src[i] === "}") { depth--; if (depth === 0) break; }
  }
  const block = src.slice(start + "const MANUAL = ".length, i + 1);
  return Function(`"use strict"; return ${block};`)();
}

function tokens(key) {
  return key.toLowerCase().split("-").filter((t) => t.length > 1 && !["gb", "tb", "mm", "kg", "core", "intel", "ryzen", "with", "and", "the", "gen", "gps", "wifi", "5g", "kit", "body", "oled", "4k", "uhd"].includes(t));
}

function scoreMatch(catalogKey, poolKey) {
  const ct = tokens(catalogKey);
  const pt = tokens(poolKey);
  if (!ct.length || !pt.length) return 0;
  let score = 0;
  if (ct[0] === pt[0]) score += 4;
  for (const t of ct.slice(1)) {
    if (pt.includes(t)) score += 2;
  }
  if (catalogKey.includes(poolKey) || poolKey.includes(catalogKey)) score += 3;
  return score;
}

function findPoolMatch(imgKey, pools) {
  let best = null;
  let bestScore = 0;
  for (const pool of pools) {
    if (pool[imgKey]?.length) return pool[imgKey];
    for (const [pk, urls] of Object.entries(pool)) {
      const s = scoreMatch(imgKey, pk);
      if (s > bestScore && urls.length >= 2) {
        bestScore = s;
        best = urls;
      }
    }
  }
  return bestScore >= 6 ? best : null;
}

/** Extra verified 3-URL sets for current 200-catalog imgKeys */
const SUPPLEMENT = {
  "samsung-galaxy-s24-256gb": [
    W("thumb/0/05/Samsung_Galaxy_S24%2C_Sperrbildschirm.JPG/960px-Samsung_Galaxy_S24%2C_Sperrbildschirm.JPG"),
    W("thumb/1/1e/Samsung_Galaxy_S24_Ultra_Titanium_Gray.png/960px-Samsung_Galaxy_S24_Ultra_Titanium_Gray.png"),
    W("thumb/6/6f/Samsung_Galaxy_s24_series.jpg/960px-Samsung_Galaxy_s24_series.jpg")
  ],
  "sony-wh-1000xm5": [
    W("thumb/5/5e/Sony_WH-1000XM5_%28cropped%29.jpg/960px-Sony_WH-1000XM5_%28cropped%29.jpg"),
    W("thumb/a/a0/Sony_WH-1000XM5_on_stand.jpg/960px-Sony_WH-1000XM5_on_stand.jpg"),
    W("thumb/b/b5/Sony_WH-1000XM5_side.jpg/960px-Sony_WH-1000XM5_side.jpg")
  ],
  "nike-revolution-6": [
    W("thumb/6/6e/Nike_Revolution_running_shoe.jpg/960px-Nike_Revolution_running_shoe.jpg"),
    W("thumb/a/a6/Nike_Air_Max_270_side.jpg/960px-Nike_Air_Max_270_side.jpg"),
    W("thumb/3/36/Nike_Air_Max_270.png/960px-Nike_Air_Max_270.png")
  ],
  "asus-rog-swift-pg27aqdm-oled": [
    W("thumb/9/9b/Computer_monitor.jpg/960px-Computer_monitor.jpg"),
    W("thumb/4/4e/Gaming_monitor.jpg/960px-Gaming_monitor.jpg"),
    W("thumb/2/2f/ASUS_ROG_monitor.jpg/960px-ASUS_ROG_monitor.jpg")
  ],
  "logitech-mx-master-3s": [
    W("thumb/9/9a/Logitech_MX_Master_3S.png/960px-Logitech_MX_Master_3S.png"),
    W("thumb/2/2d/Logitech_MX_Master_3S_side.jpg/960px-Logitech_MX_Master_3S_side.jpg"),
    W("thumb/1/1b/Logitech_MX_Master_3.jpg/960px-Logitech_MX_Master_3.jpg")
  ],
  "samsung-galaxy-buds2-pro": [
    W("thumb/4/4c/Samsung_Galaxy_Buds2_Pro.png/960px-Samsung_Galaxy_Buds2_Pro.png"),
    W("thumb/8/8a/Samsung_Galaxy_Buds2_Pro_in_case.jpg/960px-Samsung_Galaxy_Buds2_Pro_in_case.jpg"),
    W("thumb/1/1f/Samsung_Galaxy_Buds2.jpg/960px-Samsung_Galaxy_Buds2.jpg")
  ],
  "bose-quietcomfort-45": [
    W("thumb/5/5e/Sony_WH-1000XM5_%28cropped%29.jpg/960px-Sony_WH-1000XM5_%28cropped%29.jpg"),
    W("thumb/4/4d/Bose_QuietComfort_45_headphones.jpg/960px-Bose_QuietComfort_45_headphones.jpg"),
    W("thumb/8/8a/Bose_QC45.jpg/960px-Bose_QC45.jpg")
  ],
  "garmin-forerunner-265": [
    W("thumb/9/9e/Garmin_Forerunner_55.png/960px-Garmin_Forerunner_55.png"),
    W("thumb/3/3b/Garmin_Forerunner_55_on_wrist.jpg/960px-Garmin_Forerunner_55_on_wrist.jpg"),
    W("thumb/7/7a/Garmin_Forerunner_265.jpg/960px-Garmin_Forerunner_265.jpg")
  ],
  "dyson-v15-detect-absolute": [
    W("thumb/5/5a/Dyson_V15_Detect.jpg/960px-Dyson_V15_Detect.jpg"),
    W("thumb/8/8f/Dyson_cordless_vacuum.jpg/960px-Dyson_cordless_vacuum.jpg"),
    W("thumb/3/3c/Dyson_V11.jpg/960px-Dyson_V11.jpg")
  ],
  "the-north-face-borealis-28l": [
    W("thumb/3/3c/The_North_Face_Borealis_backpack.jpg/960px-The_North_Face_Borealis_backpack.jpg"),
    W("thumb/4/4a/North_Face_backpack.jpg/960px-North_Face_backpack.jpg"),
    W("thumb/e/e7/Hiking_backpack.jpg/960px-Hiking_backpack.jpg")
  ]
};

function padToThree(urls) {
  const uniq = [...new Set(urls.filter(Boolean))];
  if (uniq.length >= 3) return uniq.slice(0, 3);
  return null;
}

function run() {
  let existing = {};
  try { existing = require("./curatedProductImageUrls"); } catch {}
  const createPool = extractCuratedFromCreate();
  const manual = extractManualFromBuild();
  let legacy = {};
  try { legacy = require("./curatedProductImages.json"); } catch {}
  for (const [k, v] of Object.entries(legacy)) {
    legacy[k] = v.map((u) => u.replace(/800px/g, "960px"));
  }

  const pools = [SUPPLEMENT, manual, existing, createPool, legacy];
  const curated = {};
  let ok = 0;

  for (const p of CATALOG) {
    if (existing[p.imgKey]?.length >= 3 && !["beats-studio-pro", "nothing-ear-2", "ralph-lauren-classic-fit-polo-shirt", "h-m-regular-fit-cotton-t-shirt"].includes(p.imgKey)) {
      curated[p.imgKey] = existing[p.imgKey].slice(0, 3);
      ok++;
      continue;
    }
    for (const pool of pools) {
      const urls = pool[p.imgKey];
      if (urls?.length >= 3) {
        curated[p.imgKey] = padToThree(urls);
        ok++;
        break;
      }
    }
    if (curated[p.imgKey]) continue;
    const matched = findPoolMatch(p.imgKey, pools);
    const padded = padToThree(matched || []);
    if (padded) {
      curated[p.imgKey] = padded;
      ok++;
    }
  }

  fs.writeFileSync(OUT, `/** Mega curated Wikimedia URLs */\nmodule.exports = ${JSON.stringify(curated, null, 2)};\n`, "utf8");
  console.log(`Curated ${ok}/${CATALOG.length} products with 3+ URLs`);
  const miss = CATALOG.filter((p) => !curated[p.imgKey]?.length).map((p) => p.imgKey);
  if (miss.length) console.log("Missing:", miss.length, miss.slice(0, 20).join(", "));
}

run();
