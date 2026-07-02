const Cart = require("../models/Cart");
const Product = require("../models/product");
const { normalizeCartItems } = require("../utils/normalizeProduct");
const { purgeStaleCartItems } = require("../utils/cartHelpers");

const viewCart = async (req, res) => {
  try {
    let cart = await Cart.findOne({ user: req.user.id }).populate("items.product");
    if (!cart) return res.json({ cart: [], removedUnavailable: 0 });
    const { cart: cleaned, removed } = await purgeStaleCartItems(cart);
    res.json({ cart: normalizeCartItems(cleaned.items), removedUnavailable: removed });
  } catch (error) {
    res.status(500).json({ message: "Could not fetch cart", error: error.message });
  }
};

const addToCart = async (req, res) => {
  try {
    const { productId, quantity } = req.body;
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: "Product not found" });
    if (product.status !== "Approved") {
      return res.status(400).json({ message: "Product is not available for purchase" });
    }

    let cart = await Cart.findOne({ user: req.user.id });
    if (!cart) {
      cart = new Cart({ user: req.user.id, items: [{ product: productId, quantity: quantity || 1 }] });
    } else {
      const existing = cart.items.find((c) => c.product.toString() === productId);
      if (existing) existing.quantity += quantity || 1;
      else cart.items.push({ product: productId, quantity: quantity || 1 });
    }
    await cart.save();
    await cart.populate("items.product");
    await purgeStaleCartItems(cart);
    res.json({ message: "Added to cart", cart: normalizeCartItems(cart.items) });
  } catch (error) {
    res.status(500).json({ message: "Could not add to cart", error: error.message });
  }
};

const removeFromCart = async (req, res) => {
  try {
    const { productId } = req.params;
    const cart = await Cart.findOne({ user: req.user.id });
    if (!cart) return res.status(404).json({ message: "Cart not found" });
    cart.items = cart.items.filter((c) => c.product.toString() !== productId);
    await cart.save();
    await cart.populate("items.product");
    res.json({ message: "Removed from cart", cart: normalizeCartItems(cart.items) });
  } catch (error) {
    res.status(500).json({ message: "Could not remove from cart", error: error.message });
  }
};

const updateQuantity = async (req, res) => {
  try {
    const { productId } = req.params;
    const { quantity } = req.body;
    const cart = await Cart.findOne({ user: req.user.id });
    if (!cart) return res.status(404).json({ message: "Cart not found" });
    const item = cart.items.find((c) => c.product.toString() === productId);
    if (!item) return res.status(404).json({ message: "Item not in cart" });
    item.quantity = quantity;
    await cart.save();
    await cart.populate("items.product");
    res.json({ message: "Quantity updated", cart: normalizeCartItems(cart.items) });
  } catch (error) {
    res.status(500).json({ message: "Could not update quantity", error: error.message });
  }
};

module.exports = { viewCart, addToCart, removeFromCart, updateQuantity };
