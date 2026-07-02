const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
function w(rel, c) {
  const full = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, c, "utf8");
  console.log("wrote", rel);
}

w("models/productIndex.js", `const mongoose = require("mongoose");

const productIndexSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, unique: true, index: true },
  slug: { type: String, index: true },
  name: { type: String, index: true },
  brand: { type: String, index: true },
  model: String,
  category: String,
  subcategory: { type: String, index: true },
  purpose: { type: [String], index: true, default: [] },
  keywords: { type: [String], index: true, default: [] },
  tags: { type: [String], index: true, default: [] },
  specsText: { type: String, default: "" },
  price: { type: Number, index: true },
  rating: { type: Number, index: true },
  reviewsCount: { type: Number, default: 0 },
  imageVerified: { type: Boolean, default: false, index: true },
  status: { type: String, default: "Approved", index: true },
  searchBlob: { type: String, default: "" }
}, { timestamps: true });

productIndexSchema.index({
  name: "text",
  brand: "text",
  model: "text",
  subcategory: "text",
  purpose: "text",
  keywords: "text",
  tags: "text",
  specsText: "text",
  searchBlob: "text"
}, {
  weights: {
    name: 10,
    brand: 8,
    model: 8,
    purpose: 7,
    keywords: 6,
    tags: 5,
    subcategory: 4,
    specsText: 3,
    searchBlob: 2
  },
  name: "product_knowledge_text"
});
productIndexSchema.index({ brand: 1, subcategory: 1, price: 1 });
productIndexSchema.index({ purpose: 1, price: 1 });
productIndexSchema.index({ keywords: 1 });

module.exports = mongoose.models.ProductIndex || mongoose.model("ProductIndex", productIndexSchema);
`);

console.log("phase1Setup part 1 done");
