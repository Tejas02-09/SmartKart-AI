const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const seller = require("../middleware/seller");
const {
  getDashboard,
  getAnalytics,
  getShopProfile,
  updateShopProfile,
  getNotifications,
  readNotification,
  readAllNotifications,
  getMyProducts,
  createMyProduct,
  updateMyProduct,
  deleteMyProduct,
  getMyOrders
} = require("../controllers/sellerController");
const { productRules, shopProfileRules, validate } = require("../validators/sellerValidators");
const { uploadImage, uploadProductImage } = require("../controllers/uploadController");

router.use(auth, seller);

router.get("/dashboard", getDashboard);
router.get("/analytics", getAnalytics);
router.get("/profile", getShopProfile);
router.put("/profile", shopProfileRules, validate, updateShopProfile);
router.get("/notifications", getNotifications);
router.put("/notifications/read-all", readAllNotifications);
router.put("/notifications/:id/read", readNotification);
router.get("/products", getMyProducts);
router.post("/products", productRules, validate, createMyProduct);
router.put("/products/:id", productRules, validate, updateMyProduct);
router.delete("/products/:id", deleteMyProduct);
router.get("/orders", getMyOrders);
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
