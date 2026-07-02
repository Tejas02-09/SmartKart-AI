/**
 * Catalog validation report — run after seed.
 * Run: node scripts/validateCatalog.js
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const { CATALOG } = require("./productCatalog");
const { validateCatalog } = require("../utils/productValidator");

async function run() {
  const report = validateCatalog(CATALOG);
  const out = {
    summary: {
      total: report.total,
      passed: report.passed,
      failed: report.failed,
      passRate: report.passRate,
      duplicateHashes: report.duplicateHashes
    },
    failed: report.results.filter((r) => !r.valid).map((r) => ({
      imgKey: r.imgKey,
      name: r.name,
      issues: r.issues
    }))
  };

  const outPath = path.join(__dirname, "catalogValidationReport.json");
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2), "utf8");
  console.log(JSON.stringify(out.summary, null, 2));

  if (process.env.MONGO_URI) {
    await mongoose.connect(process.env.MONGO_URI);
    const Product = require("../models/product");
    const dbTotal = await Product.countDocuments({ isCatalog: true, status: "Approved" });
    const verified = await Product.countDocuments({ isCatalog: true, status: "Approved", imageVerified: true });
    console.log("DB:", { dbTotal, verified });
    await mongoose.disconnect();
  }
}

run().catch((e) => { console.error(e); process.exit(1); });
