const jwt = require("jsonwebtoken");
const User = require("../models/User");
const TokenBlacklist = require("../models/TokenBlacklist");
const { normalizeRole } = require("../utils/roleHelpers");

const auth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "No token provided" });
    }

    const token = authHeader.split(" ")[1];

    // check blacklist
    const black = await TokenBlacklist.findOne({ token });
    if (black) return res.status(401).json({ message: "Token invalidated" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // attach user id to request
    req.user = { id: decoded.id };

    // attach user object for convenience
    const user = await User.findById(decoded.id).select("-password");
    if (!user) return res.status(401).json({ message: "User not found" });
    if (user.isBlocked) return res.status(403).json({ message: "Account is blocked. Contact platform admin." });
    req.user = { id: user._id, role: normalizeRole(user.role) };

    next();
  } catch (error) {
    const isProd = process.env.NODE_ENV === "production";
    return res.status(401).json({
      message: "Unauthorized",
      ...(isProd ? {} : { error: error.message })
    });
  }
};

module.exports = auth;
