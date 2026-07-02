/**
 * Fill missing product images (slots 1-3) with slow Wikimedia fetch.
 * Run: node scripts/fillMissingProductImages.js
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const https = require("https");
const crypto = require("crypto");
const { CATALOG } = require("./productCatalog");
const WIKI = require("./wikiProductTitles");
const DIRECT = require("./directImageUrls");
const PHOTOS = path.join(__dirname, "../frontend/public/products/photos");
const MIN_BYTES = 8000;
const MIN_IMAGES = 3;
const DELAY = 4500;
const UA = "SmartCartBot/1.0";
const BAD = /(logo|flag|symbol_|semi-protection|category_class|portal_class|\.svg|fruit tree|malus)/i;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function fetchJson(url, n = 2) {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": UA } }, (res) => {
      if (res.statusCode === 429 && n > 0) { res.resume(); return setTimeout(() => resolve(fetchJson(url, n - 1)), 12000); }
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) { res.resume(); return resolve(fetchJson(res.headers.location, n)); }
      if (res.statusCode !== 200) { res.resume(); return resolve(null); }
      let raw = ""; res.on("data", (c) => raw += c);
      res.on("end", () => { try { resolve(JSON.parse(raw)); } catch { resolve(null); } });
    }).on("error", () => resolve(null));
  });
}

function download(url) {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": UA, Accept: "image/*" } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) { res.resume(); return resolve(download(res.headers.location)); }
      if (res.statusCode !== 200) { res.resume(); return resolve(null); }
      const c = []; res.on("data", (x) => c.push(x));
      res.on("end", () => { const b = Buffer.concat(c); resolve(b.length >= MIN_BYTES ? b : null); });
    }).on("error", () => resolve(null));
  });
}

function md5(buf) { return crypto.createHash("md5").update(buf).digest("hex"); }
function reject(text, url) { return BAD.test(`${text || ""} ${url || ""}`); }

async function urlsFor(p) {
  const out = [];
  const add = (u) => { if (u && !out.includes(u) && !reject("", u)) out.push(u); };
  if (DIRECT[p.imgKey]) add(DIRECT[p.imgKey]);
  let CUR = {}; try { CUR = require("./curatedProductImageUrls"); } catch {}
  for (const u of CUR[p.imgKey] || []) add(u);
  const title = WIKI[p.imgKey] || `${p.brand} ${p.model}`.replace(/\([^)]*\)/g, "");
  await sleep(DELAY);
  const enc = encodeURIComponent(title.trim().replace(/ /g, "_"));
  const api = `https://en.wikipedia.org/w/api.php?action=query&generator=images&titles=${enc}&gimlimit=15&prop=imageinfo&iiprop=url&iiurlwidth=960&format=json`;
  const data = await fetchJson(api);
  for (const page of Object.values(data?.query?.pages || {})) {
    const url = page.imageinfo?.[0]?.thumburl || page.imageinfo?.[0]?.url;
    add(url);
  }
  return out;
}

async function run() {
  fs.mkdirSync(PHOTOS, { recursive: true });
  const used = new Map();
  for (const p of CATALOG) {
    for (let n = 1; n <= MIN_IMAGES; n++) {
      const abs = path.join(PHOTOS, `${p.imgKey}-${n}.jpg`);
      if (fs.existsSync(abs) && fs.statSync(abs).size >= MIN_BYTES) {
        const h = md5(fs.readFileSync(abs));
        if (!used.has(h)) used.set(h, p.imgKey);
      }
    }
  }
  for (let i = 0; i < CATALOG.length; i++) {
    const p = CATALOG[i];
    const need = [];
    for (let n = 1; n <= MIN_IMAGES; n++) {
      const abs = path.join(PHOTOS, `${p.imgKey}-${n}.jpg`);
      if (!fs.existsSync(abs) || fs.statSync(abs).size < MIN_BYTES) need.push(n);
    }
    if (!need.length) continue;
    process.stdout.write(`[${i + 1}/${CATALOG.length}] ${p.imgKey} need ${need.join(",")} ... `);
    const urls = await urlsFor(p);
    let ok = 0;
    for (const slot of need) {
      for (const url of urls) {
        const buf = await download(url);
        if (!buf) continue;
        const h = md5(buf);
        if (used.has(h) && used.get(h) !== p.imgKey) continue;
        fs.writeFileSync(path.join(PHOTOS, `${p.imgKey}-${slot}.jpg`), buf);
        used.set(h, p.imgKey);
        ok++;
        break;
      }
    }
    console.log(ok ? `+${ok}` : "skip");
    await sleep(DELAY);
  }
  console.log("Run: node scripts/buildManifestFromLocal.js && node scripts/downloadCuratedImages.js");
}

run().catch((e) => { console.error(e); process.exit(1); });
