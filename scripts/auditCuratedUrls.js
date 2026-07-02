/**
 * HEAD-audit every URL in curatedProductImageUrls.js
 * Run: node scripts/auditCuratedUrls.js
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const https = require("https");
const { CATALOG } = require("./productCatalog");

const UA = "Mozilla/5.0 (compatible; SmartCartBot/1.0)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let CURATED = {};
try { CURATED = require("./curatedProductImageUrls"); } catch { CURATED = {}; }

function head(url) {
  return new Promise((resolve) => {
    const req = https.request(url, { method: "HEAD", headers: { "User-Agent": UA }, timeout: 15000 }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve(head(res.headers.location));
      }
      resolve({ ok: res.statusCode === 200, status: res.statusCode, bytes: res.headers["content-length"] });
    });
    req.on("error", () => resolve({ ok: false, status: 0 }));
    req.on("timeout", () => { req.destroy(); resolve({ ok: false, status: "timeout" }); });
    req.end();
  });
}

function brandTokens(p) {
  return String(p.brand).toLowerCase().replace(/[^a-z0-9]/g, "");
}

function modelTokens(p) {
  const stop = new Set(["gb", "tb", "pro", "max", "plus", "gen", "with", "the", "and", "wifi", "5g"]);
  return String(p.model).toLowerCase().replace(/[^a-z0-9]+/g, " ").split(" ")
    .filter((t) => t.length > 1 && !stop.has(t));
}

function scoreMatch(p, url) {
  const t = url.toLowerCase();
  let s = 0;
  const b = brandTokens(p);
  if (b && t.includes(b)) s += 4;
  for (const m of modelTokens(p)) {
    if (t.includes(m)) s += 2;
  }
  if (/logo|wordmark|flag|\.svg|fruit|malus|orchard|spire|descent|post-it|macbook|iphone_15/i.test(t)) s -= 8;
  return s;
}

async function run() {
  const report = { ok: [], bad404: [], badOther: [], wrongProduct: [], missing: [] };
  const urlStatus = {};

  for (const p of CATALOG) {
    const urls = CURATED[p.imgKey];
    if (!urls || urls.length < 3) {
      report.missing.push(p.imgKey);
      continue;
    }
    let productOk = true;
    for (const u of urls.slice(0, 3)) {
      if (!urlStatus[u]) {
        await sleep(800);
        urlStatus[u] = await head(u);
      }
      const st = urlStatus[u];
      if (!st.ok) {
        productOk = false;
        if (st.status === 404) report.bad404.push({ imgKey: p.imgKey, url: u, status: st.status });
        else report.badOther.push({ imgKey: p.imgKey, url: u, status: st.status });
      }
      const match = scoreMatch(p, u);
      if (match < 2) {
        report.wrongProduct.push({ imgKey: p.imgKey, name: p.name, url: u, score: match });
      }
    }
    if (productOk) report.ok.push(p.imgKey);
  }

  const out = {
    summary: {
      catalog: CATALOG.length,
      withUrls: CATALOG.length - report.missing.length,
      allUrlsOk: report.ok.length,
      missingUrls: report.missing.length,
      bad404Count: report.bad404.length,
      badOtherCount: report.badOther.length,
      wrongProductFlags: report.wrongProduct.length
    },
    missing: report.missing,
    bad404: report.bad404.slice(0, 50),
    badOther: report.badOther.slice(0, 30),
    wrongProduct: report.wrongProduct.slice(0, 80)
  };

  const outPath = path.join(__dirname, "curatedUrlAuditReport.json");
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2), "utf8");
  console.log(JSON.stringify(out.summary, null, 2));
  console.log("Report:", outPath);
}

run().catch((e) => { console.error(e); process.exit(1); });
