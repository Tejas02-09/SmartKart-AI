const Product = require("../models/product");
const Review = require("../models/Review");
const Category = require("../models/Category");
const { removeProductFromAllCarts, removeProductFromAllWishlists } = require("../utils/cartHelpers");
const { slugify } = require("../middleware/uploadProductImage");
const { normalizeProductImages } = require("../utils/normalizeProduct");
const { searchByIntent } = require("../services/productKnowledgeIndex");
const { prepareProductData } = require("../utils/prepareProductData");

const CUSTOMER_VISIBLE = { status: "Approved", isCatalog: true };

async function customerProductFilter(extra = {}) {
  const User = require("../models/User");
  const blocked = await User.find({ role: "seller", isBlocked: true }).select("_id").lean();
  const blockedIds = blocked.map((u) => u._id);
  const filter = { ...extra, ...CUSTOMER_VISIBLE };
  if (blockedIds.length) {
    filter.$nor = [{ seller: { $in: blockedIds } }];
  }
  return filter;
}

function prepareProductDataLegacy(raw) {
  const data = prepareProductData(raw, { applySeo: true, categoryName: raw.category || "Electronics" });
  if (data.imgKey && data.imageVerified && (!data.images || !data.images.length)) {
    const ext = data.imageExt || ".jpg";
    data.images = [`/products/photos/${data.imgKey}${ext}`];
  } else if (data.imageVerified === false) {
    data.images = [];
    data.productImages = [];
  }
  delete data.imageExt;
  return data;
}

const getProducts = async (req, res) => {
  try {
    const { search, category, brand, subcategory, tag, min, max, sort, page = 1, limit } = req.query;
    const pageNum = Math.max(1, Number(page));
    const pageLimit = Math.min(Number(limit) || 24, 100);

    if (search && String(search).trim().length >= 2) {
      const { products, total, intent, strategy } = await searchByIntent(search, {
        limit: category ? Math.min(300, pageLimit) : pageLimit,
        page: pageNum,
        category: category || undefined,
        brand: brand || undefined,
        subcategory: subcategory || undefined,
        maxPrice: max != null ? Number(max) : undefined,
        minPrice: min != null ? Number(min) : undefined
      });
      return res.json({
        products,
        results: products,
        total,
        page: pageNum,
        pages: Math.ceil(total / pageLimit) || 1,
        limit: pageLimit,
        category: category || null,
        intent: {
          subcategory: intent.subcategory,
          category: intent.category,
          brand: intent.brand,
          maxPrice: intent.maxPrice,
          sort: intent.sort
        },
        strategy
      });
    }

    const filter = await customerProductFilter();
    if (subcategory) filter.subcategory = new RegExp(`^${subcategory}$`, "i");
    if (tag) filter.tags = String(tag).toLowerCase();
    if (brand) filter.brand = new RegExp(`^${brand}$`, "i");
    if (category) {
      const cat = await Category.findOne({ name: category });
      if (cat) filter.category = cat._id;
      else return res.json({ products: [], results: [], total: 0, category });
    }
    if (min || max) filter.price = {};
    if (min) filter.price.$gte = Number(min);
    if (max) filter.price.$lte = Number(max);

    const total = await Product.countDocuments(filter);
    const listLimit = category
      ? Math.min(total || 300, 300)
      : pageLimit;
    const skip = category ? 0 : (pageNum - 1) * listLimit;

    let query = Product.find(filter).populate("category").populate("seller", "name shopName");
    if (sort) query = query.sort(sort);
    else query = query.sort({ name: 1 });

    const raw = await query.skip(skip).limit(pageLimit);
    const products = raw.map((p) => normalizeProductImages(p));

    res.json({
      products,
      results: products,
      total,
      page: pageNum,
      pages: Math.ceil(total / listLimit) || 1,
      limit: listLimit,
      category: category || null
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching products", error: error.message });
  }
};

const searchProductsSemantic = async (req, res) => {
  try {
    const q = req.query.q || req.query.search || "";
    const pageNum = Math.max(1, Number(req.query.page) || 1);
    const pageLimit = Math.min(Number(req.query.limit) || 24, 100);
    const { category, brand, subcategory, min, max } = req.query;

    const { products, total, intent, strategy } = await searchByIntent(q, {
      limit: pageLimit,
      page: pageNum,
      category: category || undefined,
      brand: brand || undefined,
      subcategory: subcategory || undefined,
      maxPrice: max != null ? Number(max) : undefined,
      minPrice: min != null ? Number(min) : undefined
    });

    res.json({
      products,
      results: products,
      total,
      page: pageNum,
      pages: Math.ceil(total / pageLimit) || 1,
      limit: pageLimit,
      query: q,
      intent: {
        subcategory: intent.subcategory,
        category: intent.category,
        brand: intent.brand,
        maxPrice: intent.maxPrice,
        minPrice: intent.minPrice,
        useCase: intent.useCase,
        sort: intent.sort,
        tags: intent.tags
      },
      strategy
    });
  } catch (error) {
    res.status(500).json({ message: "Semantic search failed", error: error.message });
  }
};

const getCategories = async (req, res) => {
  try {
    const categories = await Category.aggregate([
      {
        $lookup: {
          from: "products",
          let: { catId: "$_id" },
          pipeline: [
            { $match: { $expr: { $eq: ["$category", "$$catId"] }, status: "Approved", isCatalog: true } }
          ],
          as: "products"
        }
      },
      { $match: { "products.0": { $exists: true } } },
      {
        $project: {
          name: 1,
          slug: 1,
          productCount: { $size: "$products" }
        }
      },
      { $sort: { name: 1 } }
    ]);
    res.json({ categories });
  } catch (error) {
    res.status(500).json({ message: "Error fetching categories", error: error.message });
  }
};

const getBrands = async (req, res) => {
  try {
    const filter = await customerProductFilter();
    if (req.query.category) {
      const cat = await Category.findOne({ name: req.query.category });
      if (cat) filter.category = cat._id;
    }
    const brands = await Product.distinct("brand", filter);
    res.json({ brands: brands.filter(Boolean).sort() });
  } catch (error) {
    res.status(500).json({ message: "Error fetching brands", error: error.message });
  }
};

const getPromoProducts = async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 8, 12);
    const filter = await customerProductFilter();
    const total = await Product.countDocuments(filter);
    const seed = Number(req.query.seed) || Date.now();
    const skip = total > limit ? (seed % Math.max(1, total - limit + 1)) : 0;

    const raw = await Product.find(filter)
      .populate("category", "name")
      .populate("seller", "shopName")
      .sort({ discount: -1, ratingsAverage: -1, price: -1 })
      .skip(skip)
      .limit(limit);

    const products = raw.map((p) => normalizeProductImages(p));
    res.json({ products, total, seed });
  } catch (error) {
    res.status(500).json({ message: "Error fetching promotions", error: error.message });
  }
};

