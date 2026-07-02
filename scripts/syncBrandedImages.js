/**
 * DISABLED — Wikipedia auto-download attached random/unrelated product photos.
 * Use admin upload + manifest entry when a photo is manually verified correct.
 */
console.error("syncBrandedImages.js is PERMANENTLY DISABLED.");
console.error("Use admin product upload after manual image verification.");
process.exit(1);

require("dotenv").config();

const fs = require("fs");
const path = require("path");
const https = require("https");
const crypto = require("crypto");
const mongoose = require("mongoose");
const { CATALOG } = require("./productCatalog");
const Product = require("../models/product");

const PHOTOS_DIR = path.join(__dirname, "../frontend/public/products/photos");
const MANIFEST = path.join(__dirname, "verifiedProductImages.json");
const DELAY_MS = 450;
const MIN_IMAGE_BYTES = 6000;
const UA = "SmartCart/1.0 (branded catalog images)";
const BAD_RE = /(logo|flag|headquarters|\bhq\b|office building|fruit tree|malus|orchard|wordmark|wikidata|signature|seal of|company logo|storefront|googleplex|infobox)/i;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (s) => String(s || "").replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
const norm = (s) => strip(s).toLowerCase();

function loadExistingManifest() {
  try {
    const raw = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
    return raw.verified || {};
  } catch {
    return {};
  }
}

function tokens(model) {
  const stop = new Set(["with", "and", "the", "inch", "series", "gen", "edition", "version", "gb", "tb", "wifi", "5g", "core", "intel", "ryzen", "nvme", "ssd", "hdd", "kit", "body", "model", "mm", "kg", "l"]);
  return strip(model).toLowerCase().split(/[^a-z0-9+]+/g).filter((t) => t && t.length >= 2 && !stop.has(t));
}

function titleGuesses(p) {
  const name = p.name || `${p.brand} ${p.model}`.trim();
  const guesses = [name, `${p.brand} ${strip(p.model)}`, strip(p.model)];

  const map = {
    "samsung-galaxy-m34-5g": "Samsung Galaxy M34 5G",
    "oneplus-12r-256gb": "OnePlus 12R",
    "apple-iphone-14-128gb": "iPhone 14",
    "realme-gt-6-256gb": "Realme GT 6",
    "asus-rog-strix-g15-rtx-4060": "ROG Strix G15",
    "apple-macbook-pro-14-m3-pro": "MacBook Pro (14-inch, M3 Pro, 2023)",
    "asus-zenbook-14-oled-ux3405": "Asus Zenbook 14 OLED",
    "samsung-galaxy-tab-s9-128gb": "Samsung Galaxy Tab S9",
    "apple-ipad-air-m2-128gb": "iPad Air (6th generation)",
    "lenovo-tab-p12-pro": "Lenovo Tab P12 Pro",
    "oneplus-pad-go": "OnePlus Pad Go",
    "redmi-watch-4-active": "Redmi Watch 4 Active",
    "msi-katana-15-rtx-4050": "MSI Katana 15",
    "hp-pavilion-15-core-i5": "HP Pavilion 15",
    "apple-magic-mouse": "Magic Mouse",
    "apple-magic-keyboard-with-touch-id": "Magic Keyboard",
    "nike-heritage-backpack": "Nike Heritage Backpack",
    "adidas-classic-backpack": "Adidas Classic Backpack",
    "jbl-flip-6": "JBL Flip 6",
    "logitech-mx-keys-s": "Logitech MX Keys S",
    "logitech-mx-master-3s": "Logitech MX Master 3S",
    "garmin-forerunner-265": "Garmin Forerunner 265",
    "bose-quietcomfort-45": "Bose QuietComfort 45",
    "sony-wh-1000xm5": "Sony WH-1000XM5",
    "canon-eos-1500d-18-55mm-kit": "Canon EOS 1500D",
    "nikon-d5600-18-55mm-kit": "Nikon D5600",
    "gopro-hero12-black": "GoPro HERO12 Black",
    "dyson-v15-detect-absolute": "Dyson V15 Detect",
    "nike-air-max-270": "Nike Air Max 270",
    "adidas-ultraboost-22": "Adidas Ultraboost 22",
    "adidas-stan-smith": "Adidas Stan Smith",
    "levis-501-original-fit-jeans": "501 Original Fit",
    "fjallraven-kanken-classic": "Kånken",
    "sony-playstation-5-disc-edition": "PlayStation 5",
    "microsoft-xbox-series-x": "Xbox Series X",
    "nintendo-switch-oled-model": "Nintendo Switch (OLED model)"
  };
  if (map[p.imgKey]) guesses.unshift(map[p.imgKey]);

  return [...new Set(guesses.filter(Boolean))];
}

