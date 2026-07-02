/**
 * Create the platform admin account (ONLY way to create admin — not via registration).
 * Run: node scripts/seedAdmin.js
 * Login: admin@smartcart.com / admin123
 */
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const User = require("../models/User");
const Cart = require("../models/Cart");
require("dotenv").config();

const ADMIN = {
  name: "Admin",
  email: "admin@smartcart.com",
  password: "admin123",
  role: "admin"
};

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB");

  let user = await User.findOne({ email: ADMIN.email });
  if (user) {
    user.role = "admin";
    await user.save();
    console.log("Admin already exists — role updated:", ADMIN.email);
  } else {
    const hashed = await bcrypt.hash(ADMIN.password, 10);
    user = await User.create({
      name: ADMIN.name,
      email: ADMIN.email,
      password: hashed,
      role: "admin"
    });
    await Cart.create({ user: user._id, items: [] });
    console.log("Admin created:", ADMIN.email, "/ password:", ADMIN.password);
  }

  mongoose.disconnect();
}

run().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
