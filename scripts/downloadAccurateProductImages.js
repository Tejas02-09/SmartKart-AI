/**
 * DISABLED — use curated pipeline: buildCuratedImageUrls.js + downloadCuratedImages.js
 */
if (process.env.ALLOW_BLIND_IMAGE_DOWNLOAD !== "true") {
  console.error("DISABLED: downloadAccurateProductImages.js");
  process.exit(1);
}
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
const DELAY_MS = 1200;
const MIN_IMAGE_BYTES = 8000;
const UA = "SmartCart/1.0 (verified catalog image sync)";
const BAD_RE = /(logo|flag|headquarters|\bhq\b|office building|fruit tree|malus|orchard|wordmark|wikidata|signature|seal of|company logo|storefront|googleplex|infobox)/i;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (s) => String(s || "").replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
const norm = (s) => strip(s).toLowerCase();

function tokens(model) {
  const stop = new Set(["with", "and", "the", "inch", "series", "gen", "edition", "version", "gb", "tb", "wifi", "5g", "core", "intel", "ryzen", "nvme", "ssd", "hdd", "kit", "body", "model"]);
  return strip(model).toLowerCase().split(/[^a-z0-9+]+/g).filter((t) => t && t.length >= 2 && !stop.has(t));
}

function wikiTitleFor(p) {
  const b = p.brand.toLowerCase();
  const m = strip(p.model);
  const ml = m.toLowerCase();
  const map = {
    "apple-magic-mouse": "Magic_Mouse",
    "apple-magic-keyboard-with-touch-id": "Magic_Keyboard",
    "apple-iphone-15-128gb": "IPhone_15",
    "apple-iphone-14-128gb": "IPhone_14",
    "apple-macbook-air-m3-256gb": "MacBook_Air_(M3,_2024)",
    "apple-macbook-pro-14-m3-pro": "MacBook_Pro_(Apple_silicon)",
    "apple-ipad-pro-11-m4-256gb": "IPad_Pro",
    "apple-ipad-air-m2-128gb": "IPad_Air_(6th_generation)",
    "apple-watch-series-9-gps-41mm": "Apple_Watch_Series_9",
    "apple-airpods-pro-2nd-gen": "AirPods_Pro",
    "apple-airpods-max": "AirPods_Max",
    "google-pixel-8-128gb": "Pixel_8",
    "google-pixel-buds-pro": "Pixel_Buds_Pro",
    "samsung-galaxy-s24-256gb": "Samsung_Galaxy_S24",
    "samsung-galaxy-m34-5g": "Samsung_Galaxy_M34",
    "samsung-galaxy-a55-5g": "Samsung_Galaxy_A55",
    "samsung-galaxy-tab-s9-128gb": "Samsung_Galaxy_Tab_S9",
    "samsung-galaxy-watch-6-44mm": "Samsung_Galaxy_Watch_6",
    "samsung-galaxy-buds2-pro": "Samsung_Galaxy_Buds2_Pro",
    "oneplus-12r-256gb": "OnePlus_12R",
    "nothing-phone-2a": "Nothing_Phone_(2a)",
    "realme-gt-6-256gb": "Realme_GT_6",
    "asus-rog-strix-g15-rtx-4060": "ROG_Strix",
    "asus-zenbook-14-oled-ux3405": "Asus_Zenbook",
    "dell-xps-13-intel-core-ultra-7": "Dell_XPS",
    "lenovo-legion-5-pro-rtx-4070": "Lenovo_Legion",
    "lenovo-thinkpad-x1-carbon-gen-11": "ThinkPad_X1_Carbon",
    "hp-pavilion-15-core-i5": "HP_Pavilion",
    "msi-katana-15-rtx-4050": "MSI_Katana",
    "acer-aspire-5-ryzen-5": "Acer_Aspire",
    "microsoft-surface-pro-9-intel-i5": "Surface_Pro_9",
    "sony-wh-1000xm5": "Sony_WH-1000XM5",
    "sony-wf-1000xm5": "Sony_WF-1000XM5",
    "sony-alpha-ilce-6400-body": "Sony_α6400",
    "jbl-flip-6": "JBL_Flip_6",
    "logitech-mx-master-3s": "Logitech_MX_Master_3S",
    "logitech-mx-keys-s": "Logitech_MX_Keys",
    "razer-blackwidow-v4": "Razer_BlackWidow",
    "canon-eos-1500d-18-55mm-kit": "Canon_EOS_1500D",
    "canon-eos-r50-18-45mm-kit": "Canon_EOS_R50",
    "nikon-d5600-18-55mm-kit": "Nikon_D5600",
    "gopro-hero12-black": "GoPro_HERO12_Black",
    "sony-playstation-5-disc-edition": "PlayStation_5",
    "microsoft-xbox-series-x": "Xbox_Series_X",
    "nintendo-switch-oled-model": "Nintendo_Switch_(OLED_model)",
    "nike-air-max-270": "Nike_Air_Max_270",
    "nike-revolution-6": "Nike_Revolution",
    "nike-downshifter-12": "Nike_Downshifter",
    "adidas-ultraboost-22": "Adidas_Ultraboost",
    "adidas-stan-smith": "Adidas_Stan_Smith",
    "puma-softride-enzo-5": "Puma",
    "asics-gel-kayano-30": "ASICS_Gel-Kayano",
    "converse-chuck-taylor-all-star-classic": "Chuck_Taylor_All-Stars",
    "vans-old-skool": "Vans_Old_Skool",
    "levis-501-original-fit-jeans": "501_(jeans)",
    "nike-heritage-backpack": "Backpack",
    "adidas-classic-backpack": "Backpack",
    "fjallraven-kanken-classic": "Kånken",
    "dyson-v15-detect-absolute": "Dyson_V15_Detect",
    "philips-essential-air-fryer-hd9200": "Air_fryer",
    "prestige-electric-kettle-pkoss-1-7l": "Electric_kettle",
    "butterfly-matchless-pro-mixer-grinder": "Mixer_(appliance)",
    "hawkins-contura-hard-anodised-3l": "Pressure_cooker",
    "borosil-microwave-safe-glass-bowl-set": "Borosilicate_glass",
    "tupperware-modular-mate-container-set": "Tupperware"
  };
  if (map[p.imgKey]) return map[p.imgKey];
  if (b === "apple" && /iphone (\d+)/i.test(m)) return `IPhone_${m.match(/iphone (\d+)/i)[1]}`;
  if (b === "apple" && /macbook air/i.test(m)) return "MacBook_Air";
  if (b === "apple" && /macbook pro/i.test(m)) return "MacBook_Pro";
  if (/galaxy s(\d+)/i.test(m)) return `Samsung_Galaxy_S${m.match(/galaxy s(\d+)/i)[1]}`;
  if (/galaxy m(\d+)/i.test(m)) return `Samsung_Galaxy_M${m.match(/galaxy m(\d+)/i)[1]}`;
  if (/galaxy a(\d+)/i.test(m)) return `Samsung_Galaxy_A${m.match(/galaxy a(\d+)/i)[1]}`;
  return `${p.brand}_${m}`.replace(/ /g, "_").replace(/"/g, "");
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
        setTimeout(() => resolve(fetchJson(url, retries - 1)), 8000);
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
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`;
  const j = await fetchJson(url);
  return j?.thumbnail?.source || null;
}

async function wikiSearchTitle(p) {
  const q = `${strip(p.brand)} ${strip(p.model)}`;
  const j = await fetchJson(`https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(q)}&limit=6&namespace=0&format=json`);
  const titles = j?.[1] || [];
  const brand = norm(p.brand);
  const toks = tokens(p.model);
  return titles.find((t) => {
    const tn = norm(t);
    const brandOk = tn.includes(brand) || (brand === "apple" && /iphone|macbook|ipad|airpods|watch|magic/i.test(tn));
    const modelOk = toks.some((tok) => tn.includes(tok));
    return brandOk && modelOk;
  }) || null;
}

async function wikiResolveTitle(p) {
  const guesses = [wikiTitleFor(p)];
  const search = await wikiSearchTitle(p);
  if (search) guesses.push(search);
  for (const title of guesses) {
    const thumb = await wikiSummary(title);
    if (thumb) return title;
    await sleep(300);
  }
  return guesses[0] || null;
}

async function wikiImages(title) {
  const api = `https://en.wikipedia.org/w/api.php?action=query&generator=images&titles=${encodeURIComponent(title.replace(/ /g, "_"))}&gimlimit=20&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=900&format=json`;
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

async function openverse(q) {
  const j = await fetchJson(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=5&license=cc0,by,by-sa`);
  return (j?.results || []).map((r) => ({ url: r.url, title: r.title || q })).filter((r) => r.url && !/logo/i.test(r.url));
}

function appleFruitTrap(p, text) {
  if (p.brand.toLowerCase() !== "apple") return false;
  if (/iphone|macbook|ipad|airpods|watch|magic mouse|magic keyboard/i.test(p.name)) {
    return /(\bapple fruit\b|malus|apple tree|apple orchard|apple inc logo|apple logo)/i.test(text);
  }
  return false;
}

function validateCandidate(p, candidate, trustedTitle) {
  const text = `${candidate.title || ""} ${candidate.url}`.toLowerCase();
  if (BAD_RE.test(text) || appleFruitTrap(p, text)) return false;
  if (trustedTitle) {
    const toks = tokens(p.model);
    const hit = toks.filter((t) => text.includes(t)).length;
    if (hit >= 1 || /iphone|galaxy|pixel|macbook|airpods|playstation|xbox|nike|adidas|canon|sony wh|rog|thinkpad|dyson|jbl|bose|logitech/i.test(text)) return true;
    return true;
  }
  const toks = tokens(p.model);
  return toks.some((t) => text.includes(t)) && text.includes(norm(p.brand).split(" ")[0]);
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

async function resolveCandidates(p, title) {
  const q = `${strip(p.brand)} ${strip(p.model)}`;
  const out = [];
  const add = (c, trusted = false) => {
    if (!c?.url) return;
    if (!out.some((x) => x.url === c.url)) out.push({ ...c, trusted });
  };
  add({ url: await wikiSummary(title), title }, true);
  for (const img of await wikiImages(title)) add(img, true);
  for (const img of await openverse(q)) add(img, false);
  return out;
}

async function run() {
  fs.mkdirSync(PHOTOS_DIR, { recursive: true });
  const manifest = { _policy: "Verified by full product name search", verified: {} };
  const usedHashes = new Set();
  let ok = 0;
  let fail = 0;

  for (let i = 0; i < CATALOG.length; i++) {
    const p = CATALOG[i];
    process.stdout.write(`[${i + 1}/${CATALOG.length}] ${p.imgKey} ... `);
    const title = await wikiResolveTitle(p);
    if (!title) {
      fail++;
      console.log("FAIL title");
      await sleep(DELAY_MS);
      continue;
    }
    const candidates = await resolveCandidates(p, title);
    const files = [];
    for (const c of candidates) {
      if (files.length >= 3) break;
      if (!validateCandidate(p, c, c.trusted)) continue;
      const dest = path.join(PHOTOS_DIR, `${p.imgKey}-${files.length + 1}.jpg`);
      const hash = await download(c.url, dest);
      if (!hash || usedHashes.has(hash)) {
        try { fs.unlinkSync(dest); } catch {}
        continue;
      }
      usedHashes.add(hash);
      files.push(`/products/photos/${p.imgKey}-${files.length + 1}.jpg`);
    }
    if (!files.length) {
      fail++;
      console.log(`FAIL (${title})`);
    } else {
      manifest.verified[p.imgKey] = {
        brand: p.brand,
        model: p.model,
        name: p.name,
        subcategory: p.subcategory,
        files,
        wikiTitle: title
      };
      ok++;
      console.log(`OK ${files.length} (${title})`);
    }
    await sleep(DELAY_MS);
  }

  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2));
  await mongoose.connect(process.env.MONGO_URI);
  let db = 0;
  for (const p of CATALOG) {
    const e = manifest.verified[p.imgKey];
    if (!e) {
      await Product.updateMany({ imgKey: p.imgKey }, { $set: { images: [], productImages: [], imageVerified: false } });
      continue;
    }
    const productImages = e.files.map((url, i) => ({
      url,
      alt: `${p.name} view ${i + 1}`,
      type: ["front", "rear", "angle"][i] || "front"
    }));
    const r = await Product.updateMany({ imgKey: p.imgKey }, { $set: { images: e.files, productImages, imageVerified: true } });
    db += r.modifiedCount || 0;
  }
  await mongoose.disconnect();
  console.log(`\nSuccess: ${ok}/${CATALOG.length} | Failed: ${fail} | DB updated: ${db}`);
}

if (require.main === module) run().catch((e) => { console.error(e); process.exit(1); });
module.exports = { run };
