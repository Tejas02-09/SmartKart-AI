require("dotenv").config();
const mongoose = require("mongoose");
const Product = require("../models/product");

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  for (const k of ["apple-magic-mouse", "nike-revolution-6", "asus-rog-swift-pg27aqdm-oled"]) {
    const p = await Product.findOne({ imgKey: k, isCatalog: true }).lean();
    console.log(k, p ? { verified: p.imageVerified, images: p.images?.length, first: p.images?.[0] } : "NOT IN DB");
  }
  const verified = await Product.countDocuments({ isCatalog: true, status: "Approved", imageVerified: true });
  console.log("verified total", verified);
  await mongoose.disconnect();
})();
