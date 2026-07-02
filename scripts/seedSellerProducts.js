/**
 * Distribute catalog products across 30 sellers and add seller-upload listings.
 * Run after: node scripts/seedSellers.js && node scripts/seedBrandedCatalog.js
 * Then: node scripts/seedSellerProducts.js
 */
require("dotenv").config();
const mongoose = require("mongoose");
const Product = require("../models/product");
const Category = require("../models/Category");
const User = require("../models/User");
const { CATEGORIES, SELLERS } = require("./seedSellers");

const MONGO = process.env.MONGO_URI;
if (!MONGO) {
  console.error("MONGO_URI required");
  process.exit(1);
}

const SELLER_UPLOADS = [
  { suffix: "Exclusive Deal", subcategory: "Accessories", price: 1499 },
  { suffix: "Store Special", subcategory: "Accessories", price: 2499, pending: true }
];

async function run() {
  await mongoose.connect(MONGO);
  console.log("Connected — assigning products to sellers");

  const allowedEmails = new Set(SELLERS.map((s) => s.email));
  const sellers = await User.find({ role: "seller", email: { $in: [...allowedEmails] } }).sort({ email: 1 }).lean();
  const categories = await Category.find().lean();
  const catByName = Object.fromEntries(categories.map((c) => [c.name, c._id]));
  const catById = Object.fromEntries(categories.map((c) => [String(c._id), c.name]));

  const sellersByCategory = {};
  for (const cat of CATEGORIES) {
    sellersByCategory[cat] = sellers.filter((s) =>
      String(s.shopDescription || "").includes(cat) ||
      String(s.email || "").startsWith(cat.toLowerCase().replace(/[^a-z0-9]+/g, ""))
    );
  }

  const catalogProducts = await Product.find({ isCatalog: true }).select("_id category seller").lean();
  const byCategory = {};
  for (const p of catalogProducts) {
    const catName = catById[String(p.category)] || "Electronics";
    if (!byCategory[catName]) byCategory[catName] = [];
    byCategory[catName].push(p);
  }

  let reassigned = 0;
  for (const [catName, products] of Object.entries(byCategory)) {
    const pool = sellersByCategory[catName]?.length
      ? sellersByCategory[catName]
      : sellers.slice(0, 5);
    for (let i = 0; i < products.length; i++) {
      const seller = pool[i % pool.length];
      await Product.updateOne(
        { _id: products[i]._id },
        { $set: { seller: seller._id, sellerId: seller._id } }
      );
      reassigned++;
    }
    console.log(`  ${catName}: ${products.length} catalog products -> ${pool.length} sellers`);
  }

  let uploadsCreated = 0;
  for (const seller of sellers) {
    const catName = CATEGORIES.find((c) =>
      String(seller.shopDescription || "").includes(c) ||
      String(seller.email || "").startsWith(c.toLowerCase().replace(/[^a-z0-9]+/g, ""))
    ) || "Electronics";
    const categoryId = catByName[catName];
    if (!categoryId) continue;

    for (const tpl of SELLER_UPLOADS) {
      const slug = `${seller.shopName}-${tpl.suffix}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 80);
      const exists = await Product.findOne({ slug });
      if (exists) continue;

      await Product.create({
        name: `${seller.shopName} ${tpl.suffix}`,
        brand: seller.shopName.split(" ")[0],
        slug,
        price: tpl.price,
        mrp: Math.round(tpl.price * 1.2),
        stock: 25,
        description: `Exclusive listing from ${seller.shopName}.`,
        highlights: ["Seller direct listing", "Fast dispatch"],
        category: categoryId,
        subcategory: tpl.subcategory,
        seller: seller._id,
        sellerId: seller._id,
        status: tpl.pending ? "Pending" : "Approved",
        isCatalog: false,
        approvedAt: tpl.pending ? undefined : new Date(),
        imgKey: `seller-${slug.slice(0, 40)}`,
        imageVerified: false
      });
      uploadsCreated++;
    }
  }

  const sellerCount = await User.countDocuments({ role: "seller" });
  const productTotal = await Product.countDocuments();
  const catalogTotal = await Product.countDocuments({ isCatalog: true });
  console.log(`\nReassigned ${reassigned} catalog products`);
  console.log(`Created ${uploadsCreated} seller-upload listings`);
  console.log(`Sellers: ${sellerCount} | Products: ${productTotal} (${catalogTotal} catalog)`);
  await mongoose.disconnect();
}

if (require.main === module) {
  run().catch((err) => {
    console.error("seedSellerProducts failed:", err.message);
    process.exit(1);
  });
}
