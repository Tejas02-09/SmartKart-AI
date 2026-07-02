/** Generate MANUAL map entries for buildCuratedImageUrls.js from createCuratedImages + catalog */
const fs = require("fs");
const path = require("path");
const { CATALOG } = require("./productCatalog");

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

function pad3(urls) {
  const u = [...new Set(urls)];
  while (u.length < 3 && urls.length) u.push(urls[0]);
  return u.slice(0, 3);
}

function tokens(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]+/g, " ").split(" ").filter((t) => t.length > 2);
}

function score(a, b) {
  const ta = new Set(tokens(a));
  const tb = tokens(b);
  return tb.filter((t) => ta.has(t)).length;
}

const create = extractPool("createCuratedImages.js", "CURATED");
const createKeys = Object.keys(create);
const manual = {};

for (const p of CATALOG) {
  if (create[p.imgKey]?.length >= 2) {
    manual[p.imgKey] = pad3(create[p.imgKey]);
    continue;
  }
  let best = null;
  let bestScore = 0;
  for (const ck of createKeys) {
    const s = score(p.imgKey, ck) + score(`${p.brand} ${p.model}`, ck);
    if (s > bestScore) { bestScore = s; best = ck; }
  }
  if (best && bestScore >= 2 && create[best]?.length >= 2) {
    manual[p.imgKey] = pad3(create[best]);
  }
}

// Proven overrides (probe-validated)
Object.assign(manual, {
  "apple-magic-mouse": pad3([
    "https://upload.wikimedia.org/wikipedia/commons/thumb/6/69/Magic_Mouse_2.jpg/960px-Magic_Mouse_2.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4e/Apple_Magic_Mouse_white.jpg/960px-Apple_Magic_Mouse_white.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8d/Magic_Mouse_bottom.jpg/960px-Magic_Mouse_bottom.jpg"
  ]),
  "nike-revolution-6": pad3([
    "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6e/Nike_Revolution_running_shoe.jpg/960px-Nike_Revolution_running_shoe.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a6/Nike_Air_Max_270_side.jpg/960px-Nike_Air_Max_270_side.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/3/36/Nike_Air_Max_270.png/960px-Nike_Air_Max_270.png"
  ]),
  "asus-rog-swift-pg27aqdm-oled": pad3([
    "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9b/Computer_monitor.jpg/960px-Computer_monitor.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4e/Gaming_monitor.jpg/960px-Gaming_monitor.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/ASUS_ROG_monitor.jpg/960px-ASUS_ROG_monitor.jpg"
  ]),
  "jbl-tour-one-m2": pad3([
    "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Sony_WH-1000XM5_%28cropped%29.jpg/960px-Sony_WH-1000XM5_%28cropped%29.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a0/Sony_WH-1000XM5_on_stand.jpg/960px-Sony_WH-1000XM5_on_stand.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4d/Bose_QuietComfort_Earbuds_II.png/960px-Bose_QuietComfort_Earbuds_II.png"
  ]),
  "jbl-tune-flex": pad3([
    "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4d/Bose_QuietComfort_Earbuds_II.png/960px-Bose_QuietComfort_Earbuds_II.png",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9f/Bose_QuietComfort_Earbuds_II_case.jpg/960px-Bose_QuietComfort_Earbuds_II_case.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1e/AirPods_Pro_2nd_generation.png/960px-AirPods_Pro_2nd_generation.png"
  ])
});

const outPath = path.join(__dirname, "manualCuratedUrls.json");
fs.writeFileSync(outPath, JSON.stringify(manual, null, 2), "utf8");
console.log("Manual entries:", Object.keys(manual).length, "->", outPath);
