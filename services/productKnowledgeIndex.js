/**
 * Product Knowledge Index service — Phase 2 semantic search (no LLM/RAG).
 */
const Product = require("../models/product");
const ProductIndex = require("../models/productIndex");
const { flattenSpecs } = require("../utils/productSpecSchemas");
const { parseIntent, resolveSubcategories, matchesSubcategory } = require("./ai/nluService");
const { normalizeProductImages } = require("../utils/normalizeProduct");

const PURPOSE_BY_USE_CASE = {
  programming: ["Programming"],
  gaming: ["Gaming"],
  office: ["Office", "Productivity"],
  student: ["Office", "Productivity", "Programming"],
  camera: ["Photography"]
};

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildSearchBlob(doc) {
  return [
    doc.name,
    doc.brand,
    doc.model,
    doc.subcategory,
    doc.category,
    ...(doc.purpose || []),
    ...(doc.keywords || []),
    ...(doc.searchAliases || []),
    ...(doc.synonyms || []),
    ...(doc.useCases || []),
    ...(doc.tags || []),
    doc.specsText
  ].filter(Boolean).join(" ").toLowerCase();
}

function productToIndexDoc(product, categoryName) {
  const specsText = flattenSpecs(product.specifications);
  const base = {
    productId: product._id,
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    model: product.model,
    category: categoryName || "",
    subcategory: product.subcategory,
    purpose: product.purpose || [],
    keywords: product.keywords || [],
    searchAliases: product.searchAliases || [],
    synonyms: product.synonyms || [],
    useCases: product.useCases || [],
    tags: product.tags || [],
    specsText,
    price: product.price,
    rating: product.rating || product.ratingsAverage || 0,
    reviewsCount: product.reviewsCount || product.ratingsCount || 0,
    imageVerified: Boolean(product.imageVerified),
    status: product.status
  };
  base.searchBlob = buildSearchBlob(base);
  return base;
}

async function upsertProductIndex(product, categoryName) {
  const doc = productToIndexDoc(product, categoryName);
  return ProductIndex.findOneAndUpdate(
    { productId: product._id },
    { $set: doc },
    { upsert: true, new: true }
  );
}

async function buildIndexFromApprovedCatalog() {
  require("../models/Category");
  const products = await Product.find({
    isCatalog: true,
    status: "Approved"
  }).populate("category", "name").lean();

  let upserted = 0;
  for (const p of products) {
    await upsertProductIndex(p, p.category?.name);
    upserted++;
  }
  return { total: products.length, upserted };
}

