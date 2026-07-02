/**
 * DISABLED by default — blind Wikipedia search caused wrong images (Nike/Adidas, apple fruit).
 * Use curated pipeline instead:
 *   node scripts/buildCuratedImageUrls.js
 *   node scripts/downloadCuratedImages.js
 *
 * To run this legacy script (NOT recommended): ALLOW_BLIND_IMAGE_DOWNLOAD=true node scripts/downloadStrictVerifiedImages.js
 */
if (process.env.ALLOW_BLIND_IMAGE_DOWNLOAD !== "true") {
  console.error("DISABLED: downloadStrictVerifiedImages.js — use downloadCuratedImages.js");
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
const DELAY_MS = 500;
const MIN_BYTES = 8000;
const UA = "SmartCart/1.0 (strict verified images)";

const BAD_TEXT = /(logo|flag|headquarters|\bhq\b|office building|fruit tree|malus domestica|apple orchard|wordmark|wikidata|signature|seal of|company logo|storefront|googleplex|infobox)/i;
const FRUIT_TEXT = /(apple fruit|malus|apple tree|apple orchard|red apple|green apple)/i;

const WIKI_TITLE = {
  "apple-magic-mouse": "Magic Mouse",
  "apple-magic-keyboard-with-touch-id": "Magic Keyboard",
  "apple-iphone-15-128gb": "iPhone 15",
  "apple-iphone-14-128gb": "iPhone 14",
  "apple-macbook-air-m3-256gb": "MacBook Air (Apple silicon)",
  "apple-macbook-pro-14-m3-pro": "MacBook Pro (Apple silicon)",
  "apple-ipad-pro-11-m4-256gb": "iPad Pro (6th generation)",
  "apple-ipad-air-m2-128gb": "iPad Air (6th generation)",
  "apple-watch-series-9-gps-41mm": "Apple Watch Series 9",
  "apple-airpods-pro-2nd-gen": "AirPods Pro",
  "apple-airpods-max": "AirPods Max",
  "samsung-galaxy-m34-5g": "Samsung Galaxy M34 5G",
  "samsung-galaxy-s24-256gb": "Samsung Galaxy S24",
  "samsung-galaxy-a55-5g": "Samsung Galaxy A55 5G",
  "samsung-galaxy-tab-s9-128gb": "Samsung Galaxy Tab S9",
  "samsung-galaxy-watch-6-44mm": "Samsung Galaxy Watch 6",
  "samsung-galaxy-buds2-pro": "Samsung Galaxy Buds2 Pro",
  "google-pixel-8-128gb": "Pixel 8",
  "google-pixel-buds-pro": "Pixel Buds Pro",
  "oneplus-12r-256gb": "OnePlus 12R",
  "oneplus-pad-go": "OnePlus Pad 2",
  "oneplus-buds-pro-2": "OnePlus Buds Pro 2",
  "nothing-phone-2a": "Nothing Phone (2a)",
  "nothing-ear-2": "Nothing Ear (2)",
  "realme-gt-6-256gb": "Realme GT 6",
  "asus-rog-strix-g15-rtx-4060": "ROG Strix G15",
  "asus-zenbook-14-oled-ux3405": "Asus Zenbook 14 OLED",
  "asus-rog-swift-pg27aqdm-oled": "ASUS ROG Swift PG27AQDM",
  "dell-xps-13-intel-core-ultra-7": "Dell XPS 13",
  "dell-ultrasharp-u2723qe-27": "Dell UltraSharp U2723QE",
  "lenovo-legion-5-pro-rtx-4070": "Lenovo Legion 5 Pro",
  "lenovo-thinkpad-x1-carbon-gen-11": "ThinkPad X1 Carbon",
  "lenovo-tab-p12-pro": "Lenovo Tab P12 Pro",
  "hp-pavilion-15-core-i5": "HP Pavilion 15",
  "msi-katana-15-rtx-4050": "MSI Katana 15",
  "acer-aspire-5-ryzen-5": "Acer Aspire 5",
  "acer-nitro-xv272u-v3-27": "Acer Nitro XV272U",
  "microsoft-surface-pro-9-intel-i5": "Surface Pro 9",
  "sony-wh-1000xm5": "Sony WH-1000XM5",
  "sony-wf-1000xm5": "Sony WF-1000XM5",
  "sony-wh-ch720n": "Sony WH-CH720N",
  "sony-alpha-ilce-6400-body": "Sony Alpha a6400",
  "sony-bravia-xr-a80l-55-oled": "Sony BRAVIA XR A80L",
  "sony-srs-xb43": "Sony SRS-XB43",
  "sony-playstation-5-disc-edition": "PlayStation 5",
  "sony-playstation-5-digital-edition": "PlayStation 5 Digital Edition",
  "bose-quietcomfort-45": "Bose QuietComfort 45",
  "bose-soundlink-revolve-ii": "Bose SoundLink Revolve II",
  "sennheiser-hd-660s2": "Sennheiser HD 660S2",
  "audio-technica-ath-m50x": "Audio-Technica ATH-M50x",
  "jbl-flip-6": "JBL Flip 6",
  "jbl-tune-770nc": "JBL Tune 770NC",
  "jbl-live-pro-2-tws": "JBL Live Pro 2",
  "beats-studio-pro": "Beats Studio Pro",
  "logitech-mx-master-3s": "Logitech MX Master 3S",
  "logitech-mx-keys-s": "Logitech MX Keys S",
  "logitech-g502-x-lightspeed": "Logitech G502 X Lightspeed",
  "razer-blackwidow-v4": "Razer BlackWidow V4",
  "razer-deathadder-v3-pro": "Razer DeathAdder V3 Pro",
  "keychron-k8-pro": "Keychron K8 Pro",
  "corsair-k70-rgb-pro": "Corsair K70 RGB PRO",
  "canon-eos-1500d-18-55mm-kit": "Canon EOS 1500D",
  "canon-eos-r50-18-45mm-kit": "Canon EOS R50",
  "canon-pixma-g3010-refillable": "Canon PIXMA G3010",
  "nikon-d5600-18-55mm-kit": "Nikon D5600",
  "gopro-hero12-black": "GoPro HERO12 Black",
  "dji-osmo-action-4": "DJI Osmo Action 4",
  "fujifilm-x-t30-ii-body": "Fujifilm X-T30 II",
  "panasonic-lumix-gh6-body": "Panasonic Lumix GH6",
  "microsoft-xbox-series-x": "Xbox Series X",
  "nintendo-switch-oled-model": "Nintendo Switch (OLED model)",
  "lg-65-oled-c3-4k-smart-tv": "LG OLED C3",
  "lg-ultrafine-27-4k-27up850k": "LG UltraFine 27UP850",
  "samsung-55-crystal-4k-uhd-cu8000": "Samsung Crystal UHD",
  "samsung-odyssey-g7-32-curved": "Samsung Odyssey G7",
  "samsung-990-pro-1tb-nvme-ssd": "Samsung 990 PRO",
  "samsung-rt34t4513s8-260l-refrigerator": "Samsung RT34",
  "xiaomi-mi-tv-5x-43": "Xiaomi Mi TV 5X",
  "oneplus-55-u1s-4k-android-tv": "OnePlus U1S",
  "tcl-55-c645-qled-4k-google-tv": "TCL C645",
  "benq-mobiuz-ex2710q-27": "BenQ MOBIUZ EX2710Q",
  "wd-black-sn850x-2tb-nvme-ssd": "WD Black SN850X",
  "crucial-x9-pro-2tb-portable-ssd": "Crucial X9 Pro",
  "seagate-expansion-4tb-external-hdd": "Seagate Expansion Desktop",
  "sandisk-extreme-pro-256gb-sdxc": "SanDisk Extreme PRO",
  "hp-laserjet-pro-mfp-m126nw": "HP LaserJet Pro MFP M126nw",
  "epson-ecotank-l3250-a4-wi-fi": "Epson EcoTank L3250",
  "brother-dcp-l2520d-laser": "Brother DCP-L2520D",
  "nike-air-max-270": "Nike Air Max 270",
  "nike-revolution-6": "Nike Revolution 6",
  "nike-downshifter-12": "Nike Downshifter 12",
  "nike-dri-fit-miler-running-top": "Nike Dri-FIT",
  "nike-heritage-backpack": "Nike Heritage Backpack",
  "adidas-ultraboost-22": "Adidas Ultraboost 22",
  "adidas-stan-smith": "Adidas Stan Smith",
  "adidas-duramo-sl": "Adidas Duramo SL",
  "adidas-essentials-3-stripes-hoodie": "Adidas Originals hoodie",
  "adidas-classic-backpack": "Adidas Classic Backpack",
  "puma-softride-enzo-5": "Puma Softride Enzo",
  "puma-smash-v2": "Puma Smash v2",
  "asics-gel-kayano-30": "ASICS Gel-Kayano 30",
  "new-balance-fresh-foam-x-1080v13": "New Balance Fresh Foam X 1080v13",
  "brooks-ghost-15": "Brooks Ghost 15",
  "converse-chuck-taylor-all-star-classic": "Chuck Taylor All-Stars",
  "vans-old-skool": "Vans Old Skool",
  "skechers-d-lites": "Skechers D'Lites",
  "levis-501-original-fit-jeans": "501 Original Fit",
  "ralph-lauren-classic-fit-polo-shirt": "Polo shirt",
  "h-m-regular-fit-cotton-t-shirt": "T-shirt",
  "zara-slim-fit-chinos": "Chino pants",
  "uniqlo-heattech-crew-neck-t-shirt": "Heattech",
  "tommy-hilfiger-slim-fit-formal-shirt": "Dress shirt",
  "under-armour-tech-2-0-t-shirt": "Under Armour Tech",
  "columbia-silver-ridge-lite-shirt": "Columbia Silver Ridge",
  "the-north-face-borealis-28l": "The North Face Borealis",
  "herschel-little-america": "Herschel Little America",
  "jansport-superbreak-one": "JanSport SuperBreak",
  "fjallraven-kanken-classic": "Kånken",
  "michael-kors-jet-set-travel-tote": "Michael Kors Jet Set",
  "coach-tabby-shoulder-bag-26": "Coach Tabby",
  "kate-spade-sam-icon-tote": "Kate Spade Sam",
  "fossil-sydney-satchel": "Fossil Sydney",
  "dyson-v15-detect-absolute": "Dyson V15 Detect",
  "philips-ac1217-air-purifier": "Philips AC1217",
  "philips-essential-air-fryer-hd9200": "Philips Airfryer",
  "philips-daily-collection-blender-hr2041": "Blender (appliance)",
  "prestige-electric-kettle-pkoss-1-7l": "Electric kettle",
  "butterfly-matchless-pro-mixer-grinder": "Mixer grinder",
  "hawkins-contura-hard-anodised-3l": "Pressure cooker",
  "borosil-microwave-safe-glass-bowl-set": "Borosilicate glass",
  "tupperware-modular-mate-container-set": "Tupperware",
  "garmin-forerunner-265": "Garmin Forerunner 265",
  "amazfit-gtr-4": "Amazfit GTR 4",
  "fitbit-sense-2": "Fitbit Sense 2",
  "redmi-watch-4-active": "Redmi Watch 4 Active",
  "boat-airdopes-800": "Boat Airdopes 800",
  "boat-wave-genesis": "Boat Wave Genesis",
  "noise-colorfit-pro-5": "Noise ColorFit Pro 5",
  "marshall-acton-iii": "Marshall Acton III",
  "sonos-move-2": "Sonos Move 2",
  "amazon-echo-pop": "Amazon Echo Pop",
  "steelseries-aerox-5-wireless": "SteelSeries Aerox 5 Wireless"
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (s) => String(s || "").replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();

function tokens(model) {
  const stop = new Set(["with", "and", "the", "inch", "series", "gen", "edition", "version", "gb", "tb", "wifi", "5g", "core", "intel", "ryzen", "nvme", "ssd", "hdd", "kit", "body", "model", "mm", "kg", "l", "pro", "max", "plus", "active", "gps"]);
  return strip(model).toLowerCase().split(/[^a-z0-9+]+/g).filter((t) => t && t.length >= 2 && !stop.has(t));
}

function fetchJson(url, retries = 2) {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": UA } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        resolve(fetchJson(res.headers.location, retries));
        return;
      }
      if (res.statusCode === 429 && retries > 0) {
        res.resume();
        setTimeout(() => resolve(fetchJson(url, retries - 1)), 5000);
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
  if (!j || j.type === "disambiguation" || !j.thumbnail?.source) return null;
  return { url: j.thumbnail.source, title: j.title || title };
}

async function wikiSearchTitles(p) {
  const q = `${p.brand} ${strip(p.model)}`;
  const j = await fetchJson(`https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(q)}&limit=10&namespace=0&format=json`);
  return j?.[1] || [];
}

function scoreTitle(p, title) {
  const tn = title.toLowerCase();
  const brand = p.brand.toLowerCase();
  let score = 0;
  if (tn.includes(brand)) score += 5;
  if (brand === "apple" && /iphone|macbook|ipad|airpods|watch|magic/i.test(tn)) score += 5;
  for (const t of tokens(p.model)) {
    if (tn.includes(t)) score += 3;
  }
  if (tn === brand) score -= 10;
  if (/^backpack$|^pressure cooker$|^electric kettle$|^blender$/i.test(title.trim())) score -= 5;
  return score;
}

function rejectCandidate(p, c) {
  const text = `${c.title || ""} ${c.url || ""}`.toLowerCase();
  if (BAD_TEXT.test(text)) return true;
  if (p.brand.toLowerCase() === "apple" && /iphone|macbook|ipad|airpods|watch|magic/i.test(p.name)) {
    if (FRUIT_TEXT.test(text)) return true;
    if (/^apple$/i.test(c.title) && !/iphone|macbook|ipad|airpods|watch|magic/i.test(text)) return true;
  }
  const electronicsOrFashion = ["Electronics", "Fashion", "Sports & Fitness"].includes(p.category);
  if (electronicsOrFashion) {
    const brand = p.brand.toLowerCase();
    const hasBrand = text.includes(brand) || (brand === "apple" && /iphone|macbook|ipad|airpods|watch|magic/i.test(text));
    const modelHit = tokens(p.model).some((t) => text.includes(t));
    if (!hasBrand && scoreTitle(p, c.title || "") < 5) return true;
    if (!modelHit && scoreTitle(p, c.title || "") < 8) return true;
  }
  return false;
}

function titleCandidates(p) {
  const list = [];
  if (WIKI_TITLE[p.imgKey]) list.push(WIKI_TITLE[p.imgKey]);
  list.push(p.name, `${p.brand} ${strip(p.model)}`, strip(p.model));
  return [...new Set(list.filter(Boolean))];
}

async function wikiPageImages(title) {
  const api = `https://en.wikipedia.org/w/api.php?action=query&generator=images&titles=${encodeURIComponent(String(title).replace(/ /g, "_"))}&gimlimit=12&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=900&format=json`;
  const data = await fetchJson(api);
  const out = [];
  for (const page of Object.values(data?.query?.pages || {})) {
    const name = String(page.title || "").replace(/^File:/i, "");
    const info = page.imageinfo?.[0];
    const url = info?.thumburl || info?.url;
    if (!url || /\.svg(\?|$)/i.test(url)) continue;
    const meta = `${name} ${info?.extmetadata?.ImageDescription?.value || ""}`;
    if (BAD_TEXT.test(meta)) continue;
    out.push({ url, title: name });
  }
  return out;
}

async function resolveCandidates(p) {
  const searchTitles = await wikiSearchTitles(p);
  const ranked = [...titleCandidates(p), ...searchTitles]
    .map((t) => ({ t, score: scoreTitle(p, t) }))
    .sort((a, b) => b.score - a.score);

  const seen = new Set();
  const candidates = [];
  const add = (c) => {
    if (!c?.url) return;
    if (candidates.some((x) => x.url === c.url)) return;
    if (rejectCandidate(p, c)) return;
    candidates.push(c);
  };

  for (const { t } of ranked.slice(0, 8)) {
    if (seen.has(t)) continue;
    seen.add(t);
    add(await wikiSummary(t));
    for (const img of await wikiPageImages(t)) add(img);
    await sleep(150);
  }
  return candidates;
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
        if (buf.length < MIN_BYTES) return resolve(null);
        fs.writeFileSync(dest, buf);
        resolve(md5(buf));
      });
    }).on("error", () => resolve(null));
  });
}