function fetchJson(url, retries = 3) {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": UA } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        resolve(fetchJson(res.headers.location, retries));
        return;
      }
      if (res.statusCode === 429 && retries > 0) {
        res.resume();
        setTimeout(() => resolve(fetchJson(url, retries - 1)), 6000);
        return;
      }
      if (res.statusCode !== 200) {
        res.resume();
        resolve(null);
        return;
      }
      let raw = "";
      res.on("data", (c) => { raw += c; });
      res.on("end", () => {
        try { resolve(JSON.parse(raw)); } catch { resolve(null); }
      });
    }).on("error", () => resolve(null));
  });
}

async function wikiSummary(title) {
  const enc = encodeURIComponent(String(title).replace(/ /g, "_"));
  const j = await fetchJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${enc}`);
  if (!j || j.type === "disambiguation") return null;
  return j.thumbnail?.source ? { url: j.thumbnail.source, title: j.title || title } : null;
}

async function wikiSearchTitles(p) {
  const q = `${p.brand} ${strip(p.model)}`;
  const j = await fetchJson(`https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(q)}&limit=8&namespace=0&format=json`);
  const titles = j?.[1] || [];
  const brand = norm(p.brand);
  const toks = tokens(p.model);
  return titles.filter((t) => {
    const tn = norm(t);
    const brandOk = tn.includes(brand) || (brand === "apple" && /iphone|macbook|ipad|airpods|watch|magic/i.test(tn));
    const modelOk = toks.length === 0 || toks.some((tok) => tn.includes(tok));
    return brandOk && modelOk;
  });
}

async function wikiPageImages(title) {
  const api = `https://en.wikipedia.org/w/api.php?action=query&generator=images&titles=${encodeURIComponent(String(title).replace(/ /g, "_"))}&gimlimit=15&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=900&format=json`;
  const data = await fetchJson(api);
  const out = [];
  for (const page of Object.values(data?.query?.pages || {})) {
    const name = String(page.title || "").replace(/^File:/i, "");
    const info = page.imageinfo?.[0];
    const url = info?.thumburl || info?.url;
    if (!url || /\.svg(\?|$)/i.test(url)) continue;
    const meta = `${name} ${info?.extmetadata?.ImageDescription?.value || ""}`;
    if (BAD_RE.test(meta)) continue;
    out.push({ url, title: name });
  }
  return out;
}

function appleFruitTrap(p, text) {
  if (p.brand.toLowerCase() !== "apple") return false;
  if (/iphone|macbook|ipad|airpods|watch|magic/i.test(p.name)) {
    return /(\bapple fruit\b|malus|apple tree|apple orchard|apple inc logo|apple logo)/i.test(text);
  }
  return false;
}

function okCandidate(p, c) {
  const text = `${c.title || ""} ${c.url}`.toLowerCase();
  if (BAD_RE.test(text) || appleFruitTrap(p, text)) return false;
  return true;
}

function md5(buf) {
  return crypto.createHash("md5").update(buf).digest("hex");
}

