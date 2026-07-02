/**
 * Build ProductIndex from approved verified catalog.
 * Run: node scripts/buildProductIndex.js
 */
require("dotenv").config();
const mongoose = require("mongoose");
const { buildIndexFromApprovedCatalog } = require("../services/productKnowledgeIndex");

async function run() {
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI required");
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI);
  const result = await buildIndexFromApprovedCatalog();
  console.log(`Product index built: ${result.upserted}/${result.total} entries`);
  await mongoose.disconnect();
}

run().catch((e) => { console.error(e); process.exit(1); });
