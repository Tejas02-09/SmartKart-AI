const User = require("../models/User");
const Product = require("../models/product");
const Order = require("../models/Order");
const Coupon = require("../models/Coupon");
const { validateCoupon } = require("../utils/couponHelpers");
const { normalizeProductImages } = require("../utils/normalizeProduct");
const { removeProductFromAllCarts, removeProductFromAllWishlists } = require("../utils/cartHelpers");
const { notifyProductApproved, notifyProductRejected, getUserNotifications } = require("../services/notificationService");
const Payment = require("../models/Payment");
const { getMonthlyRevenue, getOrderStatusBreakdown, getRecentActivities } = require("../services/analyticsService");

/** GET /admin/stats — dashboard statistics */
const getStats = async (req, res) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const startOfMonth = new Date(startOfDay.getFullYear(), startOfDay.getMonth(), 1);

    const [totalProducts, approvedProducts, pendingProducts, rejectedProducts, totalCustomers, totalSellers, orderStats, lowStock, monthlyRevenue, orderBreakdown, recentData, pendingOrders, deliveredOrders, todayOrders, todayRevenueAgg, monthlyOrders, totalPayments, paidPayments] = await Promise.all([
      Product.countDocuments(),
      Product.countDocuments({ status: "Approved" }),
      Product.countDocuments({ status: "Pending" }),
      Product.countDocuments({ status: "Rejected" }),
      User.countDocuments({ role: { $in: ["customer", "buyer", "user"] } }),
      User.countDocuments({ role: "seller" }),
      Order.aggregate([
        { $match: { isPaid: true } },
        { $group: { _id: null, totalOrders: { $sum: 1 }, totalRevenue: { $sum: "$totalAmount" } } }
      ]),
      Product.countDocuments({ status: "Approved", stock: { $lt: 10 } }),
      getMonthlyRevenue({ months: 6 }),
      getOrderStatusBreakdown(),
      getRecentActivities(8),
      Order.countDocuments({ status: "Pending", isPaid: true }),
      Order.countDocuments({ status: "Delivered", isPaid: true }),
      Order.countDocuments({ isPaid: true, createdAt: { $gte: startOfDay } }),
      Order.aggregate([
        { $match: { isPaid: true, createdAt: { $gte: startOfDay } } },
        { $group: { _id: null, revenue: { $sum: "$totalAmount" } } }
      ]),
      Order.countDocuments({ isPaid: true, createdAt: { $gte: startOfMonth } }),
      Payment.countDocuments(),
      Payment.countDocuments({ status: "paid" })
    ]);

    const stats = orderStats[0] || { totalOrders: 0, totalRevenue: 0 };

    res.json({
      stats: {
        totalProducts,
        approvedProducts,
        pendingProducts,
        rejectedProducts,
        totalCustomers,
        totalSellers,
        totalUsers: totalCustomers + totalSellers,
        lowStockProducts: lowStock,
        totalOrders: stats.totalOrders,
        totalRevenue: stats.totalRevenue,
        pendingOrders,
        deliveredOrders,
        todayOrders,
        todayRevenue: todayRevenueAgg[0]?.revenue || 0,
        monthlyOrders,
        totalPayments,
        paidPayments,
        monthlyRevenue,
        orderBreakdown,
        recentActivities: recentData.activities
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Could not fetch stats", error: error.message });
  }
};

/** GET /admin/users?search= — list users with optional search */
const getUsers = async (req, res) => {
  try {
    const { search = "" } = req.query;
    const filter = { role: { $ne: "admin" } };

    if (search.trim()) {
      const q = search.trim();
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { email: { $regex: q, $options: "i" } }
      ];
    }

    const users = await User.find(filter)
      .select("-password")
      .sort({ _id: -1 })
      .limit(100);

    res.json({ users, count: users.length });
  } catch (error) {
    res.status(500).json({ message: "Could not fetch users", error: error.message });
  }
};

