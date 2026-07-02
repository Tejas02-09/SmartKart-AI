/**
 * Fill remaining curated URLs via Commons search + download probe.
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const https = require("https");
const { CATALOG } = require("./productCatalog");

const OUT = path.join(__dirname, "curatedProductImageUrls.js");
const UA = "Mozilla/5.0 (compatible; SmartCartBot/1.0)";
const MIN_BYTES = 8000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
        resolve(buf.length >= MIN_BYTES ? url.replace(/800px/g, "960px") : null);
      });
    }).on("error", () => resolve(null));
  });
}

async function commonsUrls(query) {
  const api = `https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srnamespace=6&srlimit=12&format=json`;
  await sleep(2000);
  const data = await fetchJson(api);
  const out = [];
  for (const hit of data?.query?.search || []) {
    const infoApi = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(hit.title)}&prop=imageinfo&iiprop=url&iiurlwidth=960&format=json`;
    const info = await fetchJson(infoApi);
    for (const page of Object.values(info?.query?.pages || {})) {
      const url = page.imageinfo?.[0]?.thumburl || page.imageinfo?.[0]?.url;
      if (url && !/logo|wordmark|\.svg/i.test(hit.title + url)) out.push(url.replace(/800px/g, "960px"));
    }
  }
  return [...new Set(out)];
}

async function fill(product) {
  const queries = [
    `${product.brand} ${product.model}`.replace(/\([^)]*\)/g, " "),
    product.model.replace(/\([^)]*\)/g, " "),
    product.brand
  ];
  const ok = [];
  for (const q of queries) {
    for (const u of await commonsUrls(q.trim())) {
      if (ok.includes(u)) continue;
      await sleep(800);
      const good = await probe(u);
      if (good) ok.push(good);
      if (ok.length >= 3) return ok;
    }
    if (ok.length >= 3) break;
  }
  return ok;
}

async function run() {
  const curated = { ...require("./curatedProductImageUrls") };
  const globalUrls = new Set();
  for (const urls of Object.values(curated)) {
    for (const u of urls || []) globalUrls.add(u);
  }
  const missing = CATALOG.filter((p) => !curated[p.imgKey] || curated[p.imgKey].length < 3);
  console.log("Filling", missing.length, "products...");
  for (const p of missing) {
    process.stdout.write(`${p.imgKey} ... `);
    const candidates = await fill(p);
    const picked = [];
    for (const u of candidates) {
      if (globalUrls.has(u) || picked.includes(u)) continue;
      globalUrls.add(u);
      picked.push(u);
      if (picked.length >= 3) break;
    }
    if (picked.length >= 3) {
      curated[p.imgKey] = picked.slice(0, 3);
      console.log("OK");
    } else {
      console.log(`SKIP (${picked.length})`);
      if (picked.length) curated[p.imgKey] = picked;
    }
  }
  fs.writeFileSync(OUT, "/** Commons-filled URLs */\nmodule.exports = " + JSON.stringify(curated, null, 2) + ";\n", "utf8");
  const ok = CATALOG.filter((p) => curated[p.imgKey]?.length >= 3).length;
  console.log(`\nTotal curated: ${ok}/${CATALOG.length}`);
}

run().catch((e) => { console.error(e); process.exit(1); });
