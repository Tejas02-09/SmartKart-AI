const express = require("express");
const router = express.Router();
const {
  getProducts,
  getCategories,
  getBrands,
  getProductById,
  getReviews
} = require("../controllers/productController");

router.get("/products", getProducts);
router.get("/products/categories/list", getCategories);
router.get("/products/brands/list", getBrands);
router.get("/products/:id", getProductById);
router.get("/products/:id/reviews", getReviews);

module.exports = router;