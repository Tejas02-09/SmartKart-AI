require("dotenv").config();
const fs = require("fs");
const path = require("path");
const https = require("https");
const crypto = require("crypto");
const { CATALOG } = require("./productCatalog");
const WIKI = require("./premiumImageUrls");
const { getImageUrls } = require("./catalogImageUrls");
const { PHOTOS_DIR, MIN_IMAGE_BYTES, photoPath } = require("../utils/productImageUtils");

const UA = "SmartCart/1.0 (education demo)";
const DELAY_MS = 1200;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function fetchJson(url, retries = 3) {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": UA } }, (res) => {
      if (res.statusCode === 429 && retries > 0) { res.resume(); setTimeout(() => resolve(fetchJson(url, retries - 1)), 8000); return; }
      let d = ""; res.on("data", (c) => { d += c; }); res.on("end", () => { try { resolve(JSON.parse(d)); } catch { resolve(null); } });
    }).on("error", () => resolve(null));
  });
}

function download(url, dest) {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": UA, Accept: "image/*" } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) { download(res.headers.location, dest).then(resolve); return; }
      if (res.statusCode !== 200) { res.resume(); resolve(false); return; }
      const chunks = []; res.on("data", (c) => chunks.push(c));
      res.on("end", () => { const buf = Buffer.concat(chunks); if (buf.length < MIN_IMAGE_BYTES) { resolve(false); return; } fs.writeFileSync(dest, buf); resolve(true); });
    }).on("error", () => resolve(false));
  });
}

async function wikiSummaryThumb(title) {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`;
  const json = await fetchJson(url);
  return json?.thumbnail?.source || null;
}

async function wikiPageImages(title, limit = 3) {
  const api = `https://en.wikipedia.org/w/api.php?action=query&generator=images&titles=${encodeURIComponent(title.replace(/ /g, "_"))}&gimlimit=15&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=900&format=json`;
  const json = await fetchJson(api);
  const urls = [];
  for (const page of Object.values(json?.query?.pages || {})) {
    const info = page.imageinfo?.[0];
    if (!info?.url || /\.svg$/i.test(info.url)) continue;
    if (/logo|icon|flag|map|symbol|wikidata/i.test(info.url)) continue;
    if ((info.size || 0) < MIN_IMAGE_BYTES) continue;
    urls.push(info.thumburl || info.url);
  }
  return [...new Set(urls)].slice(0, limit);
}

async function resolveUrls(slug) {
  const urls = [...(getImageUrls(slug) || [])];
  const title = WIKI[slug];
  if (title) {
    const s = await wikiSummaryThumb(title);
    if (s) urls.unshift(s);
    urls.push(...await wikiPageImages(title, 3));
  }
  return [...new Set(urls.filter(Boolean))].slice(0, 3);
}

function hashFile(fp) { return crypto.createHash("md5").update(fs.readFileSync(fp)).digest("hex"); }

async function run() {
  fs.mkdirSync(PHOTOS_DIR, { recursive: true });
  const report = { ok: [], partial: [], failed: [] };
  const used = new Set();
  console.log("Rebuilding", CATALOG.length, "products...");
  for (let i = 0; i < CATALOG.length; i++) {
    const p = CATALOG[i]; const slug = p.imgKey;
    process.stdout.write(`[${i + 1}/${CATALOG.length}] ${slug} `);
    const urls = await resolveUrls(slug);
    const saved = [];
    for (let j = 0; j < urls.length && saved.length < 2; j++) {
      const dest = path.join(PHOTOS_DIR, `${slug}-${saved.length + 1}.jpg`);
      if (await download(urls[j], dest)) {
        const h = hashFile(dest);
        if (!used.has(h)) { used.add(h); saved.push(photoPath(`${slug}-${saved.length}.jpg`.replace(/-(\d)\.jpg$/, (_, n) => `-${saved.length}.jpg`))); }
        else fs.unlinkSync(dest);
      }
      await sleep(DELAY_MS);
    }
    // fix saved paths after loop
    const finalSaved = [];
    for (let k = 1; k <= 2; k++) {
      const fp = path.join(PHOTOS_DIR, `${slug}-${k}.jpg`);
      if (fs.existsSync(fp) && fs.statSync(fp).size >= MIN_IMAGE_BYTES) finalSaved.push(photoPath(`${slug}-${k}.jpg`));
    }
    if (finalSaved.length >= 2) { report.ok.push({ slug, images: finalSaved }); console.log("OK"); }
    else if (finalSaved.length === 1) { report.partial.push({ slug, images: finalSaved }); console.log("PARTIAL"); }
    else { report.failed.push({ slug, urls }); console.log("FAIL"); }
  }
  fs.writeFileSync(path.join(__dirname, "imageRebuildReport.json"), JSON.stringify(report, null, 2));
  console.log(`Done: ${report.ok.length} ok, ${report.partial.length} partial, ${report.failed.length} failed`);
}

run().catch((e) => { console.error(e); process.exit(1); });
