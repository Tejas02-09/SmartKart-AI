const { isSeller } = require("../utils/roleHelpers");

const seller = (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: "Unauthorized" });
  if (!isSeller(req.user.role)) {
    return res.status(403).json({ message: "Forbidden: sellers only" });
  }
  next();
};

module.exports = seller;