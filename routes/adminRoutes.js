const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const admin = require("../middleware/admin");
const {
  getStats,
  getUsers,
  getOrders,
  updateOrderStatus,
  getCoupons,
  createCoupon,
  deleteCoupon,
  validateCouponCode,
  getPendingProducts,
  getAllProducts,
  getProductForReview,
  getAnalytics,
  getPayments,
  getNotifications,
  approveProduct,
  rejectProduct,
  adminDeleteProduct,
  getSellers,
  getCustomers,
  blockSeller,
  unblockSeller
} = require("../controllers/adminController");
const { uploadImage, uploadProductImage } = require("../controllers/uploadController");

router.post("/coupons/validate", auth, validateCouponCode);

router.use(auth, admin);

router.get("/stats", getStats);
router.get("/analytics", getAnalytics);
router.get("/payments", getPayments);
router.get("/notifications", getNotifications);
router.get("/users", getUsers);
router.get("/customers", getCustomers);
router.get("/sellers", getSellers);
router.put("/sellers/:id/block", blockSeller);
router.put("/sellers/:id/unblock", unblockSeller);
router.get("/orders", getOrders);
router.patch("/orders/:id/status", updateOrderStatus);
router.get("/pending-products", getPendingProducts);
router.get("/products/:id/review", getProductForReview);
router.get("/products", getAllProducts);
router.put("/products/:id/approve", approveProduct);
router.put("/products/:id/reject", rejectProduct);
router.delete("/products/:id", adminDeleteProduct);
router.get("/coupons", getCoupons);
router.post("/coupons", createCoupon);
router.delete("/coupons/:id", deleteCoupon);
router.post(
  "/upload-image",
  (req, res, next) => {
    uploadProductImage.single("image")(req, res, (err) => {
      if (err) return res.status(400).json({ message: err.message || "Upload failed" });
      next();
    });
  },
  uploadImage
);

module.exports = router;