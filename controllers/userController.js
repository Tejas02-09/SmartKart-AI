const User = require("../models/User");
const bcrypt = require("bcrypt");
const { validationResult } = require("express-validator");
const Cart = require("../models/Cart");
const Wishlist = require("../models/Wishlist");

const registerUser = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { name, email, password, phoneNumber, age, role, shopName } = req.body;

    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: "Email already registered" });

    if (role === "admin") {
      return res.status(403).json({ message: "Admin accounts cannot be created via registration" });
    }

    let userRole = role === "seller" ? "seller" : "customer";
    if (userRole === "seller" && !shopName?.trim()) {
      return res.status(400).json({ message: "Shop name is required for seller accounts" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      name,
      email,
      password: hashedPassword,
      phoneNumber,
      age,
      role: userRole,
      shopName: userRole === "seller" ? shopName.trim() : undefined
    });
    await user.save();

    // create empty cart and wishlist
    await Cart.create({ user: user._id, items: [] });
    await Wishlist.create({ user: user._id, items: [] });

    res.status(201).json({
      message: userRole === "seller" ? "Seller account created" : "Customer account created",
      user: { id: user._id, name: user.name, email: user.email, role: user.role, shopName: user.shopName }
    });
  } catch (error) {
    console.error(error);
    const isDb = error.name === "MongoServerSelectionError" || error.name === "MongoNetworkError";
    res.status(isDb ? 503 : 500).json({
      message: isDb ? "Database unavailable — check your internet and MongoDB Atlas connection" : "Registration failed",
      error: error.message
    });
  }
};

const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({ user });
  } catch (error) {
    res.status(500).json({ message: "Could not fetch profile", error: error.message });
  }
};

const updateProfile = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const updates = (({ name, phoneNumber, age, addresses }) => ({ name, phoneNumber, age, addresses }))(req.body);
    const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true }).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({ message: "Profile updated", user });
  } catch (error) {
    res.status(500).json({ message: "Could not update profile", error: error.message });
  }
};

const changePassword = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { oldPassword, newPassword } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const match = await bcrypt.compare(oldPassword, user.password);
    if (!match) return res.status(400).json({ message: "Old password is incorrect" });

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    res.json({ message: "Password changed successfully" });
  } catch (error) {
    res.status(500).json({ message: "Could not change password", error: error.message });
  }
};

module.exports = { registerUser, getProfile, updateProfile, changePassword };