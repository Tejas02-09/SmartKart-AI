/**
 * Build 150-product catalog where EVERY product has a verified unique image.
 * Replaces products without images using same-subcategory alternates.
 *
 * Run: node scripts/buildCompleteCatalog150.js
 * Then: npm run seed:catalog
 */
require("dotenv").config();

const fs = require("fs");
const path = require("path");
const https = require("https");
const crypto = require("crypto");
const { slugify } = require("./slugify");

const PHOTOS_DIR = path.join(__dirname, "../frontend/public/products/photos");
const MANIFEST = path.join(__dirname, "verifiedProductImages.json");
const VERIFIED_PRODUCTS = path.join(__dirname, "premiumCatalog150/verifiedProducts.json");
const BASE = require("./premiumCatalog150/catalogData").PRODUCTS;
const POOL = require("./replacementProductPool");

const MIN_BYTES = 8000;
const UA = "SmartCart/1.0 (complete catalog builder)";
const BAD_TEXT = /(logo|flag|headquarters|\bhq\b|office building|fruit tree|malus|apple orchard|wordmark|wikidata|signature|seal of|company logo|storefront|googleplex|infobox)/i;
const FRUIT_TEXT = /(apple fruit|malus|apple tree|apple orchard)/i;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (s) => String(s || "").replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();

function tokens(model) {
  const stop = new Set(["with", "and", "the", "inch", "series", "gen", "edition", "gb", "tb", "wifi", "5g", "core", "intel", "ryzen", "kit", "body", "model", "mm", "pro", "max", "plus", "gps", "oled", "4k", "uhd"]);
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
      if (res.statusCode !== 200) { res.resume(); resolve(null); return; }
      let raw = "";
      res.on("data", (c) => { raw += c; });
      res.on("end", () => { try { resolve(JSON.parse(raw)); } catch { resolve(null); } });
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
  const j = await fetchJson(`https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(q)}&limit=8&namespace=0&format=json`);
  return j?.[1] || [];
}

async function wikiPageImages(title) {
  const api = `https://en.wikipedia.org/w/api.php?action=query&generator=images&titles=${encodeURIComponent(String(title).replace(/ /g, "_"))}&gimlimit=8&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=900&format=json`;
  const data = await fetchJson(api);
  const out = [];
  for (const page of Object.values(data?.query?.pages || {})) {
    const name = String(page.title || "").replace(/^File:/i, "");
    const info = page.imageinfo?.[0];
    const url = info?.thumburl || info?.url;
    if (!url || /\.svg(\?|$)/i.test(url)) continue;
    if (BAD_TEXT.test(`${name} ${info?.extmetadata?.ImageDescription?.value || ""}`)) continue;
    out.push({ url, title: name });
  }
  return out;
}

function scoreTitle(p, title) {
  const tn = title.toLowerCase();
  const brand = p.brand.toLowerCase();
  let score = 0;
  if (tn.includes(brand)) score += 5;
  if (brand === "apple" && /iphone|macbook|ipad|airpods|watch|magic/i.test(tn)) score += 5;
  for (const t of tokens(p.model)) if (tn.includes(t)) score += 3;
  if (tn === brand) score -= 10;
  return score;
}

function rejectCandidate(p, c) {
  const text = `${c.title || ""} ${c.url || ""}`.toLowerCase();
  if (BAD_TEXT.test(text)) return true;
  if (p.brand.toLowerCase() === "apple" && /iphone|macbook|ipad|airpods|watch|magic/i.test(p.name) && FRUIT_TEXT.test(text)) return true;
  if (p.wikiTitle && scoreTitle(p, c.title || p.wikiTitle) >= 5) return false;
  if (["Electronics", "Fashion"].includes(p.category)) {
    const brand = p.brand.toLowerCase();
    const hasBrand = text.includes(brand) || (brand === "apple" && /iphone|macbook|ipad|airpods|watch|magic/i.test(text));
    const modelHits = tokens(p.model).filter((t) => text.includes(t)).length;
    if (!hasBrand || (modelHits < 1 && scoreTitle(p, c.title || "") < 8)) return true;
  }
  return false;
}

function titleCandidates(p) {
  const list = [];
  if (p.wikiTitle) list.push(p.wikiTitle);
  list.push(`${p.brand} ${strip(p.model)}`, p.name || `${p.brand} ${p.model}`);
  return [...new Set(list.filter(Boolean))];
}

