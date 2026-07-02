/**
 * One-time migration: approve existing catalog, normalize roles, sync sellerId.
 * Run: node scripts/migrateMarketplace.js
 */
require("dotenv").config();
const mongoose = require("mongoose");
const Product = require("../models/product");
const User = require("../models/User");

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB");

  const prod = await Product.updateMany(
    { status: { $exists: false } },
    { $set: { status: "Approved", approvedAt: new Date(), rejectionReason: "" } }
  );
  console.log("Products without status marked Approved:", prod.modifiedCount);

  await Product.updateMany(
    { seller: { $exists: true, $ne: null }, sellerId: { $exists: false } },
    [{ $set: { sellerId: "$seller" } }]
  );

  const buyers = await User.updateMany(
    { role: { $in: ["buyer", "user"] } },
    { $set: { role: "customer" } }
  );
  console.log("Users migrated to customer:", buyers.modifiedCount);

  console.log("Migration complete.");
  await mongoose.disconnect();
}

run().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
