const { isCustomer } = require("../utils/roleHelpers");

const customer = (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: "Unauthorized" });
  if (!isCustomer(req.user.role)) {
    return res.status(403).json({ message: "Forbidden: customers only" });
  }
  next();
};

module.exports = customer;