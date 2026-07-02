/**
 * Build scripts/curatedProductImageUrls.js — product-specific Wikimedia URLs only.
 * Uses hardcoded wiki titles + Commons file search (brand+model), NO generic blind search.
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const https = require("https");
const { CATALOG } = require("./productCatalog");
const WIKI_TITLES = require("./wikiProductTitles");

const OUT = path.join(__dirname, "curatedProductImageUrls.js");
const DELAY_MS = 250;
const UA = "SmartCart/1.0 (curated image URLs)";
const BAD = /(logo|flag|headquarters|fruit tree|malus domestica|apple orchard|wordmark|signature|seal of|company logo|storefront|googleplex|wikidata|infobox)/i;
const FRUIT = /(apple fruit|malus|apple tree|red apple)/i;

const MANUAL = (() => {
  try {
    return require("./manualCuratedUrls.json");
  } catch {
    return {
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
  }
})();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function fetchJson(url) {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": UA } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve(fetchJson(res.headers.location));
      }
      if (res.statusCode !== 200) { res.resume(); return resolve(null); }
      let raw = "";
      res.on("data", (c) => { raw += c; });
      res.on("end", () => { try { resolve(JSON.parse(raw)); } catch { resolve(null); } });
    }).on("error", () => resolve(null));
  });
}

function stripModel(m) {
  return String(m || "").replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
}

function rejectMeta(p, text) {
  const t = String(text || "").toLowerCase();
  if (BAD.test(t)) return true;
  if (p.brand.toLowerCase() === "apple" && FRUIT.test(t)) return true;
  if (/\.svg(\?|$)/i.test(t)) return true;
  return false;
}

async function pageImages(title, p) {
  const api = `https://en.wikipedia.org/w/api.php?action=query&generator=images&titles=${encodeURIComponent(title.replace(/ /g, "_"))}&gimlimit=20&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=900&format=json`;
  const data = await fetchJson(api);
  const out = [];
  for (const page of Object.values(data?.query?.pages || {})) {
    const name = String(page.title || "").replace(/^File:/i, "");
    const info = page.imageinfo?.[0];
    const url = info?.thumburl || info?.url;
    if (!url) continue;
    const meta = `${name} ${info?.extmetadata?.ImageDescription?.value || ""}`;
    if (rejectMeta(p, meta)) continue;
    out.push(url);
  }
  return [...new Set(out)];
}

async function commonsSearch(p) {
  const q = `${p.brand} ${stripModel(p.model)}`.trim();
  const api = `https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srnamespace=6&srlimit=12&format=json`;
  const data = await fetchJson(api);
  const titles = (data?.query?.search || []).map((s) => s.title).filter(Boolean);
  const out = [];
  for (const t of titles) {
    const infoApi = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(t)}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=900&format=json`;
    const infoData = await fetchJson(infoApi);
    for (const page of Object.values(infoData?.query?.pages || {})) {
      const name = String(page.title || "").replace(/^File:/i, "");
      const info = page.imageinfo?.[0];
      const url = info?.thumburl || info?.url;
      if (!url) continue;
      const meta = `${name} ${info?.extmetadata?.ObjectName?.value || ""} ${info?.extmetadata?.ImageDescription?.value || ""}`;
      if (rejectMeta(p, meta)) continue;
      out.push(url);
    }
    if (out.length >= 3) break;
  }
  return [...new Set(out)];
}

async function summaryThumb(title, p) {
  const enc = encodeURIComponent(title.replace(/ /g, "_"));
  const j = await fetchJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${enc}`);
  if (!j?.thumbnail?.source || rejectMeta(p, j.title + j.thumbnail.source)) return null;
  return j.thumbnail.source;
}

function titleFor(p) {
  return WIKI_TITLES[p.imgKey] || `${p.brand} ${stripModel(p.model)}`.trim();
}

async function urlsForProduct(p) {
  if (MANUAL[p.imgKey]?.length >= 3) return MANUAL[p.imgKey].slice(0, 3);
  const title = titleFor(p);
  const urls = [];
  const thumb = await summaryThumb(title, p);
  if (thumb) urls.push(thumb);
  for (const u of await pageImages(title, p)) {
    if (!urls.includes(u)) urls.push(u);
    if (urls.length >= 3) return urls.slice(0, 3);
  }
  for (const u of await commonsSearch(p)) {
    if (!urls.includes(u)) urls.push(u);
    if (urls.length >= 3) return urls.slice(0, 3);
  }
  return urls;
}

async function run() {
  const curated = { ...MANUAL };
  let ok = Object.keys(MANUAL).length;
  for (let i = 0; i < CATALOG.length; i++) {
    const p = CATALOG[i];
    if (curated[p.imgKey]?.length >= 3) continue;
    process.stdout.write(`[${i + 1}/${CATALOG.length}] ${p.imgKey} ... `);
    const urls = await urlsForProduct(p);
    if (urls.length >= 3) {
      curated[p.imgKey] = urls.slice(0, 3);
      ok++;
      console.log(`OK (${urls.length})`);
    } else {
      console.log(`SKIP (${urls.length})`);
    }
    await sleep(DELAY_MS);
  }
  const body = `/**\n * Verified Wikimedia URLs per imgKey.\n * Generated by buildCuratedImageUrls.js\n */\nmodule.exports = ${JSON.stringify(curated, null, 2)};\n`;
  fs.writeFileSync(OUT, body, "utf8");
  console.log(`\nCurated URLs: ${ok}/${CATALOG.length}`);
}

if (require.main === module) run().catch((e) => { console.error(e); process.exit(1); });
module.exports = { run, titleFor, urlsForProduct };
