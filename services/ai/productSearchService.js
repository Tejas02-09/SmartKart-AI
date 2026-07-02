const Product = require("../../models/product");
const Category = require("../../models/Category");
const User = require("../../models/User");
const { normalizeProductImages } = require("../../utils/normalizeProduct");
const { searchByIntent } = require("../productKnowledgeIndex");
const { resolveSubcategories, matchesSubcategory } = require("./nluService");

function buildSubcategoryFilter(intent) {
  if (!intent.subcategory) return {};
  const subs = resolveSubcategories(intent.subcategory);
  return subs.length === 1 ? { subcategory: subs[0] } : { subcategory: { $in: subs } };
}

async function customerProductFilter(extra = {}) {
  const blocked = await User.find({ role: "seller", isBlocked: true }).select("_id").lean();
  const blockedIds = blocked.map((u) => u._id);
  const filter = {
    status: "Approved",
    isCatalog: true,
    ...extra
  };
  if (blockedIds.length) filter.$nor = [{ seller: { $in: blockedIds } }];
  return filter;
}

function buildPriceFilter(intent) {
  const priceFilter = {};
  if (intent.maxPrice != null) priceFilter.price = { $lte: intent.maxPrice };
  if (intent.minPrice != null) priceFilter.price = { ...(priceFilter.price || {}), $gte: intent.minPrice };
  return priceFilter;
}

