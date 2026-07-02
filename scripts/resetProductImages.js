/**
 * Clear all catalog product images in MongoDB (metadata-only / placeholder policy).
 * Does not promote images from disk or manifest — use admin workflow to verify later.
 * Run: node scripts/resetProductImages.js
 */
require("dotenv").config();
const mongoose = require("mongoose");
const Product = require("../models/product");

async function run() {
  await mongoose.connect(process.env.MONGO_URI);

  await Product.updateMany(
    { isCatalog: true },
    { $set: { images: [], productImages: [], imageVerified: false } }
  );

  const total = await Product.countDocuments({ isCatalog: true });
  const withImages = await Product.countDocuments({ isCatalog: true, imageVerified: true });
  console.log(`Catalog products: ${total}`);
  console.log(`Verified images: ${withImages}`);
  console.log(`Placeholders: ${total - withImages}`);
  console.log("Blind disk/manifest sync is DISABLED — images cleared in DB only.");
  await mongoose.disconnect();
}

if (require.main === module) {
  run().catch((e) => { console.error(e); process.exit(1); });
}

module.exports = { run };
