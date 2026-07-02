require("dotenv").config();
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const mongoose = require("mongoose");
const { CATALOG } = require("./productCatalog");
const Product = require("../models/product");
const PHOTOS = path.join(__dirname, "../frontend/public/products/photos");

function md5File(f) {
  return crypto.createHash("md5").update(fs.readFileSync(f)).digest("hex");
}

async function audit() {
  await mongoose.connect(process.env.MONGO_URI);
  const verified = await Product.find({ isCatalog: true, imageVerified: true }).select("imgKey name brand").lean();
  console.log("DB verified:", verified.length);

  const hashToKeys = {};
  for (const p of verified) {
    const f = path.join(PHOTOS, `${p.imgKey}-1.jpg`);
    if (!fs.existsSync(f)) {
      console.log("MISSING FILE:", p.imgKey);
      continue;
    }
    const h = md5File(f);
    if (!hashToKeys[h]) hashToKeys[h] = [];
    hashToKeys[h].push(p.imgKey);
  }

  const dupes = Object.entries(hashToKeys).filter(([, keys]) => keys.length > 1);
  console.log("Duplicate hash groups:", dupes.length);
  dupes.slice(0, 15).forEach(([h, keys]) => console.log(h.slice(0, 8), keys.join(", ")));

  await mongoose.disconnect();
}

audit().catch(console.error);
