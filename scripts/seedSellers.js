/**
 * Seed 30 demo seller accounts for marketplace.
 * Run: node scripts/seedSellers.js
 */
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const User = require("../models/User");

const CATEGORIES = [
  "Electronics",
  "Fashion",
  "Home & Kitchen",
  "Beauty & Personal Care",
  "Sports & Fitness",
  "Grocery"
];

const SHOP_NAMES = {
  Electronics: ["TechZone Store", "GadgetHub India", "ElectroMart Pro", "ByteStore Online", "SmartGear Hub"],
  Fashion: ["StyleHub Fashion", "TrendWear Co", "UrbanFit Store", "FashionFlair", "ChicCorner"],
  "Home & Kitchen": ["HomeMart India", "KitchenCraft", "LivingSpace Store", "HomeEssentials", "Cookware Central"],
  "Beauty & Personal Care": ["GlowBeauty Shop", "CarePlus Store", "PureSkin Mart", "BeautyBay India", "Wellness Corner"],
  "Sports & Fitness": ["FitPro Sports", "ActiveLife Gear", "SportZone India", "GymFit Store", "OutdoorAthletics"],
  Grocery: ["FreshBasket", "DailyStaples", "GreenGrocer", "PantryPlus", "FarmFresh Mart"]
};

const SELLERS = CATEGORIES.flatMap((category) =>
  SHOP_NAMES[category].map((shopName, i) => {
    const slug = category.toLowerCase().replace(/[^a-z0-9]+/g, "");
    const num = i + 1;
    return {
      name: `${shopName.split(" ")[0]} Owner ${num}`,
      email: `${slug}${num}@smartcart.com`,
      password: "seller123",
      shopName,
      shopDescription: `${category} marketplace seller`,
      category
    };
  })
);

const CATEGORY_SELLER = Object.fromEntries(
  CATEGORIES.map((cat) => [cat, `${cat.toLowerCase().replace(/[^a-z0-9]+/g, "")}1@smartcart.com`])
);

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB");

  const allowedEmails = new Set(SELLERS.map((s) => s.email));
  const legacy = await User.find({ role: "seller", email: { $nin: [...allowedEmails] } }).select("_id email");
  if (legacy.length) {
    await User.deleteMany({ _id: { $in: legacy.map((u) => u._id) } });
    console.log(`Removed ${legacy.length} legacy seller account(s)`);
  }

  for (const s of SELLERS) {
    let user = await User.findOne({ email: s.email });
    const hashed = await bcrypt.hash(s.password, 10);
    if (user) {
      user.role = "seller";
      user.name = s.name;
      user.shopName = s.shopName;
      user.shopDescription = s.shopDescription;
      user.password = hashed;
      await user.save();
      console.log("Updated seller:", s.shopName);
    } else {
      await User.create({
        name: s.name,
        email: s.email,
        password: hashed,
        role: "seller",
        shopName: s.shopName,
        shopDescription: s.shopDescription
      });
      console.log("Created seller:", s.shopName, s.email, "/ seller123");
    }
  }

  const total = await User.countDocuments({ role: "seller" });
  console.log(`\nTotal sellers in database: ${total}`);
  console.log("\nCategory -> primary seller email for seedBrandedCatalog:");
  console.log(JSON.stringify(CATEGORY_SELLER, null, 2));
  await mongoose.disconnect();
}

if (require.main === module) {
  run().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}

module.exports = { SELLERS, CATEGORY_SELLER, CATEGORIES, SHOP_NAMES, run };
