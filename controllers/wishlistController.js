const Wishlist = require("../models/Wishlist");
const Cart = require("../models/Cart");
const Product = require("../models/product");
const { normalizeCartItems } = require("../utils/normalizeProduct");
const { purgeStaleWishlistItems } = require("../utils/cartHelpers");

/** GET /wishlist — view user's wishlist */
const viewWishlist = async (req, res) => {
  try {
    let wishlist = await Wishlist.findOne({ user: req.user.id }).populate("items.product");
    if (!wishlist) return res.json({ wishlist: [], removedUnavailable: 0 });
    const { wishlist: cleaned, removed } = await purgeStaleWishlistItems(wishlist);
    res.json({ wishlist: normalizeCartItems(cleaned.items), removedUnavailable: removed });
  } catch (error) {
    res.status(500).json({ message: "Could not fetch wishlist", error: error.message });
  }
};

/** POST /wishlist — add product { productId } */
const addToWishlist = async (req, res) => {
  try {
    const { productId } = req.body;
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: "Product not found" });
    if (product.status !== "Approved") {
      return res.status(400).json({ message: "Only approved products can be wishlisted" });
    }

    let wishlist = await Wishlist.findOne({ user: req.user.id });
    if (!wishlist) {
      wishlist = new Wishlist({ user: req.user.id, items: [{ product: productId }] });
    } else {
      const exists = wishlist.items.some((i) => i.product.toString() === productId);
      if (exists) return res.status(400).json({ message: "Product already in wishlist" });
      wishlist.items.push({ product: productId });
    }
    await wishlist.save();
    await wishlist.populate("items.product");
    await purgeStaleWishlistItems(wishlist);
    res.json({ message: "Added to wishlist", wishlist: normalizeCartItems(wishlist.items) });
  } catch (error) {
    res.status(500).json({ message: "Could not add to wishlist", error: error.message });
  }
};

/** DELETE /wishlist/:productId — remove from wishlist */
const removeFromWishlist = async (req, res) => {
  try {
    const { productId } = req.params;
    const wishlist = await Wishlist.findOne({ user: req.user.id });
    if (!wishlist) return res.status(404).json({ message: "Wishlist not found" });

    wishlist.items = wishlist.items.filter((i) => i.product.toString() !== productId);
    await wishlist.save();
    res.json({ message: "Removed from wishlist", wishlist: wishlist.items });
  } catch (error) {
    res.status(500).json({ message: "Could not remove from wishlist", error: error.message });
  }
};

/** POST /wishlist/:productId/move-to-cart — move item to cart */
const moveToCart = async (req, res) => {
  try {
    const { productId } = req.params;
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: "Product not found" });
    if (product.status !== "Approved") {
      return res.status(400).json({ message: "Only approved products can be added to cart" });
    }

    const wishlist = await Wishlist.findOne({ user: req.user.id });
    if (!wishlist) return res.status(404).json({ message: "Wishlist not found" });

    const inWishlist = wishlist.items.some((i) => i.product.toString() === productId);
    if (!inWishlist) return res.status(404).json({ message: "Product not in wishlist" });

    // Add to cart
    let cart = await Cart.findOne({ user: req.user.id });
    if (!cart) {
      cart = new Cart({ user: req.user.id, items: [{ product: productId, quantity: 1 }] });
    } else {
      const existing = cart.items.find((c) => c.product.toString() === productId);
      if (existing) existing.quantity += 1;
      else cart.items.push({ product: productId, quantity: 1 });
    }
    await cart.save();

    // Remove from wishlist
    wishlist.items = wishlist.items.filter((i) => i.product.toString() !== productId);
    await wishlist.save();

    res.json({ message: "Moved to cart", wishlist: wishlist.items });
  } catch (error) {
    res.status(500).json({ message: "Could not move to cart", error: error.message });
  }
};

module.exports = { viewWishlist, addToWishlist, removeFromWishlist, moveToCart };
