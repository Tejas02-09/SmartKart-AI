/**
 * Rebuild curatedProductImageUrls.js with unique URLs and MD5 per product.
 * Run: node scripts/rebuildUniqueCurated.js
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const https = require("https");
const crypto = require("crypto");
const { CATALOG } = require("./productCatalog");

const OUT = path.join(__dirname, "curatedProductImageUrls.js");
const UA = "Mozilla/5.0 (compatible; SmartCartBot/1.0)";
const MIN_BYTES = 8000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const PROVEN = {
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
  ]
};

function md5(buf) {
  return crypto.createHash("md5").update(buf).digest("hex");
}

function fetchJson(url) {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": UA } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve(fetchJson(res.headers.location));
      }
      if (res.statusCode === 429) {
        res.resume();
        return setTimeout(() => resolve(fetchJson(url)), 12000);
      }
      if (res.statusCode !== 200) {
        res.resume();
        return resolve(null);
      }
      let raw = "";
      res.on("data", (c) => { raw += c; });
      res.on("end", () => { try { resolve(JSON.parse(raw)); } catch { resolve(null); } });
    }).on("error", () => resolve(null));
  });
}

function download(url) {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": UA, Accept: "image/*" } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve(download(res.headers.location));
      }
      if (res.statusCode !== 200) {
        res.resume();
        return resolve(null);
      }
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => {
        const buf = Buffer.concat(chunks);
        resolve(buf.length >= MIN_BYTES ? buf : null);
      });
    }).on("error", () => resolve(null));
  });
}

async function commonsCandidates(product) {
  const queries = [
    `${product.brand} ${product.model}`.replace(/\([^)]*\)/g, " "),
    product.model.replace(/\([^)]*\)/g, " "),
    `${product.brand} ${product.model.split(/\s+/)[0]}`
  ];
  const out = [];
  for (const q of [...new Set(queries.map((s) => s.trim()).filter(Boolean))]) {
    const api = `https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srnamespace=6&srlimit=15&format=json`;
    await sleep(2000);
    const data = await fetchJson(api);
    for (const hit of data?.query?.search || []) {
      const infoApi = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(hit.title)}&prop=imageinfo&iiprop=url&iiurlwidth=960&format=json`;
      const info = await fetchJson(infoApi);
      for (const page of Object.values(info?.query?.pages || {})) {
        const url = page.imageinfo?.[0]?.thumburl || page.imageinfo?.[0]?.url;
        if (url && !/logo|wordmark|\.svg|flag|headquarters/i.test(hit.title + url)) {
          out.push(url.replace(/800px/g, "960px"));
        }
      }
    }
  }
  return [...new Set(out)];
}

async function pickUnique(product, globalUsedUrls, globalUsedHashes) {
  const candidates = [...(PROVEN[product.imgKey] || []), ...await commonsCandidates(product)];
  const picked = [];
  for (const url of candidates) {
    if (globalUsedUrls.has(url) || picked.includes(url)) continue;
    await sleep(600);
    const buf = await download(url);
    if (!buf) continue;
    const hash = md5(buf);
    if (globalUsedHashes.has(hash)) continue;
    globalUsedUrls.add(url);
    globalUsedHashes.set(hash, product.imgKey);
    picked.push(url);
    if (picked.length >= 3) break;
  }
  return picked;
}

async function run() {
  const curated = {};
  const globalUsedUrls = new Set();
  const globalUsedHashes = new Map();
  let ok = 0;

  for (let i = 0; i < CATALOG.length; i++) {
    const p = CATALOG[i];
    process.stdout.write(`[${i + 1}/${CATALOG.length}] ${p.imgKey} ... `);
    const urls = await pickUnique(p, globalUsedUrls, globalUsedHashes);
    if (urls.length >= 3) {
      curated[p.imgKey] = urls;
      ok++;
      console.log("OK");
    } else {
      console.log(`SKIP (${urls.length})`);
    }
    if (i % 20 === 19) {
      fs.writeFileSync(OUT, "/** Unique curated URLs */\nmodule.exports = " + JSON.stringify(curated, null, 2) + ";\n", "utf8");
    }
  }

  fs.writeFileSync(OUT, "/** Unique curated URLs */\nmodule.exports = " + JSON.stringify(curated, null, 2) + ";\n", "utf8");
  console.log(`\nUnique curated: ${ok}/${CATALOG.length}, hashes: ${globalUsedHashes.size}`);
}

run().catch((e) => { console.error(e); process.exit(1); });
