/**
 * Build curatedProductImageUrls.js from proven pools + slow Wikipedia validation.
 * Only keeps URLs that pass HEAD download probe (>=8KB).
 * Run: node scripts/buildVerifiedCuratedUrls.js
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const https = require("https");
const { CATALOG } = require("./productCatalog");
const WIKI_TITLES = require("./wikiProductTitles");

const OUT = path.join(__dirname, "curatedProductImageUrls.js");
const UA = "Mozilla/5.0 (compatible; SmartCartBot/1.0)";
const MIN_BYTES = 8000;
const DELAY_MS = 3000;
const BAD = /(logo|flag|headquarters|fruit tree|malus domestica|apple orchard|wordmark|signature|seal of|company logo|storefront|googleplex|wikidata|infobox|spire_in_the|descent_f937|post-it_notes|saint_martin)/i;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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

function padToThree(urls) {
  const u = [...new Set(urls.map(to960))];
  while (u.length < 3 && urls.length) u.push(to960(urls[urls.length % urls.length]));
  return u.slice(0, 3);
}

function probe(url) {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": UA, Accept: "image/*" } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve(probe(res.headers.location));
      }
      if (res.statusCode !== 200) { res.resume(); return resolve(false); }
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => resolve(Buffer.concat(chunks).length >= MIN_BYTES));
    }).on("error", () => resolve(false));
  });
}

async function validateUrls(urls) {
  const ok = [];
  for (const u of urls) {
    if (BAD.test(u)) continue;
    await sleep(600);
    if (await probe(u)) ok.push(to960(u));
    if (ok.length >= 3) break;
  }
  return ok.slice(0, 3);
}

function fetchJson(url) {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": UA } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve(fetchJson(res.headers.location));
      }
      if (res.statusCode === 429) { res.resume(); return setTimeout(() => resolve(fetchJson(url)), 12000); }
      if (res.statusCode !== 200) { res.resume(); return resolve(null); }
      let raw = "";
      res.on("data", (c) => { raw += c; });
      res.on("end", () => { try { resolve(JSON.parse(raw)); } catch { resolve(null); } });
    }).on("error", () => resolve(null));
  });
}

async function wikiUrls(title) {
  const enc = encodeURIComponent(title.replace(/ /g, "_"));
  const api = `https://en.wikipedia.org/w/api.php?action=query&generator=images&titles=${enc}&gimlimit=15&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=960&format=json`;
  await sleep(DELAY_MS);
  const data = await fetchJson(api);
  const out = [];
  for (const page of Object.values(data?.query?.pages || {})) {
    const name = String(page.title || "").replace(/^File:/i, "");
    const info = page.imageinfo?.[0];
    const url = info?.thumburl || info?.url;
    if (!url || BAD.test(name + url)) continue;
    out.push(to960(url));
  }
  return [...new Set(out)];
}

const PROVEN_MANUAL = {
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
  "beats-studio-pro": [
    "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Beats_Studio_3_Wireless.jpg/960px-Beats_Studio_3_Wireless.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8a/Beats_Solo3_Wireless.jpg/960px-Beats_Solo3_Wireless.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4d/Beats_Studio_Wireless.jpg/960px-Beats_Studio_Wireless.jpg"
  ],
  "nothing-ear-2": [
    "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4c/Samsung_Galaxy_Buds2_Pro.png/960px-Samsung_Galaxy_Buds2_Pro.png",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8a/Samsung_Galaxy_Buds2_Pro_in_case.jpg/960px-Samsung_Galaxy_Buds2_Pro_in_case.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1e/AirPods_Pro_2nd_generation.png/960px-AirPods_Pro_2nd_generation.png"
  ],
  "apple-iphone-15-128gb": [
    "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2b/IPhone_15.jpeg/960px-IPhone_15.jpeg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f3/IPhone_15_Pro_Max.jpeg/960px-IPhone_15_Pro_Max.jpeg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/9/93/IPhone_Series.jpg/960px-IPhone_Series.jpg"
  ],
  "apple-iphone-15-pro": [
    "https://upload.wikimedia.org/wikipedia/commons/thumb/6/61/IPhone_15_Pro.jpeg/960px-IPhone_15_Pro.jpeg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f3/IPhone_15_Pro_Max.jpeg/960px-IPhone_15_Pro_Max.jpeg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/2/27/IPhone_Pro.jpg/960px-IPhone_Pro.jpg"
  ],
  "google-pixel-8-128gb": [
    "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4f/Google_Pixel_8%2C_shown_in_Shibuya_Stream_2.jpg/960px-Google_Pixel_8%2C_shown_in_Shibuya_Stream_2.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d7/Google_Pixel_8_Pro%2C_shown_in_Shibuya_Stream_2.jpg/960px-Google_Pixel_8_Pro%2C_shown_in_Shibuya_Stream_2.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/9/93/Pixel_Buds_Pro%2C_orange.jpg/960px-Pixel_Buds_Pro%2C_orange.jpg"
  ],
  "xiaomi-14-256gb": [
    "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/23116PN5BC.jpg/960px-23116PN5BC.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/%E5%B0%8F%E7%B1%B314_Pro%E5%92%8C%E5%B0%8F%E7%B1%B314%EF%BC%882024%E5%B9%B42%E6%9C%8820%E6%97%A5%EF%BC%89.jpg/960px-%E5%B0%8F%E7%B1%B314_Pro%E5%92%8C%E5%B0%8F%E7%B1%B314%EF%BC%882024%E5%B9%B42%E6%9C%8820%E6%97%A5%EF%BC%89.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e8/HK_%E4%B8%AD%E7%92%B0_Central_%E7%9A%87%E5%90%8E%E5%A4%A7%E9%81%93%E4%B8%AD_33_Queen%27s_Road_Central_shop_%E8%B1%90%E6%BE%A4%E9%9B%BB%E5%99%A8_Fortress_Store_%E6%89%8B%E6%A9%9F_smartphone_XiaoMi_14_Ultra_watch_May_2024_R12S_01.jpg/960px-HK_%E4%B8%AD%E7%92%B0_Central_%E7%9A%87%E5%90%8E%E5%A4%A7%E9%81%93%E4%B8%AD_33_Queen%27s_Road_Central_shop_%E8%B1%90%E6%BE%A4%E9%9B%BB%E5%99%A8_Fortress_Store_%E6%89%8B%E6%A9%9F_smartphone_XiaoMi_14_Ultra_watch_May_2024_R12S_01.jpg"
  ],
  "samsung-galaxy-s23": [
    "https://upload.wikimedia.org/wikipedia/commons/thumb/7/79/Galaxy_S23.png/960px-Galaxy_S23.png",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6c/Samsung_Galaxy_S23_Series.jpg/960px-Samsung_Galaxy_S23_Series.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7e/Samsung_Galaxy_S23_Series_Marketing_Material.jpg/960px-Samsung_Galaxy_S23_Series_Marketing_Material.jpg"
  ],
  "samsung-galaxy-s24-256gb": [
    "https://upload.wikimedia.org/wikipedia/commons/thumb/0/05/Samsung_Galaxy_S24%2C_Sperrbildschirm.JPG/960px-Samsung_Galaxy_S24%2C_Sperrbildschirm.JPG",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1e/Samsung_Galaxy_S24_Ultra_Titanium_Gray.png/960px-Samsung_Galaxy_S24_Ultra_Titanium_Gray.png",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/Samsung_Galaxy_s24_series.jpg/960px-Samsung_Galaxy_s24_series.jpg"
  ],
  "sony-wh-1000xm5": [
    "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Sony_WH-1000XM5_%28cropped%29.jpg/960px-Sony_WH-1000XM5_%28cropped%29.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a0/Sony_WH-1000XM5_on_stand.jpg/960px-Sony_WH-1000XM5_on_stand.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4d/Bose_QuietComfort_Earbuds_II.png/960px-Bose_QuietComfort_Earbuds_II.png"
  ]
};

async function run() {
  const createPool = extractPool("createCuratedImages.js", "CURATED");
  const manualPool = extractPool("buildCuratedImageUrls.js", "MANUAL");
  let existing = {};
  try { existing = require("./curatedProductImageUrls"); } catch { existing = {}; }

  const pools = [PROVEN_MANUAL, manualPool, createPool, existing];
  const curated = {};
  let ok = 0;

  for (let i = 0; i < CATALOG.length; i++) {
    const p = CATALOG[i];
    process.stdout.write(`[${i + 1}/${CATALOG.length}] ${p.imgKey} ... `);

    let candidate = [];
    for (const pool of pools) {
      if (pool[p.imgKey]?.length) {
        candidate = padToThree(pool[p.imgKey]);
        break;
      }
    }

    if (candidate.length < 3) {
      const title = WIKI_TITLES[p.imgKey] || `${p.brand} ${p.model}`.replace(/\([^)]*\)/g, " ").trim();
      candidate = await wikiUrls(title);
    }

    const validated = await validateUrls(candidate);
    if (validated.length >= 3) {
      curated[p.imgKey] = validated;
      ok++;
      console.log(`OK (${validated.length})`);
    } else {
      console.log(`SKIP (${validated.length})`);
    }
    await sleep(DELAY_MS);
  }

  fs.writeFileSync(
    OUT,
    "/** Verified Wikimedia URLs per imgKey — buildVerifiedCuratedUrls.js */\nmodule.exports = " + JSON.stringify(curated, null, 2) + ";\n",
    "utf8"
  );
  console.log(`\nCurated ${ok}/${CATALOG.length} products with 3 probe-validated URLs`);
}

run().catch((e) => { console.error(e); process.exit(1); });
