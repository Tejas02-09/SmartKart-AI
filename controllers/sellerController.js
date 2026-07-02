const Product = require("../models/product");
const Order = require("../models/Order");
const User = require("../models/User");
const Category = require("../models/Category");
const { prepareProductData, runAiValidation } = require("../utils/prepareProductData");
const { normalizeProductImages } = require("../utils/normalizeProduct");
const { getMonthlyRevenue, getTopProducts, getSellerPeriodStats, getWeeklySalesChart, getSellerRating, getSellerOrderStats, getSellerPaidOrders } = require("../services/analyticsService");
const { getUserNotifications, markRead, markAllRead, notifyUser } = require("../services/notificationService");

const SELLER_PROFILE_FIELDS = "name email phoneNumber shopName shopDescription shopLogo shopBanner gstNumber businessAddress isVerified createdAt";

const getDashboard = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const [productCount, pendingCount, approvedCount, rejectedCount, lowStock, seller, monthlySales, topProducts, notifData, periodStats, weeklyChart, orderStats, rating] = await Promise.all([
      Product.countDocuments({ seller: sellerId }),
      Product.countDocuments({ seller: sellerId, status: "Pending" }),
      Product.countDocuments({ seller: sellerId, status: "Approved" }),
      Product.countDocuments({ seller: sellerId, status: "Rejected" }),
      Product.countDocuments({ seller: sellerId, stock: { $lt: 10 } }),
      User.findById(sellerId).select(SELLER_PROFILE_FIELDS),
      getMonthlyRevenue({ sellerId, months: 6 }),
      getTopProducts(sellerId, 5),
      getUserNotifications(sellerId, { limit: 5 }),
      getSellerPeriodStats(sellerId),
      getWeeklySalesChart(sellerId, 14),
      getSellerOrderStats(sellerId),
      getSellerRating(sellerId)
    ]);

    const myOrders = await getSellerPaidOrders(sellerId);
    const revenue = myOrders.reduce((s, o) => {
      return s + o.items.reduce((si, it) => {
        const sid = it.product?.seller?.toString() || it.product?.sellerId?.toString();
        return sid === sellerId.toString() ? si + (it.price || 0) * (it.quantity || 1) : si;
      }, 0);
    }, 0);

    const yearsSelling = seller?.createdAt
      ? Math.max(1, Math.floor((Date.now() - new Date(seller.createdAt)) / (365.25 * 24 * 60 * 60 * 1000)))
      : 1;

    res.json({
      stats: {
        productCount,
        pendingCount,
        approvedCount,
        rejectedCount,
        lowStock,
        orderCount: myOrders.length,
        revenue,
        ...periodStats,
        monthlySales,
        weeklyChart,
        orderStats,
        topProducts,
        recentOrders: myOrders.slice(0, 5),
        rating,
        yearsSelling
      },
      notifications: notifData.notifications,
      unreadNotifications: notifData.unreadCount,
      seller: seller ? { ...seller.toObject(), yearsSelling, rating } : null
    });
  } catch (error) {
    res.status(500).json({ message: "Could not load seller dashboard", error: error.message });
  }
};

const getAnalytics = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const mongoose = require("mongoose");
    const sellerOid = new mongoose.Types.ObjectId(sellerId);
    const [monthlySales, weeklyChart, topProducts, statusCounts, periodStats, orderStats, rating] = await Promise.all([
      getMonthlyRevenue({ sellerId, months: 12 }),
      getWeeklySalesChart(sellerId, 30),
      getTopProducts(sellerId, 10),
      Product.aggregate([
        { $match: { seller: sellerOid } },
        { $group: { _id: "$status", count: { $sum: 1 } } }
      ]),
      getSellerPeriodStats(sellerId),
      getSellerOrderStats(sellerId),
      getSellerRating(sellerId)
    ]);
    res.json({ monthlySales, weeklyChart, topProducts, statusCounts, periodStats, orderStats, rating });
  } catch (error) {
    res.status(500).json({ message: "Could not load analytics", error: error.message });
  }
};

