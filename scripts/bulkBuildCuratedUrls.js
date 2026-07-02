/**
 * Fast bulk curated URL builder — strict wiki titles only, no blind search, no per-URL probe.
 * Run: node scripts/bulkBuildCuratedUrls.js && node scripts/downloadCuratedImages.js
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const https = require("https");
const { CATALOG } = require("./productCatalog");
const WIKI = require("./wikiProductTitles");

const OUT = path.join(__dirname, "curatedProductImageUrls.js");
const UA = "Mozilla/5.0 (compatible; SmartCartBot/1.0; +https://smartcart.com)";
const DELAY = 1200;
const BAD = /(logo|wordmark|symbol_|semi-protection|category_class|portal_class|\.svg|flag|headquarters|fruit tree|malus|ios_wordmark|wikidata|signature|seal of|company logo|storefront|googleplex|infobox|screenshot.*ipad|application icon)/i;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function fetchJson(url, n = 3) {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": UA } }, (res) => {
      if (res.statusCode === 429 && n > 0) {
        res.resume();
        return setTimeout(() => resolve(fetchJson(url, n - 1)), 8000 + Math.random() * 4000);
      }
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve(fetchJson(res.headers.location, n));
      }
      if (res.statusCode !== 200) {
        res.resume();
        return resolve(null);
      }
      let raw = "";
      res.on("data", (c) => { raw += c; });
      res.on("end", () => {
        try { resolve(JSON.parse(raw)); } catch { resolve(null); }
      });
    }).on("error", () => resolve(null));
  });
}

async function wikiUrls(title) {
  const enc = encodeURIComponent(String(title).replace(/ /g, "_"));
  const api = `https://en.wikipedia.org/w/api.php?action=query&generator=images&titles=${enc}&gimlimit=25&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=960&format=json`;
  const data = await fetchJson(api);
  const out = [];
  for (const page of Object.values(data?.query?.pages || {})) {
    const name = String(page.title || "").replace(/^File:/i, "");
    const url = page.imageinfo?.[0]?.thumburl || page.imageinfo?.[0]?.url;
    const meta = `${name} ${page.imageinfo?.[0]?.extmetadata?.ImageDescription?.value || ""}`;
    if (!url || BAD.test(meta) || BAD.test(url)) continue;
    if (!out.includes(url)) out.push(url);
  }
  return out;
}

function titlesFor(p) {
  return [...new Set([
    WIKI[p.imgKey],
    `${p.brand} ${p.model}`.replace(/\([^)]*\)/g, "").trim(),
    p.model.replace(/\([^)]*\)/g, "").trim(),
    p.name
  ].filter(Boolean))];
}

async function run() {
  let curated = {};
  try { curated = { ...require("./curatedProductImageUrls") }; } catch {}
  let ok = Object.values(curated).filter((u) => u?.length >= 3).length;

  for (let i = 0; i < CATALOG.length; i++) {
    const p = CATALOG[i];
    if (curated[p.imgKey]?.length >= 3) continue;
    process.stdout.write(`[${i + 1}/${CATALOG.length}] ${p.imgKey} ... `);
    let urls = [];
    for (const title of titlesFor(p)) {
      await sleep(DELAY);
      urls = await wikiUrls(title);
      if (urls.length >= 3) break;
    }
    if (urls.length >= 3) {
      curated[p.imgKey] = urls.slice(0, 3);
      ok++;
      console.log("OK");
    } else {
      console.log(`SKIP (${urls.length})`);
    }
    if (i % 15 === 14) {
      fs.writeFileSync(OUT, `/** Wiki-validated URLs — bulk build */\nmodule.exports = ${JSON.stringify(curated, null, 2)};\n`, "utf8");
    }
  }
  fs.writeFileSync(OUT, `/** Wiki-validated URLs — bulk build */\nmodule.exports = ${JSON.stringify(curated, null, 2)};\n`, "utf8");
  console.log(`\nCurated ${ok}/${CATALOG.length}`);
}

run().catch((e) => { console.error(e); process.exit(1); });
