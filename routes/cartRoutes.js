const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const { viewCart, addToCart, removeFromCart, updateQuantity } = require("../controllers/cartController");

router.get("/", auth, viewCart);
router.post("/", auth, addToCart);
router.delete("/:productId", auth, removeFromCart);
router.put("/update/:productId", auth, updateQuantity);

module.exports = router;
