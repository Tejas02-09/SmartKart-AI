const Order = require("../models/Order");
const Product = require("../models/product");

/** Monthly revenue for last N months (platform-wide or seller-scoped) */
async function getMonthlyRevenue({ sellerId = null, months = 6 } = {}) {
  const start = new Date();
  start.setMonth(start.getMonth() - months + 1);
  start.setDate(1);
  start.setHours(0, 0, 0, 0);

  const orders = await Order.find({ isPaid: true, createdAt: { $gte: start } })
    .populate("items.product", "seller sellerId")
    .lean();

  const buckets = {};
  for (let i = 0; i < months; i++) {
    const d = new Date();
    d.setMonth(d.getMonth() - (months - 1 - i));
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    buckets[key] = { month: key, revenue: 0, orders: 0 };
  }

  orders.forEach((order) => {
    const key = `${order.createdAt.getFullYear()}-${String(order.createdAt.getMonth() + 1).padStart(2, "0")}`;
    if (!buckets[key]) return;

    let amount = 0;
    if (sellerId) {
      order.items.forEach((it) => {
        const sid = it.product?.seller?.toString() || it.product?.sellerId?.toString();
        if (sid === sellerId.toString()) {
          amount += (it.price || 0) * (it.quantity || 1);
        }
      });
    } else {
      amount = order.totalAmount || 0;
    }

    if (amount > 0) {
      buckets[key].revenue += amount;
      buckets[key].orders += 1;
    }
  });

  return Object.values(buckets);
}

/** Top products by units sold for a seller */
async function getTopProducts(sellerId, limit = 5) {
  const orders = await Order.find({ isPaid: true })
    .populate("items.product", "name seller sellerId images imgKey status")
    .lean();

  const counts = {};
  orders.forEach((o) => {
    o.items.forEach((it) => {
      const p = it.product;
      if (!p || p.status !== "Approved") return;
      const sid = p.seller?.toString() || p.sellerId?.toString();
      if (sid !== sellerId.toString()) return;
      const id = p._id.toString();
      if (!counts[id]) counts[id] = { product: p, units: 0, revenue: 0 };
      counts[id].units += it.quantity || 1;
      counts[id].revenue += (it.price || 0) * (it.quantity || 1);
    });
  });

  return Object.values(counts)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, limit);
}

/** Platform order status breakdown */
async function getOrderStatusBreakdown() {
  return Order.aggregate([
    { $match: { isPaid: true } },
    { $group: { _id: "$status", count: { $sum: 1 } } }
  ]);
}

/** Recent platform activities for admin dashboard */
async function getRecentActivities(limit = 10) {
  const [recentOrders, recentProducts, pendingCount] = await Promise.all([
    Order.find({ isPaid: true })
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Product.find({ status: "Pending" })
      .populate("seller", "shopName name")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Product.countDocuments({ status: "Pending" })
  ]);

  const activities = [];

  recentOrders.forEach((o) => {
    activities.push({
      type: "order",
      title: `Order #${o._id.toString().slice(-6)}`,
      subtitle: o.user?.name || "Customer",
      amount: o.totalAmount,
      at: o.createdAt
    });
  });

  recentProducts.forEach((p) => {
    activities.push({
      type: "product_pending",
      title: p.name,
      subtitle: p.seller?.shopName || p.seller?.name || "Seller",
      at: p.createdAt
    });
  });

  activities.sort((a, b) => new Date(b.at) - new Date(a.at));

  return { activities: activities.slice(0, limit), pendingCount };
}

function sellerItemRevenue(order, sellerId) {
  let amount = 0;
  order.items?.forEach((it) => {
    const sid = it.product?.seller?.toString() || it.product?.sellerId?.toString();
    if (sid === sellerId.toString()) {
      amount += (it.price || 0) * (it.quantity || 1);
    }
  });
  return amount;
}

async function getSellerPaidOrders(sellerId, since = null) {
  const filter = { isPaid: true };
  if (since) filter.createdAt = { $gte: since };
  const orders = await Order.find(filter)
    .populate("items.product", "seller sellerId name")
    .populate("user", "name email")
    .sort({ createdAt: -1 })
    .lean();
  return orders.filter((o) => sellerItemRevenue(o, sellerId) > 0);
}

/** Today / week / month revenue + order counts for seller */
async function getSellerPeriodStats(sellerId) {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(startOfDay);
  startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [todayOrders, weekOrders, monthOrders] = await Promise.all([
    getSellerPaidOrders(sellerId, startOfDay),
    getSellerPaidOrders(sellerId, startOfWeek),
    getSellerPaidOrders(sellerId, startOfMonth)
  ]);

  const sum = (list) => list.reduce((s, o) => s + sellerItemRevenue(o, sellerId), 0);

  return {
    todaySales: sum(todayOrders),
    todayOrders: todayOrders.length,
    weeklySales: sum(weekOrders),
    weeklyOrders: weekOrders.length,
    monthlyRevenue: sum(monthOrders),
    monthlyOrders: monthOrders.length
  };
}

/** Last N weeks daily sales for chart */
async function getWeeklySalesChart(sellerId, days = 14) {
  const start = new Date();
  start.setDate(start.getDate() - days + 1);
  start.setHours(0, 0, 0, 0);

  const orders = await getSellerPaidOrders(sellerId, start);
  const buckets = {};
  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    buckets[key] = { date: key, revenue: 0, orders: 0 };
  }

  orders.forEach((o) => {
    const key = new Date(o.createdAt).toISOString().slice(0, 10);
    if (!buckets[key]) return;
    const amt = sellerItemRevenue(o, sellerId);
    if (amt > 0) {
      buckets[key].revenue += amt;
      buckets[key].orders += 1;
    }
  });

  return Object.values(buckets);
}

/** Seller rating from approved product reviews */
async function getSellerRating(sellerId) {
  const products = await Product.find({ seller: sellerId, status: "Approved", ratingsCount: { $gt: 0 } })
    .select("ratingsAverage ratingsCount")
    .lean();
  if (!products.length) return { average: 0, count: 0 };
  const totalReviews = products.reduce((s, p) => s + p.ratingsCount, 0);
  const weighted = products.reduce((s, p) => s + p.ratingsAverage * p.ratingsCount, 0);
  return {
    average: Math.round((weighted / totalReviews) * 10) / 10,
    count: totalReviews
  };
}

/** Order status counts for seller */
async function getSellerOrderStats(sellerId) {
  const orders = await getSellerPaidOrders(sellerId);
  const stats = { Pending: 0, Confirmed: 0, Shipped: 0, Delivered: 0, Cancelled: 0 };
  orders.forEach((o) => {
    if (stats[o.status] !== undefined) stats[o.status] += 1;
  });
  return stats;
}

module.exports = {
  getMonthlyRevenue,
  getTopProducts,
  getOrderStatusBreakdown,
  getRecentActivities,
  getSellerPeriodStats,
  getWeeklySalesChart,
  getSellerRating,
  getSellerOrderStats,
  getSellerPaidOrders,
  sellerItemRevenue
};
