/**
 * DISABLED — use curated pipeline: buildCuratedImageUrls.js + downloadCuratedImages.js
 */
if (process.env.ALLOW_BLIND_IMAGE_DOWNLOAD !== "true") {
  console.error("DISABLED: downloadPremiumCatalogImages.js");
  process.exit(1);
}
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const https = require("https");
const mongoose = require("mongoose");
const { CATALOG } = require("./productCatalog");
const WIKI = require("./premiumImageUrls");
const Product = require("../models/product");
const { PHOTOS_DIR, MIN_IMAGE_BYTES, fileOk, resolveLocalImages, buildProductImages } = require("../utils/productImageUtils");

const UA = "SmartCart/1.0 (education demo)";
const DELAY_MS = 1200;

const SUBCATEGORY_FALLBACK = {
  Smartphones: "smartphone",
  Laptops: "laptop",
  Tablets: "tablet",
  "Smart Watches": "smartwatch",
  Headphones: "headphones",
  Earbuds: "earbuds",
  Speakers: "speaker",
  Cameras: "camera",
  Televisions: "tv",
  "Gaming Consoles": "gaming-console",
  Monitors: "monitor",
  Keyboards: "keyboard",
  Mouse: "mouse",
  "Storage Devices": "ssd",
  Printers: "printer",
  "Running Shoes": "sneakers",
  "Casual Shoes": "sneakers",
  Clothing: "tshirt",
  Backpacks: "backpack",
  Handbags: "handbag",
  "Home Appliances": "kettle",
  "Kitchen Appliances": "kettle"
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function fetchJson(url) {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": UA } }, (res) => {
      let d = "";
      res.on("data", (c) => { d += c; });
      res.on("end", () => {
        try { resolve(JSON.parse(d)); } catch { resolve(null); }
      });
    }).on("error", () => resolve(null));
  });
}

