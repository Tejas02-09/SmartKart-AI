const mongoose = require("mongoose");
const Coupon = require("../models/Coupon");
require("dotenv").config();

const DEFAULT_COUPONS = [
  { code: "SMART10", description: "10% off on orders 999+", type: "percent", value: 10, minCart: 999, maxDiscount: 500 },
  { code: "FLAT200", description: "200 off on orders 1499+", type: "fixed", value: 200, minCart: 1499 },
  { code: "WELCOME50", description: "50 off first order 499+", type: "fixed", value: 50, minCart: 499 }
];

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB");
  for (const c of DEFAULT_COUPONS) {
    const existing = await Coupon.findOne({ code: c.code });
    if (existing) console.log("Exists:", c.code);
    else {
      await Coupon.create(c);
      console.log("Created:", c.code);
    }
  }
  mongoose.disconnect();
}

run().catch((e) => {
  console.error(e.message);
  process.exit(1);
});