require("dotenv").config();
const mongoose = require("mongoose");
const Product = require("../models/product");
const { buildSeoMetadata, prepareProductData } = require("../utils/prepareProductData");
function fail(msg) { console.log("\nSTEP 7: FAIL —", msg); process.exit(1); }
function pass(msg) { console.log("\nSTEP 7: PASS —", msg); }
function assertSeo(seo, label) {
  ["title","description","slug","canonicalUrl","metaKeywords","openGraph","twitterCard","jsonLd"].forEach(k => {
    if (seo[k] == null) fail(`${label}: missing seoMetadata.${k}`);
  });
  if (!seo.metaKeywords?.length) fail(`${label}: missing metaKeywords`);
  if (!seo.openGraph?.title || !seo.openGraph?.image) fail(`${label}: incomplete openGraph`);
  if (!seo.twitterCard?.title) fail(`${label}: incomplete twitterCard`);
  if (!seo.jsonLd?.["@type"]) fail(`${label}: incomplete jsonLd`);
}
async function run() {
  const sampleInput = {
    name: "SEO Test Earbuds Pro", brand: "AudioTest", model: "AT-500", price: 2999, stock: 10,
    subcategory: "Earbuds", description: "Premium wireless earbuds with ANC and 30-hour battery for daily commute.",
    tags: ["earbuds", "bluetooth", "anc"], keywords: ["earbuds", "wireless", "audio"], purpose: ["Music", "Commute"],
    slug: "seo-test-earbuds-pro"
  };
  assertSeo(prepareProductData({ ...sampleInput }, { categoryName: "Electronics" }).seoMetadata, "prepareProductData");
  assertSeo(buildSeoMetadata(sampleInput, "Electronics"), "buildSeoMetadata");
  if (!process.env.MONGO_URI) fail("MONGO_URI required for DB check");
  await mongoose.connect(process.env.MONGO_URI);
  const catalog = await Product.findOne({ status: "Approved", "seoMetadata.title": { $exists: true, $ne: "" } }).lean();
  if (!catalog) fail("No catalog product with SEO metadata in DB");
  assertSeo(catalog.seoMetadata, `DB product "${catalog.name}"`);
  const withSeo = await Product.countDocuments({ status: "Approved", isCatalog: true, "seoMetadata.title": { $regex: /SmartCart/i } });
  const total = await Product.countDocuments({ status: "Approved", isCatalog: true });
  if (withSeo < total * 0.9) fail(`Only ${withSeo}/${total} catalog products have SEO titles`);
  await mongoose.disconnect();
  pass(`SEO populated — ${withSeo}/${total} catalog products have SmartCart SEO titles`);
  process.exit(0);
}
run().catch(e => fail(e.message));
