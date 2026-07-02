const User = require("../models/User");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { normalizeRole } = require("../utils/roleHelpers");

const TokenBlacklist = require("../models/TokenBlacklist");
const Cart = require("../models/Cart");

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    if (user.isBlocked) {
      return res.status(403).json({ message: "Account is blocked. Contact platform admin." });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: normalizeRole(user.role),
        shopName: user.shopName
      }
    });
  } catch (error) {
    const isDb = error.name === "MongoServerSelectionError" || error.name === "MongoNetworkError";
    res.status(isDb ? 503 : 500).json({
      message: isDb ? "Database unavailable — check your internet and MongoDB Atlas connection" : "Login failed",
      error: error.message
    });
  }
};

const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });

    const cart = await Cart.findOne({ user: req.user.id }).populate("items.product");
    res.json({ user, cart: cart ? cart.items : [] });
  } catch (error) {
    res.status(500).json({ message: "Could not fetch profile", error: error.message });
  }
};

const logout = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) return res.status(400).json({ message: "No token provided" });
    const token = authHeader.split(" ")[1];
    // decode to get expiry
    const decoded = jwt.decode(token);
    const expiresAt = decoded && decoded.exp ? new Date(decoded.exp * 1000) : undefined;
    await TokenBlacklist.create({ token, expiresAt });
    res.json({ message: "Logged out" });
  } catch (error) {
    res.status(500).json({ message: "Logout failed", error: error.message });
  }
};

module.exports = { login, getProfile, logout };
