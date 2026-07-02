const mongoose = require("mongoose");

const tokenSchema = new mongoose.Schema({
  token: { type: String, required: true, unique: true },
  expiresAt: { type: Date }
});

module.exports = mongoose.model("TokenBlacklist", tokenSchema);
