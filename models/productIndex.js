const mongoose = require("mongoose");

const productIndexSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, unique: true, index: true },
  slug: { type: String, index: true },
  name: { type: String, index: true },
  brand: { type: String, index: true },
  model: String,
  subcategory: { type: String, index: true },
  purpose: { type: [String], index: true, default: [] },
  keywords: { type: [String], index: true, default: [] },
  searchAliases: { type: [String], default: [] },
  synonyms: { type: [String], default: [] },
  useCases: { type: [String], default: [] },
  tags: { type: [String], index: true, default: [] },
  specsText: { type: String, default: "" },
  category: { type: String, index: true },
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
  category: "text",
  subcategory: "text",
  purpose: "text",
  keywords: "text",
  searchAliases: "text",
  synonyms: "text",
  useCases: "text",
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
    searchAliases: 6,
    synonyms: 5,
    useCases: 5,
    tags: 5,
    category: 4,
    subcategory: 4,
    specsText: 3,
    searchBlob: 2
  },
  name: "product_knowledge_text"
});
productIndexSchema.index({ brand: 1, subcategory: 1, price: 1 });
productIndexSchema.index({ purpose: 1, price: 1 });

module.exports = mongoose.models.ProductIndex || mongoose.model("ProductIndex", productIndexSchema);
