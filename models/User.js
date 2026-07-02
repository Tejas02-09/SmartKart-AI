const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },

  email: {
    type: String,
    required: true,
    unique: true
  },

  password: {
    type: String,
    required: true
  },

  phoneNumber: {
    type: String
  },

  age: {
    type: Number
  }
  ,
  role: {
    type: String,
    enum: ["customer", "seller", "admin", "buyer", "user"],
    default: "customer"
  },
  shopName: { type: String, trim: true },
  shopDescription: { type: String, default: "" },
  shopLogo: { type: String, default: "" },
  shopBanner: { type: String, default: "" },
  gstNumber: { type: String, default: "" },
  businessAddress: {
    line1: { type: String, default: "" },
    city: { type: String, default: "" },
    state: { type: String, default: "" },
    postalCode: { type: String, default: "" },
    country: { type: String, default: "India" }
  },
  isVerified: { type: Boolean, default: false },
  isBlocked: { type: Boolean, default: false },
  addresses: [
    {
      label: String,
      line1: String,
      city: String,
      state: String,
      postalCode: String,
      country: String
    }
  ]
});

userSchema.index({ role: 1 });
userSchema.index({ email: 1 });

module.exports = mongoose.model("User", userSchema);