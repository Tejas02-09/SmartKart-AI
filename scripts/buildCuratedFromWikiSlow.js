/**
 * Build curatedProductImageUrls.js via slow Wikipedia page images (validated download).
 * Run: node scripts/buildCuratedFromWikiSlow.js && node scripts/downloadCuratedImages.js
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const https = require("https");
const { CATALOG } = require("./productCatalog");
const WIKI_TITLES = require("./wikiProductTitles");

const OUT = path.join(__dirname, "curatedProductImageUrls.js");
const UA = "Mozilla/5.0 (compatible; SmartCartBot/1.0; +https://smartcart.com)";
const DELAY_MS = 2800;
const MIN_BYTES = 8000;
const BAD = /(logo|flag|headquarters|wordmark|signature|seal of|company logo|storefront|googleplex|wikidata|infobox|\.svg)/i;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function fetchJson(url, n = 2) {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": UA } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve(fetchJson(res.headers.location, n));
      }
      if (res.statusCode === 429 && n > 0) {
        res.resume();
        return setTimeout(() => resolve(fetchJson(url, n - 1)), 10000);
      }
      if (res.statusCode !== 200) { res.resume(); return resolve(null); }
      let raw = "";
      res.on("data", (c) => { raw += c; });
      res.on("end", () => { try { resolve(JSON.parse(raw)); } catch { resolve(null); } });
    }).on("error", () => resolve(null));
  });
}

function probe(url) {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": UA, Accept: "image/*" } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve(probe(res.headers.location));
      }
      if (res.statusCode !== 200) { res.resume(); return resolve(null); }
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => {
        const buf = Buffer.concat(chunks);
        resolve(buf.length >= MIN_BYTES ? url.replace(/800px/g, "960px").replace(/900px/g, "960px") : null);
      });
    }).on("error", () => resolve(null));
  });
}

async function wikiUrls(title) {
  await sleep(DELAY_MS);
  const enc = encodeURIComponent(title.replace(/ /g, "_"));
  const api = `https://en.wikipedia.org/w/api.php?action=query&generator=images&titles=${enc}&gimlimit=20&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=960&format=json`;
  const data = await fetchJson(api);
  const out = [];
  for (const page of Object.values(data?.query?.pages || {})) {
    const name = String(page.title || "").replace(/^File:/i, "");
    const info = page.imageinfo?.[0];
    const url = info?.thumburl || info?.url;
    const meta = `${name} ${info?.extmetadata?.ImageDescription?.value || ""}`;
    if (!url || BAD.test(meta)) continue;
    out.push(url.replace(/800px/g, "960px"));
  }
  return [...new Set(out)];
}

async function commonsSearch(query) {
  await sleep(DELAY_MS);
  const api = `https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srnamespace=6&srlimit=10&format=json`;
  const data = await fetchJson(api);
  const out = [];
  for (const hit of data?.query?.search || []) {
    const infoApi = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(hit.title)}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=960&format=json`;
    const infoData = await fetchJson(infoApi);
    for (const page of Object.values(infoData?.query?.pages || {})) {
      const name = String(page.title || "").replace(/^File:/i, "");
      const info = page.imageinfo?.[0];
      const url = info?.thumburl || info?.url;
      const meta = `${name} ${info?.extmetadata?.ImageDescription?.value || ""}`;
      if (!url || BAD.test(meta)) continue;
      out.push(url.replace(/800px/g, "960px"));
    }
  }
  return [...new Set(out)];
}

async function validate(title, product, globalUrls) {
  const urls = await wikiUrls(title);
  const ok = [];
  for (const u of urls) {
    if (globalUrls.has(u) || ok.includes(u)) continue;
    await sleep(500);
    const good = await probe(u);
    if (good && !ok.includes(good) && !globalUrls.has(good)) ok.push(good);
    if (ok.length >= 3) break;
  }
  if (ok.length < 3) {
    const extra = await commonsSearch(`${product.brand} ${product.model}`.replace(/\([^)]*\)/g, " ").trim());
    for (const u of extra) {
      if (ok.includes(u) || globalUrls.has(u)) continue;
      await sleep(500);
      const good = await probe(u);
      if (good && !ok.includes(good) && !globalUrls.has(good)) ok.push(good);
      if (ok.length >= 3) break;
    }
  }
  for (const u of ok) globalUrls.add(u);
  return ok;
}

function hasValidLocalSet(imgKey) {
  const crypto = require("crypto");
  const files = [1, 2, 3].map((n) => path.join(__dirname, "../frontend/public/products/photos", `${imgKey}-${n}.jpg`));
  if (!files.every((f) => fs.existsSync(f) && fs.statSync(f).size >= MIN_BYTES)) return false;
  const hashes = files.map((f) => crypto.createHash("md5").update(fs.readFileSync(f)).digest("hex"));
  return new Set(hashes).size >= 3;
}

async function run() {
  const globalUrls = new Set();
  let curated = {};
  try { curated = { ...require("./curatedProductImageUrls") }; } catch { curated = {}; }

  for (const p of CATALOG) {
    if (hasValidLocalSet(p.imgKey) && curated[p.imgKey]?.length >= 3) {
      for (const u of curated[p.imgKey]) globalUrls.add(u);
    }
  }

  try {
    const manual = require("./manualCuratedUrls.json");
    for (const p of CATALOG) {
      if (curated[p.imgKey]?.length >= 3 || hasValidLocalSet(p.imgKey)) continue;
      const picked = [];
      for (const u of (manual[p.imgKey] || [])) {
        const url = u.replace(/800px/g, "960px");
        if (globalUrls.has(url) || picked.includes(url)) continue;
        globalUrls.add(url);
        picked.push(url);
        if (picked.length >= 3) break;
      }
      if (picked.length >= 3) curated[p.imgKey] = picked;
    }
  } catch { /* ignore */ }

  let ok = CATALOG.filter((p) => curated[p.imgKey]?.length >= 3).length;
  console.log(`Starting with ${ok} curated, ${globalUrls.size} unique URLs locked`);

  for (let i = 0; i < CATALOG.length; i++) {
    const p = CATALOG[i];
    if (curated[p.imgKey]?.length >= 3 || hasValidLocalSet(p.imgKey)) continue;
    process.stdout.write(`[${i + 1}/${CATALOG.length}] ${p.imgKey} ... `);
    const titles = [
      p.wikiTitle,
      WIKI_TITLES[p.imgKey],
      `${p.brand} ${p.model}`.replace(/\([^)]*\)/g, " ").trim(),
      p.model.replace(/\([^)]*\)/g, " ").trim()
    ].filter(Boolean);
    let urls = [];
    for (const t of [...new Set(titles)]) {
      urls = await validate(t, p, globalUrls);
      if (urls.length >= 3) break;
    }
    if (urls.length >= 3) {
      curated[p.imgKey] = urls.slice(0, 3);
      ok++;
      console.log("OK");
    } else {
      console.log(`SKIP (${urls.length})`);
    }
    if (i % 10 === 9) {
      fs.writeFileSync(OUT, "/** Wiki-validated URLs */\nmodule.exports = " + JSON.stringify(curated, null, 2) + ";\n", "utf8");
    }
  }

  fs.writeFileSync(OUT, "/** Wiki-validated URLs */\nmodule.exports = " + JSON.stringify(curated, null, 2) + ";\n", "utf8");
  console.log(`\nCurated ${ok}/${CATALOG.length} products`);
}

run().catch((e) => { console.error(e); process.exit(1); });
