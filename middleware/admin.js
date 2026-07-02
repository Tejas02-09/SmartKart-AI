const { isAdmin } = require("../utils/roleHelpers");

const admin = (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: "Unauthorized" });
  if (!isAdmin(req.user.role)) return res.status(403).json({ message: "Forbidden: admin only" });
  next();
};

module.exports = admin;
