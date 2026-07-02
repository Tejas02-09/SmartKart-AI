const express = require("express");
const router = express.Router();
const { login, getProfile, logout } = require("../controllers/authController");
const auth = require("../middleware/auth");

router.post("/login", login);
router.get("/profile", auth, getProfile);
router.post("/logout", auth, logout);

module.exports = router;
