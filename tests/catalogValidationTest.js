/**
 * Catalog validation tests — verify seeded products pass validator.
 * Run: node tests/catalogValidationTest.js
 */
require("dotenv").config();
const mongoose = require("mongoose");
const { CATALOG } = require("../scripts/productCatalog");
const { validateCatalog, MAX_IMAGES } = require("../utils/productValidator");
const { resolveVerifiedImages } = require("../utils/verifiedImagePolicy");

const SAMPLES = [
  { imgKey: "apple-magic-mouse", mustNotMatch: /fruit|malus|apple orchard/i, label: "Apple Magic Mouse (NOT fruit)" },
  { imgKey: "asus-rog-swift-pg27aqdm-oled", mustNotMatch: /imac|macbook/i, label: "ASUS monitor (NOT iMac)" }
];

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function run() {
  let passed = 0;
  let failed = 0;

  const report = validateCatalog(CATALOG);
  console.log("Catalog validation:", {
    total: report.total,
    passed: report.passed,
    passRate: report.passRate,
    withImages: report.withImages,
    withoutImages: report.withoutImages,
    duplicateHashes: report.duplicateHashes
  });

  assert(report.total >= 750, `Expected 750+ catalog products, got ${report.total}`);
  assert(report.passRate >= 95, `Expected 95%+ pass rate, got ${report.passRate}%`);
  assert(report.duplicateHashes === 0, `Expected 0 duplicate hashes, got ${report.duplicateHashes}`);

  const overLimit = CATALOG.filter((p) => (p.productImages || []).length > MAX_IMAGES);
  assert(overLimit.length === 0, `${overLimit.length} products exceed ${MAX_IMAGES} image limit`);

  for (const sample of SAMPLES) {
    const product = CATALOG.find((p) => p.imgKey === sample.imgKey);
    if (!product?.imageVerified) {
      console.log("SKIP (no verified image):", sample.label);
      continue;
    }
    const verified = resolveVerifiedImages(product);
    const altText = verified.productImages.map((i) => i.alt).join(" ");
    assert(!sample.mustNotMatch.test(altText), `${sample.label} failed alt check`);
    assert(verified.imageVerified, `${sample.label} not imageVerified`);
    assert(verified.productImages.length <= MAX_IMAGES, `${sample.label} exceeds image limit`);
    console.log("PASS:", sample.label);
    passed++;
  }

  if (process.env.MONGO_URI) {
    await mongoose.connect(process.env.MONGO_URI);
    const Product = require("../models/product");
    const dbProducts = await Product.find({ isCatalog: true, status: "Approved" }).lean();
    const dbReport = validateCatalog(dbProducts.map((p) => ({
      ...p,
      category: p.category?.name || "Electronics"
    })));
    console.log("DB validation pass rate:", dbReport.passRate + "%");
    assert(dbReport.duplicateHashes === 0, "DB has duplicate image hashes");
    await mongoose.disconnect();
  }

  console.log(`\nTests passed: ${passed}, failed: ${failed}`);
  if (failed) process.exit(1);
}

run().catch((e) => {
  console.error("FAIL:", e.message);
  process.exit(1);
});
