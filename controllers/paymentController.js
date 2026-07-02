const crypto = require("crypto");
const Order = require("../models/Order");
const Payment = require("../models/Payment");
const { getRazorpayInstance } = require("../config/razorpay");
const { isSimulate, verifySignature, simulatePaymentId } = require("../utils/razorpayUtils");
const { finalizePaidOrder } = require("./orderController");

/** POST /payments/create-order { orderId } */
const createPaymentOrder = async (req, res) => {
  try {
    const { orderId } = req.body;
    if (!orderId) return res.status(400).json({ message: "orderId is required" });

    const order = await Order.findOne({ _id: orderId, user: req.user.id });
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (order.isPaid) return res.status(400).json({ message: "Order is already paid" });

    const simulate = isSimulate();
    const amountPaise = Math.round(order.totalAmount * 100);

    let razorpayOrderId;
    if (simulate) {
      razorpayOrderId = `order_sim_${order._id}_${Date.now()}`;
    } else {
      const rzp = getRazorpayInstance();
      if (!rzp) {
        return res.status(500).json({ message: "Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET or enable RAZORPAY_SIMULATE=true" });
      }
      const rzpOrder = await rzp.orders.create({
        amount: amountPaise,
        currency: "INR",
        receipt: order._id.toString(),
        notes: { orderId: order._id.toString(), userId: req.user.id.toString() }
      });
      razorpayOrderId = rzpOrder.id;
    }

    order.razorpayOrderId = razorpayOrderId;
    await order.save();

    await Payment.findOneAndUpdate(
      { order: order._id },
      {
        user: req.user.id,
        order: order._id,
        razorpayOrderId,
        amount: order.totalAmount,
        currency: "INR",
        status: "created"
      },
      { upsert: true, new: true }
    );

    res.json({
      keyId: process.env.RAZORPAY_KEY_ID || "rzp_test_simulate",
      razorpayOrderId,
      amount: amountPaise,
      currency: "INR",
      orderId: order._id,
      simulate
    });
  } catch (error) {
    res.status(500).json({ message: "Could not create payment order", error: error.message });
  }
};

/** POST /payments/verify — signature verification BEFORE marking paid */
const verifyPayment = async (req, res) => {
  try {
    const {
      orderId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      simulate
    } = req.body;

    if (!orderId) return res.status(400).json({ message: "orderId is required" });

    const order = await Order.findOne({ _id: orderId, user: req.user.id });
    if (!order) return res.status(404).json({ message: "Order not found" });

    const payment = await Payment.findOne({ order: order._id });
    if (!payment) return res.status(404).json({ message: "Payment record not found" });

    // Idempotent — safe on refresh / duplicate submit
    if (order.isPaid && payment.status === "paid") {
      return res.json({ message: "Payment already verified", order, payment, alreadyPaid: true });
    }

    if (order.isPaid) {
      return res.status(400).json({ message: "Order is already paid" });
    }

    const rzpOrderId = razorpay_order_id || order.razorpayOrderId;
    if (rzpOrderId !== order.razorpayOrderId) {
      return res.status(400).json({ message: "Payment order mismatch" });
    }

    let paymentId = razorpay_payment_id;

    if (simulate && isSimulate()) {
      paymentId = paymentId || simulatePaymentId();
    } else {
      if (!razorpay_payment_id || !razorpay_signature) {
        return res.status(400).json({ message: "Payment details incomplete" });
      }
      const valid = verifySignature({
        razorpayOrderId: rzpOrderId,
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignature: razorpay_signature
      });
      if (!valid) {
        payment.status = "failed";
        payment.failureReason = "Signature verification failed";
        await payment.save();
        order.paymentStatus = "failed";
        await order.save();
        return res.status(400).json({ message: "Payment verification failed. Order was not marked as paid." });
      }
      paymentId = razorpay_payment_id;
    }

    payment.razorpayPaymentId = paymentId;
    payment.status = "paid";
    payment.verifiedAt = new Date();
    await payment.save();

    const finalized = await finalizePaidOrder(order._id, req.user.id);

    res.json({
      message: "Payment verified successfully",
      order: finalized,
      payment: {
        razorpayOrderId: payment.razorpayOrderId,
        razorpayPaymentId: payment.razorpayPaymentId,
        amount: payment.amount,
        status: payment.status,
        verifiedAt: payment.verifiedAt
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Payment verification error", error: error.message });
  }
};

/** POST /payments/failure { orderId, reason } */
const paymentFailure = async (req, res) => {
  try {
    const { orderId, reason } = req.body;
    if (!orderId) return res.status(400).json({ message: "orderId is required" });

    const order = await Order.findOne({ _id: orderId, user: req.user.id });
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (order.isPaid) return res.status(400).json({ message: "Order is already paid" });

    const existing = await Payment.findOne({ order: order._id });
    if (existing?.status === "paid") {
      return res.status(400).json({ message: "Payment already completed" });
    }

    order.paymentStatus = "failed";
    await order.save();

    await Payment.findOneAndUpdate(
      { order: order._id },
      {
        user: req.user.id,
        order: order._id,
        razorpayOrderId: order.razorpayOrderId || "unknown",
        amount: order.totalAmount,
        status: "failed",
        failureReason: reason || "Payment cancelled or failed"
      },
      { upsert: true }
    );

    res.json({ message: "Payment failure recorded", orderId: order._id });
  } catch (error) {
    res.status(500).json({ message: "Could not record payment failure", error: error.message });
  }
};

module.exports = { createPaymentOrder, verifyPayment, paymentFailure };