const getShopProfile = async (req, res) => {
  try {
    const seller = await User.findById(req.user.id).select(SELLER_PROFILE_FIELDS);
    if (!seller) return res.status(404).json({ message: "Seller not found" });
    const [rating, approvedCount] = await Promise.all([
      getSellerRating(req.user.id),
      Product.countDocuments({ seller: req.user.id, status: "Approved" })
    ]);
    const yearsSelling = Math.max(1, Math.floor((Date.now() - new Date(seller.createdAt)) / (365.25 * 24 * 60 * 60 * 1000)));
    res.json({
      profile: {
        ...seller.toObject(),
        rating,
        approvedProductCount: approvedCount,
        yearsSelling
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Could not load shop profile", error: error.message });
  }
};

const updateShopProfile = async (req, res) => {
  try {
    const allowed = ["shopName", "shopDescription", "shopLogo", "shopBanner", "gstNumber", "phoneNumber", "businessAddress"];
    const updates = {};
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    });
    const seller = await User.findOneAndUpdate(
      { _id: req.user.id, role: "seller" },
      { $set: updates },
      { new: true, runValidators: true }
    ).select(SELLER_PROFILE_FIELDS);
    if (!seller) return res.status(404).json({ message: "Seller not found" });
    res.json({ message: "Shop profile updated", profile: seller });
  } catch (error) {
    res.status(500).json({ message: "Could not update shop profile", error: error.message });
  }
};

const getNotifications = async (req, res) => {
  try {
    const data = await getUserNotifications(req.user.id, { limit: 50 });
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: "Could not fetch notifications", error: error.message });
  }
};

const readNotification = async (req, res) => {
  try {
    const n = await markRead(req.user.id, req.params.id);
    if (!n) return res.status(404).json({ message: "Notification not found" });
    res.json({ notification: n });
  } catch (error) {
    res.status(500).json({ message: "Could not update notification", error: error.message });
  }
};

const readAllNotifications = async (req, res) => {
  try {
    await markAllRead(req.user.id);
    res.json({ message: "All notifications marked read" });
  } catch (error) {
    res.status(500).json({ message: "Could not update notifications", error: error.message });
  }
};

const getMyProducts = async (req, res) => {
  try {
    const { status, page = 1, limit = 50 } = req.query;
    const filter = { seller: req.user.id };
    if (status) filter.status = status;
    const skip = (Math.max(1, Number(page)) - 1) * Number(limit);
    const [products, total] = await Promise.all([
      Product.find(filter).populate("category").sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Product.countDocuments(filter)
    ]);
    res.json({
      products: products.map(normalizeProductImages),
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)) || 1
    });
  } catch (error) {
    res.status(500).json({ message: "Could not fetch products", error: error.message });
  }
};

const createMyProduct = async (req, res) => {
  try {
    const categoryName = req.body.category || req.body.newCategory || "Electronics";
    const data = prepareProductData(req.body, { categoryName, applySeo: true });
    if (req.uploadedImgKey) data.imgKey = req.uploadedImgKey;

    const imageCheck = require("../utils/validateProductImages").assertSellerImages(data);
    if (!imageCheck.ok) {
      return res.status(400).json({ message: imageCheck.message });
    }
    data.images = imageCheck.images;

    if (data.category || categoryName) {
      const { slugify } = require("../middleware/uploadProductImage");
      const catName = categoryName;
      const cat = await Category.findOne({ name: catName }) || new Category({ name: catName, slug: slugify(catName) });
      await cat.save();
      data.category = cat._id;
      data.subcategory = data.subcategory || req.body.subcategory || "";
    }

    data.seller = req.user.id;
    data.sellerId = req.user.id;
    data.status = "Pending";
    data.approvedBy = undefined;
    data.approvedAt = undefined;
    data.rejectionReason = "";

    data.aiValidation = await runAiValidation(
      { ...data, category: categoryName },
      Product
    );

    const product = await Product.create(data);
    const populated = await Product.findById(product._id).populate("category seller", "name shopName");

    const admins = await User.find({ role: "admin" }).select("_id");
    const rec = product.aiValidation?.approvalRecommendation || "review";
    await Promise.all(admins.map((a) => notifyUser(a._id, {
      type: "platform",
      title: "New product pending approval",
      message: `"${product.name}" submitted — AI recommends ${rec} (score ${product.aiValidation?.qualityScore ?? 0}/100)`,
      link: "/admin/approvals",
      meta: { productId: product._id, aiValidation: product.aiValidation }
    })));

    res.status(201).json({
      message: "Product submitted for admin approval (status: Pending)",
      product: normalizeProductImages(populated),
      aiValidation: product.aiValidation
    });
  } catch (error) {
    res.status(500).json({ message: "Could not list product", error: error.message });
  }
};

