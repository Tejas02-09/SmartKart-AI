const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const admin = require("../middleware/admin");

const {
  getProducts,
  searchProductsSemantic,
  getCategories,
  getBrands,
  getPromoProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  addReview,
  getReviews
} = require("../controllers/productController");
const { createProductValidator } = require("../validators/productValidators");

router.get("/", getProducts);
router.get("/search", searchProductsSemantic);
router.get("/categories/list", getCategories);
router.get("/brands/list", getBrands);
router.get("/promotions/list", getPromoProducts);
router.get("/:id", getProductById);
router.post("/", auth, admin, createProductValidator, createProduct);
router.put("/:id", auth, admin, updateProduct);
router.delete("/:id", auth, admin, deleteProduct);

router.post("/:id/reviews", auth, addReview);
router.get("/:id/reviews", getReviews);

module.exports = router;