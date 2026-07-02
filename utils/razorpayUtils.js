const crypto = require("crypto");

const isSimulate = () => process.env.RAZORPAY_SIMULATE === "true";

/** Verify Razorpay payment signature (HMAC SHA256) */
function verifySignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;
  const body = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expected = crypto.createHmac("sha256", secret).update(body).digest("hex");
  return expected === razorpaySignature;
}

/** Generate a simulate payment id for test mode */
function simulatePaymentId() {
  return `pay_sim_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

module.exports = { isSimulate, verifySignature, simulatePaymentId };
