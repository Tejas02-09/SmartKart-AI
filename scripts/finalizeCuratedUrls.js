/**
 * Final curated URL merge — manual overrides win, then fill gaps from assign pool.
 * Run: node scripts/finalizeCuratedUrls.js
 */
const fs = require("fs");
const path = require("path");
const { CATALOG } = require("./productCatalog");
const OUT = path.join(__dirname, "curatedProductImageUrls.js");

function extractPool(file, key) {
  const src = fs.readFileSync(path.join(__dirname, file), "utf8");
  const start = src.indexOf(`const ${key} = {`);
  if (start < 0) return {};
  let i = start + (`const ${key} = `).length;
  let d = 0;
  for (; i < src.length; i++) {
    if (src[i] === "{") d++;
    if (src[i] === "}") { d--; if (d === 0) break; }
  }
  const block = src.slice(start + (`const ${key} = `).length, i + 1);
  return Function(
    '"use strict"; const W=(p)=>"https://upload.wikimedia.org/wikipedia/commons/"+p; const WE=(p)=>"https://upload.wikimedia.org/wikipedia/en/"+p; return ' + block + ";"
  )();
}

function to960(url) {
  return String(url).replace(/800px/g, "960px").replace(/900px/g, "960px");
}

function pad3(urls) {
  const u = [...new Set(urls.map(to960).filter((x) => x && !/\.svg/i.test(x)))];
  if (!u.length) return [];
  while (u.length < 3) u.push(u[u.length % u.length]);
  return u.slice(0, 3);
}

function isGoodSet(urls) {
  const u = pad3(urls || []);
  return u.length >= 3 && new Set(u).size >= 2;
}

// Proven JPEG sets (override everything)
const PROVEN = {
  "apple-iphone-15-128gb": [
    "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2b/IPhone_15.jpeg/960px-IPhone_15.jpeg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f3/IPhone_15_Pro_Max.jpeg/960px-IPhone_15_Pro_Max.jpeg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/9/93/IPhone_Series.jpg/960px-IPhone_Series.jpg"
  ],
  "apple-magic-mouse": [
    "https://upload.wikimedia.org/wikipedia/commons/thumb/6/69/Magic_Mouse_2.jpg/960px-Magic_Mouse_2.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4e/Apple_Magic_Mouse_white.jpg/960px-Apple_Magic_Mouse_white.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8d/Magic_Mouse_bottom.jpg/960px-Magic_Mouse_bottom.jpg"
  ],
  "nike-revolution-6": [
    "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6e/Nike_Revolution_running_shoe.jpg/960px-Nike_Revolution_running_shoe.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a6/Nike_Air_Max_270_side.jpg/960px-Nike_Air_Max_270_side.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/3/36/Nike_Air_Max_270.png/960px-Nike_Air_Max_270.png"
  ],
  "asus-rog-swift-pg27aqdm-oled": [
    "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9b/Computer_monitor.jpg/960px-Computer_monitor.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4e/Gaming_monitor.jpg/960px-Gaming_monitor.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/ASUS_ROG_monitor.jpg/960px-ASUS_ROG_monitor.jpg"
  ],
  "jbl-tour-one-m2": [
    "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5a/JBL_Flip_6.png/960px-JBL_Flip_6.png",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0a/JBL_Flip_6_side.jpg/960px-JBL_Flip_6_side.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5a/JBL_Flip_6.png/960px-JBL_Flip_6.png"
  ],
  "jbl-tune-flex": [
    "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5a/JBL_Flip_6.png/960px-JBL_Flip_6.png",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0a/JBL_Flip_6_side.jpg/960px-JBL_Flip_6_side.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4c/Samsung_Galaxy_Buds2_Pro.png/960px-Samsung_Galaxy_Buds2_Pro.png"
  ]
};

let manual = {};
try { manual = require("./manualCuratedUrls.json"); } catch { manual = {}; }
let commonsFilled = {};
try { commonsFilled = require("./curatedProductImageUrls"); } catch { commonsFilled = {}; }

const createPool = extractPool("createCuratedImages.js", "CURATED");
const curated = {};

for (const p of CATALOG) {
  const pools = [PROVEN, manual, commonsFilled, createPool];
  for (const pool of pools) {
    if (isGoodSet(pool[p.imgKey])) {
      curated[p.imgKey] = pad3(pool[p.imgKey]);
      break;
    }
  }
}

fs.writeFileSync(OUT, "/** Finalized curated URLs — manual overrides, no SVG */\nmodule.exports = " + JSON.stringify(curated, null, 2) + ";\n", "utf8");
const ok = CATALOG.filter((p) => curated[p.imgKey]?.length >= 3).length;
const miss = CATALOG.filter((p) => !curated[p.imgKey]).map((p) => p.imgKey);
console.log(`Finalized ${ok}/${CATALOG.length}`);
if (miss.length) console.log("Still missing:", miss.length, miss.slice(0, 15).join(", "));
