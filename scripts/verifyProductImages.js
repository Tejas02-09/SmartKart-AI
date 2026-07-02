/**
 * Verify 30+ products: DB -> normalize -> file on disk -> HTTP 200.
 * Run: node scripts/verifyProductImages.js
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const http = require("http");
const mongoose = require("mongoose");
const Product = require("../models/product");
const { normalizeProductImages } = require("../utils/normalizeProduct");
const { CATALOG } = require("./productCatalog");

const PORT = process.env.PORT || 5001;
const PHOTOS_DIR = path.join(__dirname, "../frontend/public/products/photos");
const MIN_OK = 30;
const ELECTRONICS_KEYS = new Set(CATALOG.filter((p) => p.category === "Electronics").map((p) => p.imgKey));

function headUrl(urlPath) {
  return new Promise((resolve) => {
    http.get(`http://127.0.0.1:${PORT}${urlPath}`, (res) => {
      res.resume();
      resolve(res.statusCode);
    }).on("error", () => resolve(0));
  });
}

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  const allVerified = await Product.find({ isCatalog: true, imageVerified: true }).lean();
  const verified = allVerified.filter((p) => ELECTRONICS_KEYS.has(p.imgKey));
  const sample = verified.sort(() => Math.random() - 0.5).slice(0, Math.max(MIN_OK, Math.min(verified.length, 40)));
  console.log(`Electronics verified in DB: ${verified.length} (testing ${sample.length}, need ${MIN_OK} PASS)...\n`);

  let pass = 0;
  const fails = [];

  for (const p of sample) {
    const normalized = normalizeProductImages(p);
    const url = normalized.images?.[0] || null;
    const file = url ? path.join(PHOTOS_DIR, path.basename(url)) : null;
    const fileOk = file && fs.existsSync(file) && fs.statSync(file).size >= 8000;
    const httpStatus = url ? await headUrl(url) : 0;
    const ok = normalized.imageVerified && url && fileOk && httpStatus === 200;
    if (ok) pass++;
    else fails.push({ name: p.name, url, fileOk, httpStatus, apiVerified: normalized.imageVerified });
    console.log(`${ok ? "PASS" : "FAIL"} | ${p.name.slice(0, 50)} | ${url || "no url"} | file:${!!fileOk} http:${httpStatus}`);
  }

  console.log(`\n=== VERIFY REPORT ===`);
  console.log(`DB electronics imageVerified: ${verified.length}`);
  console.log(`Sample tested: ${sample.length}`);
  console.log(`End-to-end PASS: ${pass} (need ${MIN_OK})`);
  console.log(`FAIL count: ${fails.length}`);
  if (fails.length) console.log("Sample fails:", JSON.stringify(fails.slice(0, 5), null, 2));

  await mongoose.disconnect();
  process.exit(pass >= MIN_OK ? 0 : 1);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