/** GET /admin/orders — list all orders with filters */
const getOrders = async (req, res) => {
  try {
    const { status, paymentStatus, search = "" } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (paymentStatus) filter.paymentStatus = paymentStatus;

    let orders = await Order.find(filter)
      .populate("user", "name email")
      .populate("items.product", "name images imgKey")
      .sort({ createdAt: -1 })
      .limit(200);

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      orders = orders.filter(
        (o) =>
          o._id.toString().includes(q) ||
          o.user?.name?.toLowerCase().includes(q) ||
          o.user?.email?.toLowerCase().includes(q)
      );
    }

    res.json({ orders, count: orders.length });
  } catch (error) {
    res.status(500).json({ message: "Could not fetch orders", error: error.message });
  }
};

/** PATCH /admin/orders/:id/status — update order lifecycle */
const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: `Status must be one of: ${allowed.join(", ")}` });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (!order.isPaid && status !== "Cancelled" && status !== "Pending") {
      return res.status(400).json({ message: "Cannot ship or deliver an unpaid order" });
    }

    order.status = status;
    await order.save();

    res.json({ message: "Order status updated", order });
  } catch (error) {
    res.status(500).json({ message: "Could not update order", error: error.message });
  }
};

/** GET /admin/coupons */
const getCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.json({ coupons });
  } catch (error) {
    res.status(500).json({ message: "Could not fetch coupons", error: error.message });
  }
};

/** POST /admin/coupons */
const createCoupon = async (req, res) => {
  try {
    const { code, description, type, value, minCart, maxDiscount, expiresAt } = req.body;
    if (!code?.trim() || value == null) {
      return res.status(400).json({ message: "Code and value are required" });
    }

    const existing = await Coupon.findOne({ code: code.trim().toUpperCase() });
    if (existing) return res.status(400).json({ message: "Coupon code already exists" });

    const coupon = await Coupon.create({
      code: code.trim().toUpperCase(),
      description: description || "",
      type: type === "fixed" ? "fixed" : "percent",
      value: Number(value),
      minCart: Number(minCart) || 0,
      maxDiscount: maxDiscount != null ? Number(maxDiscount) : null,
      expiresAt: expiresAt ? new Date(expiresAt) : null
    });

    res.status(201).json({ message: "Coupon created", coupon });
  } catch (error) {
    res.status(500).json({ message: "Could not create coupon", error: error.message });
  }
};

/** DELETE /admin/coupons/:id */
const deleteCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findByIdAndDelete(req.params.id);
    if (!coupon) return res.status(404).json({ message: "Coupon not found" });
    res.json({ message: "Coupon deleted", coupon });
  } catch (error) {
    res.status(500).json({ message: "Could not delete coupon", error: error.message });
  }
};

/** POST /coupons/validate — validate coupon for cart total (authenticated) */
const validateCouponCode = async (req, res) => {
  try {
    const { code, subtotal } = req.body;
    const result = await validateCoupon(code, Number(subtotal) || 0);
    if (result.error) return res.status(400).json({ message: result.error });
    res.json({
      valid: true,
      code: result.coupon.code,
      type: result.coupon.type,
      value: result.coupon.value,
      discountAmount: result.discountAmount,
      totalAmount: result.totalAmount,
      description: result.coupon.description
    });
  } catch (error) {
    res.status(500).json({ message: "Could not validate coupon", error: error.message });
  }
};

/** GET /admin/pending-products — approval queue */
const getPendingProducts = async (req, res) => {
  try {
    const products = await Product.find({ status: "Pending" })
      .populate("category", "name")
      .populate("seller", "name email shopName")
      .sort({ createdAt: -1 });
    res.json({ products: products.map(normalizeProductImages), count: products.length });
  } catch (error) {
    res.status(500).json({ message: "Could not fetch pending products", error: error.message });
  }
};