async function resolveCandidates(p) {
  const ranked = [...titleCandidates(p), ...(await wikiSearchTitles(p))]
    .map((t) => ({ t, score: scoreTitle(p, t) }))
    .sort((a, b) => b.score - a.score);
  const seen = new Set();
  const out = [];
  const add = (c) => {
    if (!c?.url || out.some((x) => x.url === c.url) || rejectCandidate(p, c)) return;
    out.push(c);
  };
  for (const { t } of ranked.slice(0, 6)) {
    if (seen.has(t)) continue;
    seen.add(t);
    add(await wikiSummary(t));
    for (const img of await wikiPageImages(t)) add(img);
    await sleep(100);
  }
  return out;
}

function md5(buf) { return crypto.createHash("md5").update(buf).digest("hex"); }

function download(url, dest) {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": UA, Accept: "image/*" } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        download(res.headers.location, dest).then(resolve);
        return;
      }
      if (res.statusCode !== 200) { res.resume(); resolve(null); return; }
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

async function tryProduct(p, imgKey, usedHashes) {
  const candidates = await resolveCandidates(p);
  const dest = path.join(PHOTOS_DIR, `${imgKey}-1.jpg`);
  for (const c of candidates) {
    const hash = await download(c.url, dest);
    if (!hash) continue;
    if (usedHashes.has(hash)) { try { fs.unlinkSync(dest); } catch {} continue; }
    usedHashes.set(hash, imgKey);
    return { file: `/products/photos/${imgKey}-1.jpg`, wikiTitle: c.title, hash };
  }
  return null;
}

function quotasFrom(products) {
  const q = {};
  for (const p of products) q[p.subcategory] = (q[p.subcategory] || 0) + 1;
  return q;
}

function dedupeCandidates(list) {
  const seen = new Set();
  return list.filter((p) => {
    const key = slugify(`${p.brand} ${p.model}`);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).sort((a, b) => {
    if (a.wikiTitle && !b.wikiTitle) return -1;
    if (!a.wikiTitle && b.wikiTitle) return 1;
    return 0;
  });
}

async function run() {
  fs.mkdirSync(PHOTOS_DIR, { recursive: true });
  const quotas = quotasFrom(BASE);
  const usedHashes = new Map();
  const verified = {};
  const finalProducts = [];
  const usedKeys = new Set();

  console.log("Subcategory quotas:", quotas);

  for (const [subcategory, quota] of Object.entries(quotas)) {
    const candidates = dedupeCandidates([
      ...BASE.filter((p) => p.subcategory === subcategory),
      ...POOL.filter((p) => p.subcategory === subcategory)
    ]);
    let filled = 0;
    process.stdout.write(`\n${subcategory} (${quota}): `);

    for (const raw of candidates) {
      if (filled >= quota) break;
      const name = raw.name || `${raw.brand} ${raw.model}`.trim();
      const imgKey = slugify(`${raw.brand} ${raw.model}`);
      if (usedKeys.has(imgKey)) continue;

      const p = { ...raw, name, category: raw.category || "Electronics" };
      process.stdout.write(".");
      const img = await tryProduct(p, imgKey, usedHashes);
      if (!img) continue;

      finalProducts.push({ ...raw, name });
      verified[imgKey] = {
        brand: raw.brand,
        model: raw.model,
        name,
        subcategory,
        files: [img.file],
        wikiTitle: img.wikiTitle,
        hash: img.hash
      };
      usedKeys.add(imgKey);
      filled++;
      await sleep(200);
    }

    if (filled < quota) {
      console.error(`\nFAILED ${subcategory}: only ${filled}/${quota}`);
      process.exit(1);
    }
    console.log(` ${filled}/${quota}`);
  }

  if (finalProducts.length !== 150) {
    console.error(`Expected 150 products, got ${finalProducts.length}`);
    process.exit(1);
  }

  const hashGroups = {};
  for (const [k, v] of Object.entries(verified)) {
    if (!hashGroups[v.hash]) hashGroups[v.hash] = [];
    hashGroups[v.hash].push(k);
  }
  const dupes = Object.values(hashGroups).filter((g) => g.length > 1);
  if (dupes.length) {
    console.error("Duplicate hashes remain:", dupes);
    process.exit(1);
  }

  fs.writeFileSync(VERIFIED_PRODUCTS, JSON.stringify(finalProducts, null, 2));
  fs.writeFileSync(MANIFEST, JSON.stringify({
    _policy: "150/150 verified unique branded images — auto-built",
    _photosDir: "frontend/public/products/photos/",
    verified: Object.fromEntries(Object.entries(verified).map(([k, v]) => {
      const { hash, ...rest } = v;
      return [k, rest];
    }))
  }, null, 2));

  console.log(`\nBuilt ${finalProducts.length} products with unique verified images`);
  console.log(`Wrote ${VERIFIED_PRODUCTS}`);
  console.log(`Wrote ${MANIFEST}`);
  console.log("Next: npm run seed:catalog");
}

run().catch((e) => { console.error(e); process.exit(1); });