async function run() {
  fs.mkdirSync(PHOTOS_DIR, { recursive: true });
  const verified = {};
  const usedHashes = new Map();
  let ok = 0;
  let fail = 0;

  for (let i = 0; i < CATALOG.length; i++) {
    const p = CATALOG[i];
    process.stdout.write(`[${i + 1}/${CATALOG.length}] ${p.imgKey} ... `);

    const candidates = await resolveCandidates(p);
    if (!candidates.length) {
      fail++;
      console.log("SKIP (no verified image)");
      await sleep(DELAY_MS);
      continue;
    }

    const dest = path.join(PHOTOS_DIR, `${p.imgKey}-1.jpg`);
    let assigned = null;

    for (const candidate of candidates) {
      const hash = await download(candidate.url, dest);
      if (!hash) continue;
      if (usedHashes.has(hash)) {
        try { fs.unlinkSync(dest); } catch {}
        continue;
      }
      usedHashes.set(hash, p.imgKey);
      assigned = { candidate, hash };
      break;
    }

    if (!assigned) {
      fail++;
      console.log("SKIP (all candidates duplicate or failed)");
      await sleep(DELAY_MS);
      continue;
    }

    const file = `/products/photos/${p.imgKey}-1.jpg`;
    verified[p.imgKey] = {
      brand: p.brand,
      model: p.model,
      name: p.name,
      subcategory: p.subcategory,
      files: [file],
      wikiTitle: assigned.candidate.title
    };
    ok++;
    console.log(`OK (${assigned.candidate.title})`);
    await sleep(DELAY_MS);
  }

  fs.writeFileSync(MANIFEST, JSON.stringify({
    _policy: "Strict verified — one unique Wikipedia image per product. No duplicate images across products.",
    _photosDir: "frontend/public/products/photos/",
    verified
  }, null, 2));

  await mongoose.connect(process.env.MONGO_URI);
  let dbOk = 0;
  for (const p of CATALOG) {
    const e = verified[p.imgKey];
    if (!e) {
      await Product.updateMany({ imgKey: p.imgKey }, { $set: { images: [], productImages: [], imageVerified: false } });
      continue;
    }
    const productImages = [{ url: e.files[0], alt: p.name, type: "front" }];
    await Product.updateMany({ imgKey: p.imgKey }, { $set: { images: e.files, productImages, imageVerified: true } });
    dbOk++;
  }
  await mongoose.disconnect();

  console.log(`\nVerified images: ${ok}/${CATALOG.length}`);
  console.log(`Placeholders (honest): ${fail}`);
  console.log(`DB updated: ${dbOk}`);
  console.log(`Folder: ${PHOTOS_DIR}`);
}

if (require.main === module) {
  run().catch((e) => { console.error(e); process.exit(1); });
}

module.exports = { run };