function buildBrandFilter(intent) {
  return intent.brand
    ? { brand: new RegExp(`^${intent.brand.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i") }
    : {};
}

function buildSearchStrategies(intent, categoryId) {
  const subFilter = buildSubcategoryFilter(intent);
  const brandFilter = buildBrandFilter(intent);
  const priceFilter = buildPriceFilter(intent);

  const tagFilterExact = intent.tags?.length ? { tags: { $in: intent.tags } } : {};

  const tagFilterFlexible = intent.tags?.length
    ? {
        $or: intent.tags.slice(0, 6).map((t) => ({
          tags: new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")
        }))
      }
    : {};

  const useCaseFilter = intent.useCase === "gaming"
    ? { tags: { $in: ["gaming", "gaming laptop", "rtx", "rog", "legion"] } }
    : intent.useCase === "programming"
      ? { $or: [{ tags: { $in: ["developer", "programming", "coding", "creative", "pro", "macbook pro"] } }, { description: /developer|programming|coding|compile/i }] }
      : intent.useCase === "office"
        ? { $or: [{ tags: { $in: ["office", "business", "student", "everyday", "corporate", "thinkpad", "pavilion"] } }, { description: /office|business|productivity/i }] }
        : {};

  const keywordFilter = intent.keywords?.length > 2 && !intent.subcategory
    ? {
        $or: [
          { tags: { $in: intent.tags } },
          { name: new RegExp(intent.tags.slice(0, 3).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "i") },
          { description: new RegExp(intent.tags.slice(0, 3).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "i") }
        ]
      }
    : {};

  return [
    { label: "strict", filter: { ...subFilter, ...brandFilter, ...tagFilterExact, ...(categoryId ? { category: categoryId } : {}), ...useCaseFilter } },
    { label: "sub-brand", filter: { ...subFilter, ...brandFilter, ...(categoryId ? { category: categoryId } : {}), ...useCaseFilter } },
    { label: "sub-tags", filter: { ...subFilter, ...tagFilterFlexible, ...priceFilter, ...useCaseFilter } },
    { label: "sub-brand-price", filter: { ...subFilter, ...brandFilter, ...priceFilter } },
    { label: "sub-usecase", filter: { ...subFilter, ...useCaseFilter, ...priceFilter } },
    { label: "sub-price", filter: { ...subFilter, ...priceFilter } },
    { label: "brand-tags", filter: { ...brandFilter, ...tagFilterFlexible, ...priceFilter } },
    { label: "sub-only", filter: { ...subFilter, ...(categoryId ? { category: categoryId } : {}) } },
    { label: "brand-only", filter: { ...brandFilter, ...priceFilter } },
    { label: "tags-price", filter: { ...tagFilterFlexible, ...priceFilter } },
    { label: "keyword", filter: keywordFilter },
    { label: "category", filter: categoryId ? { category: categoryId } : {} },
    { label: "price-only", filter: priceFilter }
  ];
}

async function runQuery(baseFilter, priceFilter, extraFilter, sort, limit) {
  const filter = { ...baseFilter, ...priceFilter, ...extraFilter };
  let q = Product.find(filter).populate("category", "name").populate("seller", "shopName name");
  if (sort === "cheap") q = q.sort({ price: 1 });
  else q = q.sort({ ratingsAverage: -1, ratingsCount: -1, price: 1 });
  const raw = await q.limit(limit * 2).lean();
  return raw.map((p) => normalizeProductImages(p));
}

function filterStrictResults(results, intent, limit) {
  let filtered = results;
  if (intent.subcategory) {
    filtered = filtered.filter((p) => matchesSubcategory(p.subcategory, intent.subcategory));
  }
  if (intent.brand) {
    const brandRe = new RegExp(`^${intent.brand.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i");
    filtered = filtered.filter((p) => brandRe.test(p.brand || ""));
  }
  if (intent.maxPrice != null) {
    filtered = filtered.filter((p) => p.price <= intent.maxPrice);
  }
  return filtered.slice(0, limit);
}

async function searchProducts(intent, limit = 5) {
  const queryText = intent.rawMessage || intent.keywords || "";
  if (queryText.trim()) {
    try {
      const { products, strategy } = await searchByIntent(queryText, {
        limit: limit * 2,
        category: intent.category || undefined,
        brand: intent.brand || undefined,
        subcategory: intent.subcategory || undefined,
        maxPrice: intent.maxPrice ?? undefined,
        minPrice: intent.minPrice ?? undefined
      });
      const strict = filterStrictResults(products, intent, limit * 2);
      if (strict.length) {
        return {
          products: strict,
          mongoFilter: { source: "productIndex", strategy },
          strategy: `semantic-${strategy}`
        };
      }
    } catch (err) {
      console.warn("[RAG] Semantic index search failed, falling back to Product collection:", err.message);
    }
  }

  const baseFilter = await customerProductFilter();
  const priceFilter = buildPriceFilter(intent);
  let categoryId = null;
  if (intent.category) {
    const cat = await Category.findOne({ name: intent.category }).lean();
    if (cat) categoryId = cat._id;
  }

  const strategies = buildSearchStrategies(intent, categoryId);
  let lastFilter = {};

  for (const { filter, label } of strategies) {
    if (!Object.keys(filter).length) continue;
    lastFilter = filter;
    const results = await runQuery(baseFilter, priceFilter, filter, intent.sort, limit);
    if (results.length) {
      return {
        products: filterStrictResults(results, intent, limit),
        mongoFilter: { ...baseFilter, ...priceFilter, ...filter },
        strategy: label
      };
    }
  }

  return { products: [], mongoFilter: { ...baseFilter, ...priceFilter, ...lastFilter }, strategy: "none" };
}

async function searchAlternatives(intent, limit = 5) {
  if (intent.maxPrice == null) {
    const relaxed = { ...intent, maxPrice: null };
    const { products, mongoFilter, strategy } = await searchProducts(relaxed, limit);
    return { products, mongoFilter, strategy: `relaxed-${strategy}` };
  }

  const stretchedMax = Math.round(intent.maxPrice * 1.15);
  const stretchedIntent = { ...intent, maxPrice: stretchedMax, tags: [...(intent.tags || []), "alternative"] };
  const baseFilter = await customerProductFilter();
  const priceFilter = { price: { $lte: stretchedMax, $gt: intent.maxPrice } };

  let categoryId = null;
  if (intent.category) {
    const cat = await Category.findOne({ name: intent.category }).lean();
    if (cat) categoryId = cat._id;
  }

  const subFilter = buildSubcategoryFilter(intent);
  const brandFilter = buildBrandFilter(intent);

  const strategies = [
    { ...subFilter, ...brandFilter, ...(categoryId ? { category: categoryId } : {}) },
    { ...subFilter, ...(categoryId ? { category: categoryId } : {}) },
    { ...subFilter, ...brandFilter },
    subFilter,
    brandFilter
  ];

  for (const extra of strategies) {
    if (!Object.keys(extra).length) continue;
    const results = await runQuery(baseFilter, priceFilter, extra, intent.sort, limit);
    if (results.length) {
      return {
        products: filterStrictResults(results, intent, limit),
        mongoFilter: { ...baseFilter, ...priceFilter, ...extra },
        strategy: "budget-stretch-15pct"
      };
    }
  }

  const relaxed = { ...intent, maxPrice: null };
  const fallback = await searchProducts(relaxed, limit);
  return { ...fallback, strategy: `fallback-${fallback.strategy}` };
}

module.exports = { searchProducts, searchAlternatives, customerProductFilter };