const getProductById = async (req, res) => {
  try {
    const product = await Product.findOne(await customerProductFilter({ _id: req.params.id }))
      .populate("category")
      .populate("seller", "name shopName");
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json({ product: normalizeProductImages(product) });
  } catch (error) {
    res.status(500).json({ message: "Error fetching product", error: error.message });
  }
};

const createProduct = async (req, res) => {
  try {
    const data = prepareProductDataLegacy(req.body);
    if (data.category) {
      const cat = await Category.findOne({ name: data.category }) || new Category({ name: data.category, slug: slugify(data.category) });
      await cat.save();
      data.category = cat._id;
    }
    data.status = "Approved";
    data.approvedAt = new Date();
    data.approvedBy = req.user.id;
    const product = new Product(data);
    await product.save();
    const populated = await Product.findById(product._id).populate("category");
    res.status(201).json({ message: "Product created", product: normalizeProductImages(populated) });
  } catch (error) {
    res.status(500).json({ message: "Error creating product", error: error.message });
  }
};

const updateProduct = async (req, res) => {
  try {
    const data = prepareProductDataLegacy(req.body);
    if (data.category) {
      const cat = await Category.findOne({ name: data.category }) || new Category({ name: data.category, slug: slugify(data.category) });
      await cat.save();
      data.category = cat._id;
    }
    const product = await Product.findByIdAndUpdate(req.params.id, data, { new: true }).populate("category");
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json({ message: "Product updated", product: normalizeProductImages(product) });
  } catch (error) {
    res.status(500).json({ message: "Error updating product", error: error.message });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    await removeProductFromAllCarts(product._id);
    await removeProductFromAllWishlists(product._id);
    res.json({ message: "Product deleted", product });
  } catch (error) {
    res.status(500).json({ message: "Error deleting product", error: error.message });
  }
};

const addReview = async (req, res) => {
  try {
    const { rating, title, comment } = req.body;
    const productId = req.params.id;
    const product = await Product.findOne(await customerProductFilter({ _id: productId }));
    if (!product) return res.status(404).json({ message: "Product not found or not available" });

    const existing = await Review.findOne({ user: req.user.id, product: productId });
    if (existing) return res.status(400).json({ message: "You have already reviewed this product" });

    const review = new Review({ user: req.user.id, product: productId, rating, title, comment });
    await review.save();

    const agg = await Review.aggregate([
      { $match: { product: review.product } },
      { $group: { _id: "$product", avg: { $avg: "$rating" }, count: { $sum: 1 } } }
    ]);
    if (agg && agg.length) {
      await Product.findByIdAndUpdate(productId, { ratingsAverage: agg[0].avg, ratingsCount: agg[0].count });
    }

    res.status(201).json({ message: "Review added", review });
  } catch (error) {
    res.status(500).json({ message: "Could not add review", error: error.message });
  }
};

const getReviews = async (req, res) => {
  try {
    const productId = req.params.id;
    const reviews = await Review.find({ product: productId }).populate("user", "name");
    res.json({ reviews });
  } catch (error) {
    res.status(500).json({ message: "Could not fetch reviews", error: error.message });
  }
};

module.exports = {
  getProducts,
  searchProductsSemantic,
  getCategories,
  getBrands,
  getPromoProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  addReview,
  getReviews
};
