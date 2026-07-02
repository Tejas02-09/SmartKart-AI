require("dotenv").config();
const mongoose = require("mongoose");
const Product = require("../models/product");

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const verified = await Product.find({ isCatalog: true, imageVerified: true }).select("subcategory imgKey").lean();
  const subs = {};
  for (const p of verified) subs[p.subcategory] = (subs[p.subcategory] || 0) + 1;
  console.log("verified by subcategory:", JSON.stringify(subs, null, 2));
  console.log("total verified", verified.length);
  await mongoose.disconnect();
})();
