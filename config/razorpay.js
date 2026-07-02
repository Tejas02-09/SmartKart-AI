const Razorpay = require("razorpay");
const { isSimulate } = require("../utils/razorpayUtils");

function getRazorpayInstance() {
  if (isSimulate()) return null;
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id || !key_secret) return null;
  return new Razorpay({ key_id, key_secret });
}

module.exports = { getRazorpayInstance };
