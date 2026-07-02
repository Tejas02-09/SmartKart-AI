const { body, validationResult } = require("express-validator");

const productRules = [
  body("name").trim().notEmpty().withMessage("Product name is required").isLength({ max: 200 }),
  body("brand").trim().notEmpty().withMessage("Brand is required").isLength({ max: 100 }),
  body("description").trim().notEmpty().withMessage("Description is required").isLength({ min: 40, max: 5000 }),
  body("price").isFloat({ min: 1 }).withMessage("Price must be at least ₹1"),
  body("stock").isInt({ min: 0 }).withMessage("Stock must be 0 or more"),
  body("category").trim().notEmpty().withMessage("Category is required"),
  body("images").optional().isArray({ min: 1 }).withMessage("At least one product image is required"),
  body("images.*").optional().isString().trim().isLength({ min: 5 }).withMessage("Invalid image URL"),
  body("imgKey").optional().trim().notEmpty().withMessage("Upload a product image or provide image URLs")
];

const shopProfileRules = [
  body("shopName").optional().trim().isLength({ min: 2, max: 100 }),
  body("shopDescription").optional().trim().isLength({ max: 1000 }),
  body("gstNumber").optional().trim().isLength({ max: 20 }),
  body("phoneNumber").optional().trim().isLength({ max: 15 })
];

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
  }
  next();
}

module.exports = { productRules, shopProfileRules, validate };
