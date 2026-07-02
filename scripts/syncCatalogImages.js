require("dotenv").config();
const mongoose = require("mongoose");
const Product = require("../models/product");
const { CATALOG } = require("./productCatalog");

function catalogSlug(p) {
  return `${p.brand}-${p.name}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 80);
}

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  for (const p of CATALOG) {
    const slug = catalogSlug(p);
    await Product.updateOne({ slug }, {
      $set: {
        images: p.images,
        productImages: p.productImages,
        imgKey: p.imgKey,
        subcategory: p.subcategory,
        tags: p.tags,
        model: p.model,
        features: p.features,
        sku: p.sku,
        warranty: p.warranty,
        deliveryTime: p.deliveryTime
      }
    });
  }
  console.log("Synced premium catalog fields for", CATALOG.length, "products");
  await mongoose.disconnect();
}

run().catch((e) => { console.error(e); process.exit(1); });
