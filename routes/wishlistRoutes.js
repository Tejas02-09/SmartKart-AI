const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const {
  viewWishlist,
  addToWishlist,
  removeFromWishlist,
  moveToCart
} = require("../controllers/wishlistController");

router.get("/", auth, viewWishlist);
router.post("/", auth, addToWishlist);
router.delete("/:productId", auth, removeFromWishlist);
router.post("/:productId/move-to-cart", auth, moveToCart);

module.exports = router;
