const express = require("express");
const router = express.Router();
const { registerUser, getProfile, updateProfile, changePassword } = require("../controllers/userController");
const auth = require("../middleware/auth");
const { body } = require("express-validator");

router.post(
  "/register",
  [
    body("name").notEmpty().withMessage("Name is required"),
    body("email").isEmail().withMessage("Valid email is required"),
    body("password").isLength({ min: 6 }).withMessage("Password min 6 chars")
  ],
  registerUser
);

router.get("/profile", auth, getProfile);
router.put(
  "/profile",
  auth,
  [body("name").optional().isString(), body("phoneNumber").optional().isString()],
  updateProfile
);
router.put(
  "/change-password",
  auth,
  [body("oldPassword").notEmpty(), body("newPassword").isLength({ min: 6 })],
  changePassword
);

module.exports = router;