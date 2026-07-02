require("dotenv").config();
const mongoose = require("mongoose");
const Product = require("../models/product");
const { runAiValidation, prepareProductData } = require("../utils/prepareProductData");
function fail(msg) { console.log("\nSTEP 6: FAIL —", msg); process.exit(1); }
function pass(msg) { console.log("\nSTEP 6: PASS —", msg); }
async function run() {
  if (!process.env.MONGO_URI) fail("MONGO_URI required");
  await mongoose.connect(process.env.MONGO_URI);
  const sample = await Product.findOne({ status: "Approved", subcategory: "Smartphones" }).lean();
  if (!sample) fail("No sample smartphone in catalog");
  const good = prepareProductData({
    name: `Test Validation Phone ${Date.now()}`,
    brand: "TestBrand", model: "TV-100", price: 19999, mrp: 24999, stock: 5,
    subcategory: "Smartphones", category: "Electronics",
    description: "A valid test smartphone listing with adequate description length for marketplace.",
    specifications: sample.specifications,
    tags: ["smartphone", "5g", "test"], features: ["AMOLED", "5G", "Fast charge"],
    keywords: ["phone", "smartphone", "test"], purpose: ["Communication", "Photography"],
    warranty: "1 Year", deliveryTime: "3-5 days"
  }, { categoryName: "Electronics" });
  const goodResult = await runAiValidation(good, Product);
  if (goodResult.qualityScore < 50) fail(`Good product score too low: ${goodResult.qualityScore}`);
  if (!goodResult.validationReport) fail("Missing validationReport");
  if (!["approve", "review"].includes(goodResult.approvalRecommendation)) fail(`Unexpected recommendation ${goodResult.approvalRecommendation}`);
  const bad = prepareProductData({
    name: sample.name, brand: sample.brand, sku: sample.sku, price: -100, mrp: 50, stock: -1,
    subcategory: "Smartphones", category: "Fashion", description: "short", specifications: {}
  }, { categoryName: "Fashion" });
  const badResult = await runAiValidation(bad, Product);
  if (badResult.validationReport.issues.length < 2) fail(`Expected multiple issues, got ${badResult.validationReport.issues.length}`);
  if (badResult.approvalRecommendation !== "reject" && badResult.qualityScore >= 75) fail("Invalid product should recommend reject or low score");
  await mongoose.disconnect();
  pass(`Validation OK — good ${goodResult.qualityScore}/100 (${goodResult.approvalRecommendation}), bad ${badResult.validationReport.issues.length} issues (${badResult.approvalRecommendation})`);
  process.exit(0);
}
run().catch(e => fail(e.message));
