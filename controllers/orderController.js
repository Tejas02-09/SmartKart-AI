const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Product = require("../models/product");
const Payment = require("../models/Payment");
const Coupon = require("../models/Coupon");
const { normalizeCartItems } = require("../utils/normalizeProduct");
const { purgeStaleCartItems } = require("../utils/cartHelpers");
const { validateCoupon } = require("../utils/couponHelpers");
function normalizeOrder(order) {
  if (!order) return order;
  const obj = order.toObject ? order.toObject() : { ...order };
  if (Array.isArray(obj.items)) obj.items = normalizeCartItems(obj.items);
  return obj;
}

/** POST /orders — create order from cart (payment still pending) */
const createOrder = async (req, res) => {
  try {
    const { address, couponCode } = req.body;
    if (!address?.line1 || !address?.city || !address?.state || !address?.postalCode || !address?.phone) {
      return res.status(400).json({ message: "Complete shipping address is required" });
    }

    let cart = await Cart.findOne({ user: req.user.id }).populate("items.product");
    if (!cart?.items?.length) {
      return res.status(400).json({ message: "Cart is empty" });
    }

    const { cart: cleaned, removed } = await purgeStaleCartItems(cart);
    if (!cleaned.items.length) {
      return res.status(400).json({ message: "Cart is empty — items were removed because products are no longer available" });
    }

    const items = [];
    let totalAmount = 0;

    for (const item of cleaned.items) {
      const product = item.product;
      if (!product) continue;
      if (product.status !== "Approved") {
        return res.status(400).json({ message: `${product.name} is no longer available for purchase` });
      }
      if (product.stock < item.quantity) {
        return res.status(400).json({ message: `Insufficient stock for ${product.name}` });
      }
      items.push({
        product: product._id,
        name: product.name,
        quantity: item.quantity,
        price: product.price
      });
      totalAmount += product.price * item.quantity;
    }

    const subtotalAmount = totalAmount;
    let discountAmount = 0;
    let appliedCoupon = null;

    if (couponCode?.trim()) {
      const couponResult = await validateCoupon(couponCode, subtotalAmount);
      if (couponResult.error) {
        return res.status(400).json({ message: couponResult.error });
      }
      discountAmount = couponResult.discountAmount;
      totalAmount = couponResult.totalAmount;
      appliedCoupon = couponResult.coupon;
    }

    const order = await Order.create({
      user: req.user.id,
      items,
      subtotalAmount,
      discountAmount,
      couponCode: appliedCoupon?.code || undefined,
      totalAmount,
      shippingAddress: address,
      status: "Pending",
      paymentStatus: "pending",
      isPaid: false
    });

    if (appliedCoupon) {
      appliedCoupon.usedCount += 1;
      await appliedCoupon.save();
    }

    res.status(201).json({
      message: removed > 0 ? "Order created (unavailable cart items were skipped)" : "Order created",
      order,
      removedUnavailable: removed
    });
  } catch (error) {
    res.status(500).json({ message: "Could not create order", error: error.message });
  }
};

/** GET /orders — user's order history */
const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .populate("items.product");
    res.json({ orders: orders.map(normalizeOrder) });
  } catch (error) {
    res.status(500).json({ message: "Could not fetch orders", error: error.message });
  }
};

/** GET /orders/:id — single order detail */
const getOrderById = async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, user: req.user.id }).populate("items.product");
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json({ order: normalizeOrder(order) });
  } catch (error) {
    res.status(500).json({ message: "Could not fetch order", error: error.message });
  }
};

/** Mark order paid, clear cart, deduct stock — called ONLY after payment verification */
const finalizePaidOrder = async (orderId, userId) => {
  const order = await Order.findById(orderId);
  if (!order || order.user.toString() !== userId.toString()) {
    throw new Error("Order not found");
  }
  if (order.isPaid) return order;

  for (const item of order.items) {
    const product = await Product.findById(item.product);
    if (!product || product.stock < item.quantity) {
      throw new Error(`Insufficient stock for ${item.name || "product"}`);
    }
    product.stock -= item.quantity;
    await product.save();
  }

  order.isPaid = true;
  order.paymentStatus = "paid";
  order.status = "Confirmed";
  await order.save();

  await Cart.findOneAndUpdate({ user: userId }, { items: [] });
  return order;
};

module.exports = { createOrder, getMyOrders, getOrderById, finalizePaidOrder };
