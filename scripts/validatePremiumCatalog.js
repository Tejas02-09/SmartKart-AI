require("dotenv").config();
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const { CATALOG } = require("./productCatalog");
const { PHOTOS_DIR, fileOk } = require("../utils/productImageUtils");

function catalogSlug(p) {
  return `${p.brand}-${p.name}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 80);
}

async function run() {
  const report = { passed: [], failed: [] };
  for (const p of CATALOG) {
    const issues = [];
    if (!p.brand || !p.model) issues.push("missing brand/model");
    if (!p.subcategory) issues.push("missing subcategory");
    if (!p.tags || p.tags.length < 5) issues.push("insufficient tags");
    if (!p.features || p.features.length < 4) issues.push("insufficient features");
    if (!p.productImages || p.productImages.length < 2) issues.push("needs 2+ productImages");
    if (!p.specifications || Object.keys(p.specifications).length < 6) issues.push("incomplete specs");
    if (!p.description || p.description.length < 80) issues.push("short description");
    const local = [1,2,3].filter(n => fileOk(path.join(PHOTOS_DIR, `${p.imgKey}-${n}.jpg`))).length;
    const entry = { slug: catalogSlug(p), name: p.name, subcategory: p.subcategory, localImages: local };
    if (!issues.length && local >= 2) report.passed.push(entry);
    else report.failed.push({ ...entry, issues, localImages: local });
  }
  report.summary = { total: CATALOG.length, passed: report.passed.length, failed: report.failed.length };
  fs.writeFileSync(path.join(__dirname, "premiumCatalogValidation.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report.summary));
  if (process.env.MONGO_URI) {
    await mongoose.connect(process.env.MONGO_URI);
    const Product = require("../models/product");
    const db = await Product.countDocuments({ isCatalog: true, status: "Approved" });
    console.log("DB catalog count:", db);
    await mongoose.disconnect();
  }
}
run().catch(e => { console.error(e); process.exit(1); });