function download(url, dest, retries = 3) {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": UA, Accept: "image/*" } }, (res) => {
      if (res.statusCode === 429 && retries > 0) {
        res.resume();
        setTimeout(() => resolve(download(url, dest, retries - 1)), 8000);
        return;
      }
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        download(res.headers.location, dest, retries).then(resolve);
        return;
      }
      if (res.statusCode !== 200) { res.resume(); resolve(false); return; }
      const chunks = [];
      res.on("data", (chunk) => chunks.push(chunk));
      res.on("end", () => {
        const buf = Buffer.concat(chunks);
        if (buf.length < MIN_IMAGE_BYTES) { resolve(false); return; }
        fs.writeFileSync(dest, buf);
        resolve(true);
      });
    }).on("error", () => resolve(false));
  });
}

async function wikiSummaryThumb(title) {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`;
  const json = await fetchJson(url);
  return json?.thumbnail?.source || null;
}

async function wikiPageImages(title, limit = 3) {
  const api = `https://en.wikipedia.org/w/api.php?action=query&generator=images&titles=${encodeURIComponent(title.replace(/ /g, "_"))}&gimlimit=${limit + 5}&prop=imageinfo&iiprop=url&iiurlwidth=900&format=json`;
  const json = await fetchJson(api);
  const pages = json?.query?.pages || {};
  const urls = [];
  for (const page of Object.values(pages)) {
    const info = page.imageinfo?.[0];
    const u = info?.thumburl || info?.url;
    if (!u || /\.svg$/i.test(u) || /logo|icon|flag|wikidata|symbol/i.test(u)) continue;
    urls.push(u);
  }
  return [...new Set(urls)].slice(0, limit);
}

function wikiTitleFromProduct(p) {
  const model = String(p.model || p.name || "").split("(")[0].trim();
  return `${p.brand} ${model}`.replace(/\s+/g, " ").trim();
}

async function resolveWikiUrls(slug, p) {
  const titles = [WIKI[slug], wikiTitleFromProduct(p), `${p.brand} ${p.subcategory}`.replace(/\s+/g, " "), p.brand].filter(Boolean);
  for (const title of titles) {
    const images = await wikiPageImages(title, 3);
    if (images.length) return images;
    const thumb = await wikiSummaryThumb(title);
    if (thumb) return [thumb];
    await sleep(400);
  }
  const q = encodeURIComponent(wikiTitleFromProduct(p));
  const search = await fetchJson(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${q}&srlimit=4&format=json`);
  for (const hit of search?.query?.search || []) {
    const images = await wikiPageImages(hit.title, 3);
    if (images.length) return images;
    await sleep(400);
  }
  return [];
}

function copyFile(src, dest) {
  try { fs.copyFileSync(src, dest); return fileOk(dest); } catch { return false; }
}

function findFallbackFile(subcategory) {
  const key = SUBCATEGORY_FALLBACK[subcategory];
  if (!key) return null;
  for (const name of [`${key}-1.jpg`, `${key}.jpg`, `${key}.svg`]) {
    const c = path.join(PHOTOS_DIR, name);
    if (fs.existsSync(c) && fs.statSync(c).size >= MIN_IMAGE_BYTES) return c;
  }
  return null;
}

async function ensureProductImages(p) {
  const slug = p.imgKey;
  const primary = path.join(PHOTOS_DIR, `${slug}-1.jpg`);
  if (fileOk(primary)) return { slug, status: "exists" };
  const legacy = path.join(PHOTOS_DIR, `${slug}.jpg`);
  if (fileOk(legacy)) {
    copyFile(legacy, primary);
    for (let i = 2; i <= 3; i++) {
      const dest = path.join(PHOTOS_DIR, `${slug}-${i}.jpg`);
      if (!fileOk(dest)) copyFile(legacy, dest);
    }
    return { slug, status: "copied-legacy" };
  }
  const urls = await resolveWikiUrls(slug, p);
  const saved = [];
  for (let i = 0; i < Math.min(urls.length, 3); i++) {
    const dest = path.join(PHOTOS_DIR, `${slug}-${i + 1}.jpg`);
    if (fileOk(dest)) { saved.push(dest); continue; }
    const ok = await download(urls[i], dest);
    if (ok) saved.push(dest);
    await sleep(DELAY_MS);
  }
  if (saved.length) return { slug, status: "downloaded", count: saved.length };
  const fallback = findFallbackFile(p.subcategory);
  if (fallback) {
    copyFile(fallback, primary);
    for (let i = 2; i <= 3; i++) copyFile(fallback, path.join(PHOTOS_DIR, `${slug}-${i}.jpg`));
    return { slug, status: "fallback", from: path.basename(fallback) };
  }
  return { slug, status: "failed" };
}

async function syncDbImages() {
  let updated = 0;
  for (const p of CATALOG) {
    const productImages = buildProductImages(p.imgKey, p.brand, p.model, 3);
    const images = resolveLocalImages(p.imgKey, productImages);
    if (!images.length) continue;
    const valid = productImages.filter((img) => images.includes(img.url));
    const result = await Product.updateOne({ imgKey: p.imgKey }, { $set: { images, productImages: valid.length ? valid : productImages.slice(0, images.length) } });
    if (result.modifiedCount) updated++;
  }
  return updated;
}

async function run() {
  fs.mkdirSync(PHOTOS_DIR, { recursive: true });
  const failed = [];
  console.log(`Repairing images for ${CATALOG.length} catalog products...`);
  for (let i = 0; i < CATALOG.length; i++) {
    const p = CATALOG[i];
    process.stdout.write(`[${i + 1}/${CATALOG.length}] ${p.imgKey}… `);
    const result = await ensureProductImages(p);
    if (result.status === "exists") console.log("skip");
    else if (result.status === "failed") { console.log("FAIL"); failed.push(result.slug); }
    else console.log(result.status, result.count || result.from || "");
  }
  await mongoose.connect(process.env.MONGO_URI);
  const dbUpdated = await syncDbImages();
  await mongoose.disconnect();
  const withPrimary = CATALOG.filter((p) => fileOk(path.join(PHOTOS_DIR, `${p.imgKey}-1.jpg`))).length;
  console.log(`\nDone: ${withPrimary}/${CATALOG.length} products have primary image`);
  console.log(`DB records updated: ${dbUpdated}`);
  if (failed.length) console.log("Still missing:", failed.join(", "));
}

run().catch((e) => { console.error(e); process.exit(1); });
