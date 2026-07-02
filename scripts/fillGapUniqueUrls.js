/**
 * Fast fill: globally unique URLs via HEAD check + URL dedup (no per-URL download probe).
 * Preserves products with valid 3-image local sets.
 * Run: node scripts/fillGapUniqueUrls.js
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const https = require("https");
const crypto = require("crypto");
const { CATALOG } = require("./productCatalog");

const OUT = path.join(__dirname, "curatedProductImageUrls.js");
const PHOTOS = path.join(__dirname, "../frontend/public/products/photos");
const UA = "Mozilla/5.0 (compatible; SmartCartBot/1.0)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let WIKI_TITLES = {};
try { WIKI_TITLES = require("./wikiProductTitles"); } catch { WIKI_TITLES = {}; }
let MANUAL = {};
try { MANUAL = require("./manualCuratedUrls.json"); } catch { MANUAL = {}; }

function extractCreatePool() {
  const src = fs.readFileSync(path.join(__dirname, "createCuratedImages.js"), "utf8");
  const start = src.indexOf("const CURATED = {");
  if (start < 0) return {};
  let i = start + "const CURATED = ".length;
  let d = 0;
  for (; i < src.length; i++) {
    if (src[i] === "{") d++;
    if (src[i] === "}") { d--; if (d === 0) break; }
  }
  const block = src.slice(start + "const CURATED = ".length, i + 1);
  return Function(
    '"use strict"; const W=(p)=>"https://upload.wikimedia.org/wikipedia/commons/"+p; const WE=(p)=>"https://upload.wikimedia.org/wikipedia/en/"+p; return ' + block + ";"
  )();
}

const CREATE_POOL = extractCreatePool();

function hiRes(url) {
  return String(url || "").replace(/\/(\d+)px-/g, "/960px-");
}

function md5(buf) {
  return crypto.createHash("md5").update(buf).digest("hex");
}

function fetchJson(url, retries = 2) {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": UA } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve(fetchJson(res.headers.location, retries));
      }
      if (res.statusCode === 429 && retries > 0) {
        res.resume();
        return setTimeout(() => resolve(fetchJson(url, retries - 1)), 8000);
      }
      if (res.statusCode !== 200) { res.resume(); return resolve(null); }
      let raw = "";
      res.on("data", (c) => { raw += c; });
      res.on("end", () => { try { resolve(JSON.parse(raw)); } catch { resolve(null); } });
    }).on("error", () => resolve(null));
  });
}

function headOk(url) {
  return new Promise((resolve) => {
    const req = https.request(url, { method: "HEAD", headers: { "User-Agent": UA } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve(headOk(res.headers.location));
      }
      resolve(res.statusCode === 200);
    });
    req.on("error", () => resolve(false));
    req.end();
  });
}

async function wikiPageImages(title) {
  const api = `https://en.wikipedia.org/w/api.php?action=query&generator=images&titles=${encodeURIComponent(String(title).replace(/ /g, "_"))}&gimlimit=10&prop=imageinfo&iiprop=url&iiurlwidth=960&format=json`;
  const data = await fetchJson(api);
  const out = [];
  for (const page of Object.values(data?.query?.pages || {})) {
    const url = page.imageinfo?.[0]?.thumburl || page.imageinfo?.[0]?.url;
    if (url && !/\.svg(\?|$)/i.test(url)) out.push(hiRes(url));
  }
  return out;
}

async function wikiSummaryThumb(title) {
  const enc = encodeURIComponent(String(title).replace(/ /g, "_"));
  const j = await fetchJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${enc}`);
  return j?.thumbnail?.source ? hiRes(j.thumbnail.source) : null;
}

async function commonsUrls(query) {
  const api = `https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srnamespace=6&srlimit=10&format=json`;
  await sleep(1200);
  const data = await fetchJson(api);
  const out = [];
  for (const hit of data?.query?.search || []) {
    if (/logo|wordmark|flag|headquarters|\.svg/i.test(hit.title)) continue;
    const infoApi = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(hit.title)}&prop=imageinfo&iiprop=url&iiurlwidth=960&format=json`;
    const info = await fetchJson(infoApi);
    for (const page of Object.values(info?.query?.pages || {})) {
      const url = page.imageinfo?.[0]?.thumburl || page.imageinfo?.[0]?.url;
      if (url) out.push(hiRes(url));
    }
  }
  return [...new Set(out)];
}

function tokens(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]+/g, " ").split(" ").filter((t) => t.length > 2);
}

function scoreKey(a, b) {
  const ta = new Set(tokens(a));
  return tokens(b).filter((t) => ta.has(t)).length;
}

function createPoolCandidates(p) {
  if (CREATE_POOL[p.imgKey]?.length) return CREATE_POOL[p.imgKey].map(hiRes);
  let best = null;
  let bestScore = 0;
  for (const ck of Object.keys(CREATE_POOL)) {
    const s = scoreKey(p.imgKey, ck) + scoreKey(`${p.brand} ${p.model}`, ck);
    if (s > bestScore) { bestScore = s; best = ck; }
  }
  return bestScore >= 2 ? (CREATE_POOL[best] || []).map(hiRes) : [];
}

function hasValidLocalSet(imgKey, globalHashes) {
  const files = [1, 2, 3].map((n) => path.join(PHOTOS, `${imgKey}-${n}.jpg`));
  if (!files.every((f) => fs.existsSync(f))) return false;
  const hashes = files.map((f) => md5(fs.readFileSync(f)));
  if (new Set(hashes).size < 3) return false;
  for (const h of hashes) {
    if (globalHashes.has(h) && globalHashes.get(h) !== imgKey) return false;
  }
  return true;
}

function seedFromDisk(globalHashes, globalUrls, existingCurated) {
  const locked = {};
  for (const p of CATALOG) {
    if (!hasValidLocalSet(p.imgKey, globalHashes)) continue;
    for (let n = 1; n <= 3; n++) {
      globalHashes.set(md5(fs.readFileSync(path.join(PHOTOS, `${p.imgKey}-${n}.jpg`))), p.imgKey);
    }
    const urls = (MANUAL[p.imgKey] || existingCurated[p.imgKey] || []).map(hiRes).filter(Boolean);
    for (const u of urls) globalUrls.add(u);
    if (urls.length >= 3) locked[p.imgKey] = [...new Set(urls)].slice(0, 3);
  }
  return locked;
}

async function buildCandidates(p) {
  const out = [];
  const add = (u) => {
    u = hiRes(u);
    if (u && !out.includes(u)) out.push(u);
  };
  for (const u of MANUAL[p.imgKey] || []) add(u);
  for (const u of createPoolCandidates(p)) add(u);
  const title = WIKI_TITLES[p.imgKey];
  if (title) {
    add(await wikiSummaryThumb(title));
    for (const u of await wikiPageImages(title)) add(u);
  }
  const q = `${p.brand} ${p.model}`.replace(/\([^)]*\)/g, " ").trim();
  for (const u of await commonsUrls(q)) add(u);
  if (out.length < 8) {
    for (const u of await commonsUrls(p.model.replace(/\([^)]*\)/g, " ").trim())) add(u);
  }
  return out;
}

async function pickUnique(product, candidates, globalUrls) {
  const picked = [];
  for (const url of candidates) {
    if (picked.includes(url) || globalUrls.has(url)) continue;
    if (!(await headOk(url))) continue;
    globalUrls.add(url);
    picked.push(url);
    if (picked.length >= 3) break;
    await sleep(200);
  }
  return picked;
}

function writeOut(curated) {
  fs.writeFileSync(OUT, "/** Globally unique curated URLs (HEAD-validated) */\nmodule.exports = " + JSON.stringify(curated, null, 2) + ";\n", "utf8");
}

