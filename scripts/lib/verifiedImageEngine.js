/**
 * Strict Wikipedia image downloader — global MD5 dedup, multi-candidate fallback.
 */
const fs = require("fs");
const path = require("path");
const https = require("https");
const crypto = require("crypto");

const PHOTOS_DIR = path.join(__dirname, "../../frontend/public/products/photos");
const MIN_BYTES = 8000;
const UA = "SmartCart/1.0 (verified catalog builder)";
const BAD_TEXT = /(logo|flag|headquarters|\bhq\b|office building|fruit tree|malus domestica|apple orchard|wordmark|wikidata|signature|seal of|company logo|storefront|googleplex|infobox)/i;
const FRUIT_TEXT = /(apple fruit|malus|apple tree|apple orchard|red apple|green apple)/i;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (s) => String(s || "").replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();

function tokens(model) {
  const stop = new Set(["with", "and", "the", "inch", "series", "gen", "edition", "version", "gb", "tb", "wifi", "5g", "core", "intel", "ryzen", "nvme", "ssd", "hdd", "kit", "body", "model", "mm", "kg", "l", "pro", "max", "plus", "active", "gps", "oled", "uhd", "4k"]);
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

async function wikiPageImages(title) {
  const api = `https://en.wikipedia.org/w/api.php?action=query&generator=images&titles=${encodeURIComponent(String(title).replace(/ /g, "_"))}&gimlimit=10&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=900&format=json`;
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

function scoreTitle(p, title) {
  const tn = title.toLowerCase();
  const brand = p.brand.toLowerCase();
  let score = 0;
  if (tn.includes(brand)) score += 5;
  if (brand === "apple" && /iphone|macbook|ipad|airpods|watch|magic/i.test(tn)) score += 5;
  if (brand === "oneplus" && /oneplus/i.test(tn)) score += 5;
  for (const t of tokens(p.model)) {
    if (tn.includes(t)) score += 3;
  }
  if (tn === brand) score -= 10;
  return score;
}

function rejectCandidate(p, c) {
  const text = `${c.title || ""} ${c.url || ""}`.toLowerCase();
  if (BAD_TEXT.test(text)) return true;
  if (p.brand.toLowerCase() === "apple" && /iphone|macbook|ipad|airpods|watch|magic/i.test(p.name)) {
    if (FRUIT_TEXT.test(text)) return true;
  }
  const strict = ["Electronics", "Fashion", "Sports & Fitness"].includes(p.category);
  if (strict) {
    const titleScore = scoreTitle(p, c.title || "");
    const modelHits = tokens(p.model).filter((t) => text.includes(t)).length;
    const brand = p.brand.toLowerCase();
    const hasBrand = text.includes(brand) || (brand === "apple" && /iphone|macbook|ipad|airpods|watch|magic/i.test(text));
    if (!hasBrand) return true;
    if (modelHits < 1 && titleScore < 8) return true;
    if (titleScore < 5) return true;
  }
  return false;
}

function titleCandidates(p) {
  const list = [];
  if (p.wikiTitle) list.push(p.wikiTitle);
  list.push(p.name || `${p.brand} ${p.model}`, `${p.brand} ${strip(p.model)}`);
  return [...new Set(list.filter(Boolean))];
}

async function resolveCandidates(p) {
  const searchTitles = await wikiSearchTitles(p);
  const ranked = [...titleCandidates(p), ...searchTitles]
    .map((t) => ({ t, score: scoreTitle(p, t) }))
    .sort((a, b) => b.score - a.score);

  const seen = new Set();
  const candidates = [];
  const add = (c) => {
    if (!c?.url || candidates.some((x) => x.url === c.url)) return;
    if (rejectCandidate(p, c)) return;
    candidates.push(c);
  };

  for (const { t } of ranked.slice(0, 6)) {
    if (seen.has(t)) continue;
    seen.add(t);
    add(await wikiSummary(t));
    for (const img of await wikiPageImages(t)) add(img);
    await sleep(120);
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

async function downloadUniqueForProduct(p, imgKey, usedHashes) {
  fs.mkdirSync(PHOTOS_DIR, { recursive: true });
  const candidates = await resolveCandidates(p);
  const dest = path.join(PHOTOS_DIR, `${imgKey}-1.jpg`);

  for (const candidate of candidates) {
    const hash = await download(candidate.url, dest);
    if (!hash) continue;
    if (usedHashes.has(hash)) {
      try { fs.unlinkSync(dest); } catch {}
      continue;
    }
    usedHashes.set(hash, imgKey);
    return {
      file: `/products/photos/${imgKey}-1.jpg`,
      wikiTitle: candidate.title,
      hash
    };
  }
  return null;
}

module.exports = {
  PHOTOS_DIR,
  downloadUniqueForProduct,
  md5File: (f) => md5(fs.readFileSync(f)),
  sleep
};