/** GET /admin/products — all products (any status), paginated */
const getAllProducts = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 50 } = req.query;
    const filter = status ? { status } : {};
    if (search && String(search).trim().length >= 2) {
      const q = String(search).trim();
      filter.$or = [
        { name: new RegExp(q, "i") },
        { brand: new RegExp(q, "i") },
        { subcategory: new RegExp(q, "i") }
      ];
    }
    const pageNum = Math.max(1, Number(page));
    const pageLimit = Math.min(Math.max(1, Number(limit) || 50), 200);
    const skip = (pageNum - 1) * pageLimit;
    const total = await Product.countDocuments(filter);
    const products = await Product.find(filter)
      .populate("category", "name")
      .populate("seller", "name shopName email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageLimit);
    res.json({
      products: products.map(normalizeProductImages),
      count: products.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / pageLimit) || 1,
      limit: pageLimit
    });
  } catch (error) {
    res.status(500).json({ message: "Could not fetch products", error: error.message });
  }
};

/** PUT /admin/products/:id/approve */
const approveProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    product.status = "Approved";
    product.approvedBy = req.user.id;
    product.approvedAt = new Date();
    product.rejectionReason = "";
    await product.save();
    const sellerId = product.seller || product.sellerId;
    if (sellerId) await notifyProductApproved(product, sellerId);
    const populated = await Product.findById(product._id)
      .populate("category", "name")
      .populate("seller", "name shopName email");
    res.json({ message: "Product approved — now visible to customers", product: normalizeProductImages(populated) });
  } catch (error) {
    res.status(500).json({ message: "Could not approve product", error: error.message });
  }
};

/** PUT /admin/products/:id/reject */
const rejectProduct = async (req, res) => {
  try {
    const { rejectionReason } = req.body;
    if (!rejectionReason?.trim()) {
      return res.status(400).json({ message: "Rejection reason is required" });
    }
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    product.status = "Rejected";
    product.rejectionReason = rejectionReason.trim();
    product.approvedBy = undefined;
    product.approvedAt = undefined;
    await product.save();
    await removeProductFromAllCarts(product._id);
    await removeProductFromAllWishlists(product._id);
    const sellerId = product.seller || product.sellerId;
    if (sellerId) await notifyProductRejected(product, sellerId, rejectionReason.trim());
    res.json({ message: "Product rejected", product: normalizeProductImages(product) });
  } catch (error) {
    res.status(500).json({ message: "Could not reject product", error: error.message });
  }
};

/** DELETE /admin/products/:id — admin delete any product */
const adminDeleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    await removeProductFromAllCarts(product._id);
    await removeProductFromAllWishlists(product._id);
    res.json({ message: "Product deleted", product });
  } catch (error) {
    res.status(500).json({ message: "Could not delete product", error: error.message });
  }
};

/** GET /admin/products/:id/review — full product detail for admin review */
const getProductForReview = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate("category", "name slug")
      .populate("seller", "name email shopName shopDescription createdAt")
      .populate("approvedBy", "name email");
    if (!product) return res.status(404).json({ message: "Product not found" });

    let sellerRating = { average: 0, count: 0 };
    if (product.seller) {
      const sellerProducts = await Product.find({ seller: product.seller._id, status: "Approved" }).select("ratingsAverage ratingsCount");
      const rated = sellerProducts.filter((p) => p.ratingsCount > 0);
      if (rated.length) {
        sellerRating.count = rated.reduce((s, p) => s + p.ratingsCount, 0);
        sellerRating.average = rated.reduce((s, p) => s + p.ratingsAverage * p.ratingsCount, 0) / sellerRating.count;
        sellerRating.average = Math.round(sellerRating.average * 10) / 10;
      }
    }

    res.json({
      product: normalizeProductImages(product),
      sellerRating,
      aiValidation: product.aiValidation || null
    });
  } catch (error) {
    res.status(500).json({ message: "Could not fetch product", error: error.message });
  }
};