async function run() {
  let existingCurated = {};
  try { existingCurated = require("./curatedProductImageUrls"); } catch { existingCurated = {}; }
  const globalHashes = new Map();
  const globalUrls = new Set();
  const curated = seedFromDisk(globalHashes, globalUrls, existingCurated);
  let ok = Object.keys(curated).length;

  console.log(`Locked ${ok} products with valid local sets`);

  for (let i = 0; i < CATALOG.length; i++) {
    const p = CATALOG[i];
    if (curated[p.imgKey]?.length >= 3) continue;
    process.stdout.write(`[${i + 1}/${CATALOG.length}] ${p.imgKey} ... `);
    const candidates = await buildCandidates(p);
    const urls = await pickUnique(p, candidates, globalUrls);
    if (urls.length >= 3) {
      curated[p.imgKey] = urls;
      ok++;
      console.log("OK");
    } else {
      console.log(`PARTIAL (${urls.length})`);
      if (urls.length) curated[p.imgKey] = urls;
    }
    if ((i + 1) % 25 === 0) writeOut(curated);
  }

  writeOut(curated);
  const with3 = Object.values(curated).filter((u) => u.length >= 3).length;
  console.log(`\nDone: ${with3}/${CATALOG.length} with 3 URLs, unique URL pool: ${globalUrls.size}`);
}

run().catch((e) => { console.error(e); process.exit(1); });