function stripBudgetFromQuery(text) {
  return String(text)
    .replace(/(?:under|below|max(?:imum)?|upto|up to|within|less than)\s*(?:₹|rs\.?|inr)?\s*[\d,]+(?:\.\d+)?\s*(?:k|l|lac|lakh)?/gi, "")
    .replace(/budget\s*(?:of|is|:)?\s*(?:₹|rs\.?|inr)?\s*[\d,]+(?:\.\d+)?\s*(?:k|l|lac|lakh)?/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

function parseSearchIntent(query, overrides = {}) {
  const intent = parseIntent(query);
  const lower = String(query).toLowerCase();

  if (
    /\b(phone|smartphone|mobile)\b/i.test(lower) &&
    /\b(camera|photography|photo|picture|megapixel|mp)\b/i.test(lower)
  ) {
    intent.subcategory = intent.subcategory || "Smartphones";
    intent.category = intent.category || "Electronics";
    intent.useCase = "camera";
    intent.tags.push("camera", "photography", "camera phone");
    if (/\b(best|top|great|good|highest|excellent)\b/i.test(lower)) intent.sort = "rating";
  }

  if (/\bprogramming\b/i.test(lower) && /\blaptop\b/i.test(lower)) {
    intent.subcategory = "Laptops";
    intent.category = "Electronics";
    intent.useCase = "programming";
  }

  if (/\bstudent\b/i.test(lower) && /\blaptop\b/i.test(lower)) {
    intent.subcategory = "Laptops";
    intent.category = "Electronics";
    intent.useCase = "student";
    intent.tags.push("student", "student laptop", "budget");
  }

  if (/\bgaming\b/i.test(lower) && /\blaptop\b/i.test(lower)) {
    intent.subcategory = "Laptops";
    intent.category = "Electronics";
    intent.useCase = "gaming";
  }

  if (overrides.category) intent.category = overrides.category;
  if (overrides.brand) intent.brand = overrides.brand;
  if (overrides.subcategory) intent.subcategory = overrides.subcategory;

  intent.tags = [...new Set(intent.tags)].slice(0, 14);
  return intent;
}

function buildPurposeFilter(useCase) {
  if (!useCase) return null;
  const purposes = PURPOSE_BY_USE_CASE[useCase];
  if (!purposes?.length) return null;
  return { purpose: { $in: purposes.map((p) => new RegExp(`^${escapeRegex(p)}$`, "i")) } };
}

function buildUseCaseFilter(useCase) {
  if (useCase === "programming") {
    return {
      $or: [
        { purpose: { $in: [/programming/i] } },
        { tags: { $in: ["programming", "developer", "coding", "macbook pro", "thinkpad"] } },
        { keywords: { $in: ["programming", "developer", "coding"] } },
        { searchAliases: { $in: [/programming laptop/i] } },
        { specsText: /developer|programming|coding|compile/i }
      ]
    };
  }
  if (useCase === "camera") {
    return {
      $or: [
        { purpose: { $in: [/photography/i] } },
        { tags: { $in: ["camera", "photography", "camera phone", "computational photography"] } },
        { specsText: /camera|48mp|50mp|108mp|telephoto|ois/i }
      ]
    };
  }
  if (useCase === "student") {
    return {
      $or: [
        { purpose: { $in: [/office|productivity|programming/i] } },
        { tags: { $in: ["student", "student laptop", "budget", "pavilion", "ideapad", "vivobook"] } },
        { searchAliases: { $in: [/student laptop/i] } },
        { price: { $lte: 55000 } }
      ]
    };
  }
  if (useCase === "gaming") {
    return {
      $or: [
        { purpose: { $in: [/gaming/i] } },
        { tags: { $in: ["gaming", "gaming laptop", "rtx", "rog", "legion"] } }
      ]
    };
  }
  if (useCase === "office") {
    return {
      $or: [
        { purpose: { $in: [/office|productivity/i] } },
        { tags: { $in: ["office", "business", "student", "thinkpad", "pavilion"] } }
      ]
    };
  }
  return buildPurposeFilter(useCase);
}

function buildIndexFilter(intent, overrides = {}) {
  const filter = { status: "Approved" };
  const category = overrides.category || intent.category;
  const subcategory = overrides.subcategory || intent.subcategory;
  const brand = overrides.brand || intent.brand;

  if (category) filter.category = new RegExp(`^${escapeRegex(category)}$`, "i");
  if (subcategory) {
    const subs = resolveSubcategories(subcategory);
    filter.subcategory = subs.length === 1 ? subs[0] : { $in: subs };
  }
  if (brand) filter.brand = new RegExp(`^${escapeRegex(brand)}`, "i");

  const maxPrice = overrides.maxPrice ?? intent.maxPrice;
  const minPrice = overrides.minPrice ?? intent.minPrice;
  if (maxPrice != null || minPrice != null) {
    filter.price = {};
    if (maxPrice != null) filter.price.$lte = maxPrice;
    if (minPrice != null) filter.price.$gte = minPrice;
  }

  return filter;
}

function buildTextSearchTerms(query, intent) {
  const cleaned = stripBudgetFromQuery(query);
  const parts = cleaned.split(/\s+/).filter((w) => w.length >= 2);
  if (parts.length) return parts.join(" ");

  const fallback = [
    intent.subcategory,
    intent.brand,
    ...(intent.tags || []).slice(0, 6)
  ].filter(Boolean);
  return fallback.join(" ");
}

function buildSort(intent, hasText) {
  if (intent.sort === "cheap") {
    return hasText
      ? { score: { $meta: "textScore" }, price: 1, rating: -1 }
      : { price: 1, rating: -1 };
  }
  if (hasText) {
    return { score: { $meta: "textScore" }, rating: -1, reviewsCount: -1, price: 1 };
  }
  return { rating: -1, reviewsCount: -1, price: 1 };
}

async function queryIndex(filter, textTerms, sort, limit) {
  const mongoFilter = { ...filter };
  const projection = {};
  let hasText = false;

  if (textTerms) {
    mongoFilter.$text = { $search: textTerms };
    projection.score = { $meta: "textScore" };
    hasText = true;
  }

  return ProductIndex.find(mongoFilter, projection)
    .sort(buildSort(sort, hasText))
    .limit(limit)
    .lean();
}

async function runSearchStrategies(query, intent, limit, overrides) {
  const textTerms = buildTextSearchTerms(query, intent);
  const useCaseFilter = buildUseCaseFilter(intent.useCase);
  const baseFilter = buildIndexFilter(intent, overrides);

  const strategies = [
    { filter: { ...baseFilter, ...(useCaseFilter || {}) }, text: textTerms },
    { filter: { ...baseFilter, ...(useCaseFilter || {}) }, text: null },
    { filter: baseFilter, text: textTerms },
    { filter: { status: "Approved", subcategory: baseFilter.subcategory }, text: textTerms }
  ];
  if (!baseFilter.subcategory) {
    strategies.push({ filter: { status: "Approved" }, text: textTerms });
  }

  for (const { filter, text } of strategies) {
    if (!Object.keys(filter).length) continue;
    const hits = await queryIndex(filter, text, intent, limit);
    if (hits.length) return { hits, strategy: text ? "text+filter" : "filter" };
  }

  const blobTerms = stripBudgetFromQuery(query).toLowerCase().split(/\s+/).filter((w) => w.length >= 3);
  if (blobTerms.length) {
    const regexFilter = {
      status: "Approved",
      searchBlob: new RegExp(blobTerms.slice(0, 4).map(escapeRegex).join("|"), "i")
    };
    if (baseFilter.subcategory) regexFilter.subcategory = baseFilter.subcategory;
    if (baseFilter.price) regexFilter.price = baseFilter.price;
    const hits = await ProductIndex.find(regexFilter)
      .sort(buildSort(intent, false))
      .limit(limit)
      .lean();
    if (hits.length) return { hits, strategy: "blob-regex" };
  }

  return { hits: [], strategy: "none" };
}

async function hydrateProducts(hits) {
  if (!hits.length) return [];
  require("../models/Category");
  const ids = hits.map((h) => h.productId);
  const User = require("../models/User");
  const blocked = await User.find({ role: "seller", isBlocked: true }).select("_id").lean();
  const blockedIds = blocked.map((u) => u._id);

  const filter = {
    _id: { $in: ids },
    status: "Approved",
    isCatalog: true
  };
  if (blockedIds.length) filter.$nor = [{ seller: { $in: blockedIds } }];

  const products = await Product.find(filter)
    .populate("category", "name")
    .populate("seller", "name shopName")
    .lean();

  const byId = new Map(products.map((p) => [String(p._id), p]));
  return ids
    .map((id) => byId.get(String(id)))
    .filter(Boolean)
    .map((p) => normalizeProductImages(p));
}

async function searchByIntent(query, options = {}) {
  const terms = String(query || "").trim();
  const limit = Math.min(Number(options.limit) || 24, 100);
  const page = Math.max(1, Number(options.page) || 1);
  const overrides = {
    category: options.category || null,
    brand: options.brand || null,
    subcategory: options.subcategory || null,
    maxPrice: options.maxPrice,
    minPrice: options.minPrice
  };

  if (!terms) {
    return { products: [], hits: [], intent: parseSearchIntent("", overrides), total: 0, strategy: "empty" };
  }

  const intent = parseSearchIntent(terms, overrides);
  const fetchLimit = limit * page;
  const { hits, strategy } = await runSearchStrategies(terms, intent, fetchLimit, overrides);

  let filtered = hits;
  if (intent.maxPrice != null) {
    filtered = filtered.filter((h) => h.price <= intent.maxPrice);
  }
  if (intent.subcategory) {
    filtered = filtered.filter((h) => matchesSubcategory(h.subcategory, intent.subcategory));
  }

  const start = (page - 1) * limit;
  const pageHits = filtered.slice(start, start + limit);
  const products = await hydrateProducts(pageHits);

  return {
    products,
    hits: pageHits,
    intent,
    total: filtered.length,
    strategy
  };
}

module.exports = {
  buildSearchBlob,
  productToIndexDoc,
  upsertProductIndex,
  buildIndexFromApprovedCatalog,
  parseSearchIntent,
  searchByIntent
};
