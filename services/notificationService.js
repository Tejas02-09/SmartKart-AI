const Notification = require("../models/Notification");

async function notifyUser(userId, { type, title, message, link = "", meta = {} }) {
  return Notification.create({ user: userId, type, title, message, link, meta });
}

async function notifyProductApproved(product, sellerId) {
  return notifyUser(sellerId, {
    type: "product_approved",
    title: "Product approved",
    message: `"${product.name}" is now live on the marketplace.`,
    link: "/seller/products",
    meta: { productId: product._id }
  });
}

async function notifyProductRejected(product, sellerId, reason) {
  return notifyUser(sellerId, {
    type: "product_rejected",
    title: "Product rejected",
    message: `"${product.name}" was rejected: ${reason}`,
    link: "/seller/products",
    meta: { productId: product._id, rejectionReason: reason }
  });
}

async function getUserNotifications(userId, { limit = 20, unreadOnly = false } = {}) {
  const filter = { user: userId };
  if (unreadOnly) filter.read = false;
  const [items, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).limit(limit),
    Notification.countDocuments({ user: userId, read: false })
  ]);
  return { notifications: items, unreadCount };
}

async function markRead(userId, notificationId) {
  return Notification.findOneAndUpdate(
    { _id: notificationId, user: userId },
    { read: true },
    { new: true }
  );
}

async function markAllRead(userId) {
  await Notification.updateMany({ user: userId, read: false }, { read: true });
}

module.exports = {
  notifyUser,
  notifyProductApproved,
  notifyProductRejected,
  getUserNotifications,
  markRead,
  markAllRead
};
