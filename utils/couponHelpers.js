const Coupon = require("../models/Coupon");

function computeDiscount(coupon, subtotal) {
  if (coupon.type === "fixed") {
    return Math.min(coupon.value, subtotal);
  }
  let discount = Math.round((subtotal * coupon.value) / 100);
  if (coupon.maxDiscount != null) {
    discount = Math.min(discount, coupon.maxDiscount);
  }
  return Math.min(discount, subtotal);
}

async function validateCoupon(code, subtotal) {
  if (!code?.trim()) return { error: "Coupon code is required" };

  const coupon = await Coupon.findOne({ code: code.trim().toUpperCase(), isActive: true });
  if (!coupon) return { error: "Invalid or expired coupon code" };
  if (coupon.expiresAt && coupon.expiresAt < new Date()) {
    return { error: "This coupon has expired" };
  }
  if (subtotal < coupon.minCart) {
    return { error: `Minimum cart value Rs.${coupon.minCart} required for this coupon` };
  }

  const discountAmount = computeDiscount(coupon, subtotal);
  return {
    coupon,
    discountAmount,
    totalAmount: Math.max(0, subtotal - discountAmount)
  };
}

module.exports = { validateCoupon, computeDiscount };