/** GET /admin/analytics */
const getAnalytics = async (req, res) => {
  try {
    const [monthlyRevenue, orderBreakdown, recentData] = await Promise.all([
      getMonthlyRevenue({ months: 12 }),
      getOrderStatusBreakdown(),
      getRecentActivities(15)
    ]);
    res.json({ monthlyRevenue, orderBreakdown, recentActivities: recentData.activities });
  } catch (error) {
    res.status(500).json({ message: "Could not fetch analytics", error: error.message });
  }
};

/** GET /admin/sellers */
const getSellers = async (req, res) => {
  try {
    const sellers = await User.find({ role: "seller" }).select("-password").sort({ createdAt: -1 }).lean();
    const productCounts = await Product.aggregate([
      { $match: { seller: { $in: sellers.map((s) => s._id) } } },
      { $group: { _id: "$seller", total: { $sum: 1 }, approved: { $sum: { $cond: [{ $eq: ["$status", "Approved"] }, 1, 0] } }, pending: { $sum: { $cond: [{ $eq: ["$status", "Pending"] }, 1, 0] } } } }
    ]);
    const countMap = Object.fromEntries(productCounts.map((r) => [String(r._id), r]));
    const enriched = sellers.map((s) => {
      const stats = countMap[String(s._id)] || { total: 0, approved: 0, pending: 0 };
      return { ...s, productCount: stats.total, approvedCount: stats.approved, pendingCount: stats.pending };
    });
    res.json({ sellers: enriched, count: enriched.length });
  } catch (error) {
    res.status(500).json({ message: "Could not fetch sellers", error: error.message });
  }
};

/** GET /admin/customers */
const getCustomers = async (req, res) => {
  try {
    const customers = await User.find({ role: { $in: ["customer", "buyer", "user"] } })
      .select("-password")
      .sort({ createdAt: -1 })
      .limit(200);
    res.json({ customers, count: customers.length });
  } catch (error) {
    res.status(500).json({ message: "Could not fetch customers", error: error.message });
  }
};

/** PUT /admin/sellers/:id/block */
const blockSeller = async (req, res) => {
  try {
    const seller = await User.findOne({ _id: req.params.id, role: "seller" });
    if (!seller) return res.status(404).json({ message: "Seller not found" });
    seller.isBlocked = true;
    await seller.save();
    res.json({ message: "Seller blocked", seller: { id: seller._id, name: seller.name, email: seller.email, isBlocked: true } });
  } catch (error) {
    res.status(500).json({ message: "Could not block seller", error: error.message });
  }
};

/** PUT /admin/sellers/:id/unblock */
const unblockSeller = async (req, res) => {
  try {
    const seller = await User.findOne({ _id: req.params.id, role: "seller" });
    if (!seller) return res.status(404).json({ message: "Seller not found" });
    seller.isBlocked = false;
    await seller.save();
    res.json({ message: "Seller unblocked", seller: { id: seller._id, isBlocked: false } });
  } catch (error) {
    res.status(500).json({ message: "Could not unblock seller", error: error.message });
  }
};

/** GET /admin/payments */
const getPayments = async (req, res) => {
  try {
    const payments = await Payment.find()
      .populate("user", "name email")
      .populate("order", "totalAmount status")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    res.json({ payments, count: payments.length });
  } catch (error) {
    res.status(500).json({ message: "Could not fetch payments", error: error.message });
  }
};

/** GET /admin/notifications */
const getNotifications = async (req, res) => {
  try {
    const data = await getUserNotifications(req.user.id, { limit: 50 });
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: "Could not fetch notifications", error: error.message });
  }
};

module.exports = {
  getStats,
  getUsers,
  getOrders,
  updateOrderStatus,
  getCoupons,
  createCoupon,
  deleteCoupon,
  validateCouponCode,
  getPendingProducts,
  getAllProducts,
  getProductForReview,
  getAnalytics,
  getPayments,
  getNotifications,
  approveProduct,
  rejectProduct,
  adminDeleteProduct,
  getSellers,
  getCustomers,
  blockSeller,
  unblockSeller
};
