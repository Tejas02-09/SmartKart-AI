const mongoose = require("mongoose");

const seoMetadataSchema = {
  title: { type: String, default: "" },
  description: { type: String, default: "" },
  metaKeywords: { type: [String], default: [] },
  canonicalUrl: { type: String, default: "" },
  slug: { type: String, default: "" },
  openGraph: {
    title: { type: String, default: "" },
    description: { type: String, default: "" },
    image: { type: String, default: "" },
    type: { type: String, default: "product" }
  },
  twitterCard: {
    card: { type: String, default: "summary_large_image" },
    title: { type: String, default: "" },
    description: { type: String, default: "" },
    image: { type: String, default: "" }
  },
  jsonLd: { type: Object, default: {} }
};

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, index: true, unique: true, sparse: true },
  price: { type: Number, required: true },
  brand: { type: String, index: true },
  model: String,
  imgKey: String,
  subcategory: { type: String, index: true },
  tags: { type: [String], index: true, default: [] },
  keywords: { type: [String], index: true, default: [] },
  searchAliases: { type: [String], default: [] },
  synonyms: { type: [String], default: [] },
  useCases: { type: [String], default: [] },
  purpose: { type: [String], index: true, default: [] },
  features: { type: [String], default: [] },
  deliveryTime: { type: String, default: "3-5 business days" },
  warranty: { type: String, default: "1 Year Manufacturer Warranty" },
  sku: { type: String, index: true, sparse: true },
  category: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
  sellerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
  status: {
    type: String,
    enum: ["Pending", "Approved", "Rejected", "Draft"],
    default: "Pending",
    index: true
  },
  isCatalog: { type: Boolean, default: false, index: true },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  approvedAt: { type: Date },
  rejectionReason: { type: String, default: "" },
  description: String,
  shortDescription: String,
  longDescription: String,
  highlights: [String],
  specifications: { type: Object, default: {} },
  seoMetadata: seoMetadataSchema,
  mrp: Number,
  discount: Number,
  stock: { type: Number, default: 0 },
  images: [String],
  imageVerified: { type: Boolean, default: false, index: true },
  productImages: [{
    url: { type: String, required: true },
    alt: { type: String, default: "" },
    type: { type: String, enum: ["front", "rear", "angle", "lifestyle", "detail", "box"], default: "front" }
  }],
  ratingsAverage: { type: Number, default: 0 },
  rating: { type: Number, default: 0 },
  ratingsCount: { type: Number, default: 0 },
  reviewsCount: { type: Number, default: 0 },
  comparePrices: {
    amazon: { type: Number },
    flipkart: { type: Number },
    lastUpdated: { type: Date }
  },
  aiValidation: {
    qualityScore: { type: Number, default: 0 },
    validationReport: {
      issues: { type: [String], default: [] },
      warnings: { type: [String], default: [] },
      checks: { type: [mongoose.Schema.Types.Mixed], default: [] }
    },
    approvalRecommendation: {
      type: String,
      enum: ["approve", "review", "reject"],
      default: "review"
    },
    validatedAt: { type: Date }
  }
}, { timestamps: true });

productSchema.pre("save", function syncSellerId() {
  if (this.seller && !this.sellerId) this.sellerId = this.seller;
  if (this.sellerId && !this.seller) this.seller = this.sellerId;
  if (this.ratingsAverage && !this.rating) this.rating = this.ratingsAverage;
  if (this.ratingsCount && !this.reviewsCount) this.reviewsCount = this.ratingsCount;
  if (this.description && !this.shortDescription) this.shortDescription = this.description;
});

productSchema.index({
  name: "text",
  shortDescription: "text",
  description: "text",
  brand: "text",
  model: "text",
  tags: "text",
  keywords: "text",
  purpose: "text",
  subcategory: "text"
}, {
  weights: {
    name: 10,
    brand: 8,
    model: 8,
    keywords: 6,
    purpose: 6,
    tags: 5,
    subcategory: 4,
    shortDescription: 3,
    description: 2
  },
  name: "product_text_search"
});
productSchema.index({ subcategory: 1, price: 1 });
productSchema.index({ tags: 1, price: 1 });
productSchema.index({ brand: 1, subcategory: 1 });

module.exports = mongoose.models.Product || mongoose.model("Product", productSchema);