const updateMyProduct = async (req, res) => {
  try {
    const product = await Product.findOne({ _id: req.params.id, seller: req.user.id });
    if (!product) return res.status(404).json({ message: "Product not found or not yours" });

    const categoryName = req.body.category || req.body.newCategory || product.category?.name || "Electronics";
    const data = prepareProductData(req.body, { categoryName, applySeo: true });
    if (req.uploadedImgKey) data.imgKey = req.uploadedImgKey;

    const imageCheck = require("../utils/validateProductImages").assertSellerImages(data);
    if (!imageCheck.ok) {
      return res.status(400).json({ message: imageCheck.message });
    }
    data.images = imageCheck.images;

    if (data.category || categoryName) {
      const { slugify } = require("../middleware/uploadProductImage");
      const catName = categoryName;
      const cat = await Category.findOne({ name: catName }) || new Category({ name: catName, slug: slugify(catName) });
      await cat.save();
      data.category = cat._id;
    }
    delete data.seller;
    delete data.sellerId;
    delete data.status;
    data.status = "Pending";
    data.approvedBy = undefined;
    data.approvedAt = undefined;
    data.rejectionReason = "";
    data.aiValidation = await runAiValidation(
      { ...data, category: categoryName },
      Product,
      req.params.id
    );

    const updated = await Product.findByIdAndUpdate(req.params.id, data, { new: true })
      .populate("category seller", "name shopName");
    res.json({
      message: "Product updated and re-submitted for approval",
      product: normalizeProductImages(updated),
      aiValidation: updated.aiValidation
    });
  } catch (error) {
    res.status(500).json({ message: "Could not update product", error: error.message });
  }
};

const deleteMyProduct = async (req, res) => {
  try {
    const product = await Product.findOneAndDelete({ _id: req.params.id, seller: req.user.id });
    if (!product) return res.status(404).json({ message: "Product not found or not yours" });
    const { removeProductFromAllCarts, removeProductFromAllWishlists } = require("../utils/cartHelpers");
    await removeProductFromAllCarts(product._id);
    await removeProductFromAllWishlists(product._id);
    res.json({ message: "Product removed from marketplace", product });
  } catch (error) {
    res.status(500).json({ message: "Could not delete product", error: error.message });
  }
};

const getMyOrders = async (req, res) => {
  try {
    const sellerId = req.user.id.toString();
    const orders = await Order.find({ isPaid: true })
      .populate("user", "name email")
      .populate("items.product", "name seller sellerId")
      .sort({ createdAt: -1 })
      .limit(100);

    const mine = orders
      .map((o) => {
        const items = o.items.filter((it) => {
          const sid = it.product?.seller?.toString() || it.product?.sellerId?.toString();
          return sid === sellerId;
        });
        if (!items.length) return null;
        const subtotal = items.reduce((s, it) => s + (it.price || 0) * (it.quantity || 1), 0);
        return {
          _id: o._id,
          buyer: o.user,
          status: o.status,
          createdAt: o.createdAt,
          items,
          subtotal
        };
      })
      .filter(Boolean);

    res.json({ orders: mine });
  } catch (error) {
    res.status(500).json({ message: "Could not fetch orders", error: error.message });
  }
};

module.exports = {
  getDashboard,
  getAnalytics,
  getShopProfile,
  updateShopProfile,
  getNotifications,
  readNotification,
  readAllNotifications,
  getMyProducts,
  createMyProduct,
  updateMyProduct,
  deleteMyProduct,
  getMyOrders
};
