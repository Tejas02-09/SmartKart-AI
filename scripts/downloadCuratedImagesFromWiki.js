/**
 * Download 3 verified images per product from hardcoded Wikipedia titles ONLY.
 * NO opensearch blind search. MD5 dedup across catalog.
 * Run: node scripts/downloadCuratedImagesFromWiki.js
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const https = require("https");
const crypto = require("crypto");
const { CATALOG } = require("./productCatalog");
const WIKI_TITLES = require("./wikiProductTitles");

const PHOTOS_DIR = path.join(__dirname, "../frontend/public/products/photos");
const MANIFEST = path.join(__dirname, "verifiedProductImages.json");
const MIN_BYTES = 8000;
const MIN_IMAGES = 3;
const UA = "SmartCart/1.0 (wiki title curated)";
const BAD = /(logo|flag|headquarters|fruit tree|malus|orchard|wordmark|signature|seal of|company logo|storefront|googleplex)/i;
const FRUIT = /(apple fruit|malus|apple tree)/i;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function titleFor(p) {
  return WIKI_TITLES[p.imgKey] || `${p.brand} ${String(p.model).replace(/\([^)]*\)/g, "")}`.trim();
}

function fetchJson(url) {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": UA } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume(); return resolve(fetchJson(res.headers.location));
      }
      if (res.statusCode !== 200) { res.resume(); return resolve(null); }
      let raw = ""; res.on("data", (c) => raw += c);
      res.on("end", () => { try { resolve(JSON.parse(raw)); } catch { resolve(null); } });
    }).on("error", () => resolve(null));
  });
}

function download(url) {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": UA, Accept: "image/*" } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume(); return resolve(download(res.headers.location));
      }
      if (res.statusCode !== 200) { res.resume(); return resolve(null); }
      const chunks = []; res.on("data", (c) => chunks.push(c));
      res.on("end", () => {
        const buf = Buffer.concat(chunks);
        resolve(buf.length >= MIN_BYTES ? buf : null);
      });
    }).on("error", () => resolve(null));
  });
}

function reject(p, text) {
  const t = String(text || "").toLowerCase();
  if (BAD.test(t)) return true;
  if (p.brand.toLowerCase() === "apple" && FRUIT.test(t)) return true;
  return false;
}

async function wikiImages(p) {
  const title = titleFor(p);
  const urls = [];
  const enc = encodeURIComponent(title.replace(/ /g, "_"));
  const sum = await fetchJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${enc}`);
  if (sum?.thumbnail?.source && !reject(p, sum.title + sum.thumbnail.source)) urls.push(sum.thumbnail.source);
  const api = `https://en.wikipedia.org/w/api.php?action=query&generator=images&titles=${enc}&gimlimit=25&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=900&format=json`;
  const data = await fetchJson(api);
  for (const page of Object.values(data?.query?.pages || {})) {
    const name = String(page.title || "").replace(/^File:/i, "");
    const info = page.imageinfo?.[0];
    const url = info?.thumburl || info?.url;
    if (!url) continue;
    const meta = `${name} ${info?.extmetadata?.ImageDescription?.value || ""}`;
    if (reject(p, meta)) continue;
    if (!urls.includes(url)) urls.push(url);
  }
  return urls;
}

async function run() {
  fs.mkdirSync(PHOTOS_DIR, { recursive: true });
  const verified = {};
  const usedHashes = new Map();
  let ok = 0, skip = 0;

  for (let i = 0; i < CATALOG.length; i++) {
    const p = CATALOG[i];
    process.stdout.write(`[${i + 1}/${CATALOG.length}] ${p.imgKey} ... `);
    const candidates = await wikiImages(p);
    const files = [], alts = [], types = ["front", "rear", "angle"];
    let n = 0;
    for (const url of candidates) {
      if (n >= MIN_IMAGES) break;
      const buf = await download(url);
      if (!buf) continue;
      const hash = crypto.createHash("md5").update(buf).digest("hex");
      if (usedHashes.has(hash)) continue;
      n++;
      const dest = path.join(PHOTOS_DIR, `${p.imgKey}-${n}.jpg`);
      fs.writeFileSync(dest, buf);
      usedHashes.set(hash, p.imgKey);
      files.push(`/products/photos/${p.imgKey}-${n}.jpg`);
      alts.push(`${p.name} ${types[n - 1]}`);
    }
    if (files.length >= MIN_IMAGES) {
      verified[p.imgKey] = { brand: p.brand, model: p.model, name: p.name, subcategory: p.subcategory, files, alts, types: types.slice(0, files.length) };
      ok++;
      console.log(`OK (${files.length})`);
    } else {
      skip++;
      console.log(`SKIP (${files.length})`);
    }
    await sleep(400);
  }

  fs.writeFileSync(MANIFEST, JSON.stringify({ _policy: "Wiki title curated, 3 images, MD5 dedup", _photosDir: "frontend/public/products/photos/", verified }, null, 2), "utf8");
  console.log(`\nVerified: ${ok}/${CATALOG.length}, skipped: ${skip}`);
}

if (require.main === module) run().catch((e) => { console.error(e); process.exit(1); });
