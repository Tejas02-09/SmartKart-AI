/**
 * Remove duplicate MD5 images from manifest + DB (keeps earliest imgKey per hash).
 * Run: node scripts/dedupeVerifiedImages.js
 */
require("dotenv").config();

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const mongoose = require("mongoose");
const { CATALOG } = require("./productCatalog");
const Product = require("../models/product");
const { resolveVerifiedForCatalog } = require("../utils/verifiedImagePolicy");

const MANIFEST = path.join(__dirname, "verifiedProductImages.json");
const PHOTOS = path.join(__dirname, "../frontend/public/products/photos");

function md5File(f) {
  return crypto.createHash("md5").update(fs.readFileSync(f)).digest("hex");
}

async function run() {
  const raw = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
  const verified = raw.verified || {};
  const hashOwner = {};
  const removed = [];

  for (const [imgKey, entry] of Object.entries(verified)) {
    const url = (entry.files || [])[0];
    if (!url) {
      delete verified[imgKey];
      removed.push(imgKey);
      continue;
    }
    const abs = path.join(PHOTOS, path.basename(url));
    if (!fs.existsSync(abs)) {
      delete verified[imgKey];
      removed.push(imgKey);
      continue;
    }
    const h = md5File(abs);
    if (hashOwner[h] && hashOwner[h] !== imgKey) {
      delete verified[imgKey];
      removed.push(imgKey);
      continue;
    }
    hashOwner[h] = imgKey;
  }

  fs.writeFileSync(MANIFEST, JSON.stringify({ ...raw, verified }, null, 2));

  await mongoose.connect(process.env.MONGO_URI);
  for (const p of CATALOG) {
    const data = resolveVerifiedForCatalog({
      imgKey: p.imgKey,
      brand: p.brand,
      model: p.model,
      subcategory: p.subcategory,
      name: p.name
    });
    await Product.updateMany({ imgKey: p.imgKey }, { $set: data });
  }
  const count = await Product.countDocuments({ isCatalog: true, imageVerified: true });
  await mongoose.disconnect();

  console.log(`Removed duplicate/missing: ${removed.length}`);
  console.log(`Verified in DB: ${count}`);
}

run().catch((e) => { console.error(e); process.exit(1); });