function download(url, dest) {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": UA, Accept: "image/*" } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        download(res.headers.location, dest).then(resolve);
        return;
      }
      if (res.statusCode !== 200) {
        res.resume();
        resolve(null);
        return;
      }
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => {
        const buf = Buffer.concat(chunks);
        if (buf.length < MIN_IMAGE_BYTES) return resolve(null);
        fs.writeFileSync(dest, buf);
        resolve(md5(buf));
      });
    }).on("error", () => resolve(null));
  });
}

async function resolveTitleAndCandidates(p) {
  const titles = [...titleGuesses(p)];
  for (const t of await wikiSearchTitles(p)) {
    if (!titles.includes(t)) titles.push(t);
  }

  for (const title of titles) {
    const candidates = [];
    const summary = await wikiSummary(title);
    if (summary) candidates.push(summary);
    for (const img of await wikiPageImages(title)) candidates.push(img);
    const valid = candidates.filter((c) => okCandidate(p, c));
    if (valid.length) return { title, candidates: valid };
    await sleep(200);
  }
  return { title: titles[0] || null, candidates: [] };
}

async function syncProduct(p, usedHashes) {
  const dest1 = path.join(PHOTOS_DIR, `${p.imgKey}-1.jpg`);
  const dest2 = path.join(PHOTOS_DIR, `${p.imgKey}-2.jpg`);

  const { title, candidates } = await resolveTitleAndCandidates(p);
  if (!candidates.length) return null;

  const files = [];
  for (const c of candidates) {
    if (files.length >= 2) break;
    const dest = files.length === 0 ? dest1 : dest2;
    const hash = await download(c.url, dest);
    if (!hash) continue;
    if (usedHashes.has(hash)) {
      try { fs.unlinkSync(dest); } catch {}
      continue;
    }
    usedHashes.add(hash);
    files.push(`/products/photos/${p.imgKey}-${files.length + 1}.jpg`);
  }

  if (!files.length) return null;
  return {
    brand: p.brand,
    model: p.model,
    name: p.name,
    subcategory: p.subcategory,
    files,
    wikiTitle: title
  };
}

async function run() {
  fs.mkdirSync(PHOTOS_DIR, { recursive: true });
  const verified = loadExistingManifest();
  const usedHashes = new Set();

  for (const entry of Object.values(verified)) {
    for (const url of entry.files || []) {
      const abs = path.join(PHOTOS_DIR, path.basename(url));
      if (fs.existsSync(abs)) usedHashes.add(md5(fs.readFileSync(abs)));
    }
  }

  let ok = 0;
  let skip = 0;
  let fail = 0;

  for (let i = 0; i < CATALOG.length; i++) {
    const p = CATALOG[i];
    process.stdout.write(`[${i + 1}/${CATALOG.length}] ${p.imgKey} ... `);

    const existing = verified[p.imgKey];
    const dest1 = path.join(PHOTOS_DIR, `${p.imgKey}-1.jpg`);
    if (existing?.files?.length && fs.existsSync(dest1)) {
      skip++;
      console.log("SKIP (already verified)");
      continue;
    }

    const entry = await syncProduct(p, usedHashes);
    if (entry) {
      verified[p.imgKey] = entry;
      ok++;
      console.log(`OK ${entry.files.length} (${entry.wikiTitle})`);
    } else {
      fail++;
      console.log("FAIL");
    }
    await sleep(DELAY_MS);
  }

  fs.writeFileSync(MANIFEST, JSON.stringify({
    _policy: "Branded images from Wikipedia full product name search",
    _photosDir: "frontend/public/products/photos/",
    _urlPattern: "/products/photos/{imgKey}-1.jpg",
    verified
  }, null, 2));

  await mongoose.connect(process.env.MONGO_URI);
  let dbVerified = 0;
  for (const p of CATALOG) {
    const e = verified[p.imgKey];
    if (!e?.files?.length) {
      await Product.updateMany({ imgKey: p.imgKey }, { $set: { images: [], productImages: [], imageVerified: false } });
      continue;
    }
    const productImages = e.files.map((url, i) => ({
      url,
      alt: `${p.name} view ${i + 1}`,
      type: ["front", "rear"][i] || "front"
    }));
    await Product.updateMany({ imgKey: p.imgKey }, { $set: { images: e.files, productImages, imageVerified: true } });
    dbVerified++;
  }
  await mongoose.disconnect();

  console.log(`\nDownloaded: ${ok} | Skipped: ${skip} | Failed: ${fail}`);
  console.log(`Verified in DB: ${dbVerified}/${CATALOG.length}`);
  console.log(`Photos folder: ${PHOTOS_DIR}`);
}

if (require.main === module) run().catch((e) => { console.error(e); process.exit(1); });
module.exports = { run };
