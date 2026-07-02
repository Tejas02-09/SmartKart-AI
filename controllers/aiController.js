const { chat, parseIntent, searchCatalog } = require("../services/aiAssistantService");
const { compareProducts } = require("../services/ai/productRanker");
const Product = require("../models/product");
const { normalizeProductImages } = require("../utils/normalizeProduct");
const { ELECTRONICS_SUBCATEGORIES } = require("../services/ai/nluService");

const DEFAULT_SUGGESTIONS = [
  "Samsung phone under 25000",
  "Gaming laptop under 80000",
  "Programming laptop",
  "Bluetooth earbuds under 5000",
  "Sony headphones",
  "TV under 50000"
];

const postChat = async (req, res) => {
  try {
    const { message, history } = req.body;
    if (!message || !String(message).trim()) {
      return res.status(400).json({ message: "Message is required" });
    }
    if (String(message).length > 500) {
      return res.status(400).json({ message: "Message too long (max 500 characters)" });
    }

    const safeHistory = Array.isArray(history)
      ? history.filter((h) => h && (h.role === "user" || h.role === "assistant") && h.content).slice(-10)
      : [];

    const result = await chat(String(message).trim(), safeHistory);
    res.json({
      ...result,
      rag: {
        catalogSize: 162,
        categories: ELECTRONICS_SUBCATEGORIES.length,
        requiresContext: result.mode !== "clarification"
      }
    });
  } catch (error) {
    console.error("AI chat error:", error);
    res.status(500).json({ message: "AI assistant unavailable", error: error.message });
  }
};

const getSuggestions = (_req, res) => {
  res.json({ suggestions: DEFAULT_SUGGESTIONS, catalog: "electronics", productCount: 162 });
};

const postSearch = async (req, res) => {
  try {
    const { query, history } = req.body;
    if (!query || !String(query).trim()) {
      return res.status(400).json({ message: "Query is required" });
    }
    const intent = parseIntent(String(query).trim(), Array.isArray(history) ? history : []);
    const products = await searchCatalog(intent, 8);
    res.json({ intent: { subcategory: intent.subcategory, brand: intent.brand, maxPrice: intent.maxPrice, useCase: intent.useCase, vague: intent.vague }, products, count: products.length });
  } catch (error) {
    res.status(500).json({ message: "Search failed", error: error.message });
  }
};

const postCompare = async (req, res) => {
  try {
    const ids = req.body.productIds || req.body.ids || [];
    if (!Array.isArray(ids) || ids.length < 2) {
      return res.status(400).json({ message: "At least 2 productIds required" });
    }
    if (ids.length > 4) {
      return res.status(400).json({ message: "Maximum 4 products per comparison" });
    }

    const products = await Product.find({
      _id: { $in: ids },
      status: "Approved",
      isCatalog: true
    }).populate("category", "name").lean();

    if (products.length < 2) {
      return res.status(404).json({ message: "Need at least 2 approved catalog products to compare" });
    }

    const ordered = ids
      .map((id) => products.find((p) => String(p._id) === String(id)))
      .filter(Boolean);

    const comparison = compareProducts(ordered);
    res.json({
      ...comparison,
      products: ordered.map(normalizeProductImages),
      source: "mongodb_specs_only"
    });
  } catch (error) {
    res.status(500).json({ message: "Product comparison failed", error: error.message });
  }
};

module.exports = { postChat, getSuggestions, postSearch, postCompare };
