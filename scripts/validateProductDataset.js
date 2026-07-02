require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const Product = require("../models/product");
const { CATALOG } = require("./productCatalog");
const { PHOTOS_DIR, MIN_IMAGE_BYTES, fileOk } = require("../utils/productImageUtils");

function catalogSlug(p) {
  return `${p.brand}-${p.name}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 80);
}

function checkLocalImages(imgKey) {
  const paths = [`${imgKey}-1.jpg`, `${imgKey}-2.jpg`, `${imgKey}.jpg`];
  const found = paths.filter((f) => fileOk(path.join(PHOTOS_DIR, f)));
  return { count: found.length, files: found, multi: found.filter((f) => f.includes("-1") || f.includes("-2")).length >= 2 };
}

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  const dbProducts = await Product.find({ isCatalog: true, status: "Approved" }).lean();
  const report = { passed: [], warnings: [], failed: [], summary: {} };

  for (const c of CATALOG) {
    const slug = catalogSlug(c);
    const db = dbProducts.find((p) => p.slug === slug);
    const img = checkLocalImages(c.imgKey);
    const issues = [];

    if (!db) issues.push("missing in database");
    if (!c.brand) issues.push("missing brand");
    if (!c.description || c.description.length < 40) issues.push("description too short");
    if (!c.specifications || Object.keys(c.specifications).length < 4) issues.push("insufficient specifications");
    if (!c.highlights || c.highlights.length < 3) issues.push("insufficient highlights");
    if (img.count < 2) issues.push(`needs 2 images (found ${img.count} local)`);
    if (db && db.name !== c.name) issues.push("name mismatch db/catalog");

    const entry = { slug, name: c.name, brand: c.brand, images: img.files, imageCount: img.count };
    if (!issues.length) report.passed.push(entry);
    else if (issues.some((i) => i.includes("missing") || i.includes("needs 2"))) report.failed.push({ ...entry, issues });
    else report.warnings.push({ ...entry, issues });
  }

  report.summary = {
    total: CATALOG.length,
    passed: report.passed.length,
    warnings: report.warnings.length,
    failed: report.failed.length,
    passRate: `${Math.round((report.passed.length / CATALOG.length) * 100)}%`
  };

  const out = path.join(__dirname, "productValidationReport.json");
  fs.writeFileSync(out, JSON.stringify(report, null, 2));
  console.log("Validation report:", out);
  console.log(JSON.stringify(report.summary, null, 2));
  if (report.failed.length) {
    console.log("\nFailed products:");
    report.failed.slice(0, 15).forEach((f) => console.log("-", f.slug, ":", f.issues.join("; ")));
  }
  await mongoose.disconnect();
}

run().catch((e) => { console.error(e); process.exit(1); });
