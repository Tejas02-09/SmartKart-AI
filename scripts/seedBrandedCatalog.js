/**

 * Seed premium branded catalog — metadata-complete products (images optional).

 * Run: node scripts/seedSellers.js && node scripts/seedBrandedCatalog.js

 */

require("dotenv").config();

const mongoose = require("mongoose");

const Product = require("../models/product");

const Category = require("../models/Category");

const User = require("../models/User");

const { CATALOG } = require("./productCatalog");

const { buildComparePrices } = require("../utils/comparePriceHelper");

const { removeProductFromAllCarts, removeProductFromAllWishlists } = require("../utils/cartHelpers");

const { validateCatalog } = require("../utils/productValidator");



const CATEGORY_SELLER_EMAIL = {
  Electronics: "electronics1@smartcart.com",
  Fashion: "fashion1@smartcart.com",
  "Home & Kitchen": "homekitchen1@smartcart.com",
  "Beauty & Personal Care": "beautypersonalcare1@smartcart.com",
  "Sports & Fitness": "sportsfitness1@smartcart.com",
  Grocery: "grocery1@smartcart.com"
};



const MONGO = process.env.MONGO_URI;

if (!MONGO) {

  console.error("MONGO_URI required");

  process.exit(1);

}



function catalogSlug(p) {

  return `${p.brand}-${p.name}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 80);

}



async function run() {

  const validation = validateCatalog(CATALOG, { strictImages: false });

  const approved = CATALOG.filter((p) => {

    const r = validation.results.find((x) => x.imgKey === p.imgKey);

    return r?.valid;

  });



  const withImages = approved.filter((p) => p.imageVerified).length;

  console.log(`Validation: ${validation.passed}/${validation.total} pass (${validation.passRate}%)`);

  console.log(`Images: ${withImages} with verified image, ${approved.length - withImages} metadata-only`);

  console.log(`Seeding ${approved.length} products (skipped ${CATALOG.length - approved.length} invalid)`);



  if (approved.length < 750) {

    console.warn(`WARNING: fewer than 750 catalog products (${approved.length}). Check catalogData.js.`);

  }



  await mongoose.connect(MONGO);

  console.log("Connected — seeding validated catalog");



  const categoryMap = {};

  for (const name of [...new Set(approved.map((p) => p.category))]) {

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

    const cat = await Category.findOneAndUpdate({ name }, { name, slug }, { upsert: true, new: true });

    categoryMap[name] = cat._id;

  }



  const sellerMap = {};

  for (const [cat, email] of Object.entries(CATEGORY_SELLER_EMAIL)) {

    const u = await User.findOne({ email });

    if (u) sellerMap[cat] = u._id;

  }



  const catalogSlugs = approved.map(catalogSlug);



  const removed = await Product.find({ slug: { $nin: catalogSlugs }, isCatalog: true }).select("_id");

  for (const p of removed) {

    await removeProductFromAllCarts(p._id);

    await removeProductFromAllWishlists(p._id);

  }

  const deleteResult = await Product.deleteMany({ slug: { $nin: catalogSlugs }, isCatalog: true });

  console.log(`Removed ${deleteResult.deletedCount} stale catalog products`);



  let upserted = 0;

  let updated = 0;



  for (const p of approved) {

    const slug = catalogSlug(p);

    const comparePrices = p.comparePrices || buildComparePrices(p.price, `${p.brand} ${p.name}`);

    const doc = {

      name: p.name,

      brand: p.brand,

      model: p.model,

      slug: p.slug || slug,

      price: p.price,

      mrp: p.mrp,

      discount: p.discount,

      stock: p.stock,

      description: p.description,

      shortDescription: p.shortDescription || p.description,

      longDescription: p.longDescription,

      highlights: p.highlights,

      features: p.features,

      specifications: p.specifications,

      seoMetadata: p.seoMetadata,

      keywords: p.keywords || [],

      searchAliases: p.searchAliases || [],

      synonyms: p.synonyms || [],

      useCases: p.useCases || [],

      purpose: p.purpose || [],

      ratingsAverage: p.ratingsAverage,

      rating: p.rating || p.ratingsAverage,

      ratingsCount: p.ratingsCount,

      reviewsCount: p.reviewsCount || p.ratingsCount,

      images: [],

      productImages: [],

      imageVerified: false,

      imgKey: p.imgKey,

      subcategory: p.subcategory,

      tags: p.tags,

      sku: p.sku,

      warranty: p.warranty,

      deliveryTime: p.deliveryTime,

      category: categoryMap[p.category],

      seller: sellerMap[p.category] || null,

      sellerId: sellerMap[p.category] || null,

      status: "Approved",

      isCatalog: true,

      approvedAt: new Date(),

      comparePrices

    };



    const existing = await Product.findOne({ slug });

    if (existing) {

      await Product.updateOne({ _id: existing._id }, { $set: doc });

      updated++;

    } else {

      await Product.create(doc);

      upserted++;

    }

  }



  const total = await Product.countDocuments({ isCatalog: true, status: "Approved" });

  const withImg = await Product.countDocuments({ isCatalog: true, status: "Approved", imageVerified: true });

  const byCat = await Product.aggregate([

    { $match: { isCatalog: true, status: "Approved" } },

    { $lookup: { from: "categories", localField: "category", foreignField: "_id", as: "cat" } },

    { $unwind: "$cat" },

    { $group: { _id: "$cat.name", count: { $sum: 1 } } },

    { $sort: { _id: 1 } }

  ]);

  console.log(`Catalog sync: ${upserted} new, ${updated} updated`);

  console.log(`Approved catalog products in store: ${total} (${withImg} with verified image)`);

  console.log("By category:", Object.fromEntries(byCat.map((c) => [c._id, c.count])));

  console.log("Next: node scripts/buildProductIndex.js && node scripts/validateCatalog.js");

  await mongoose.disconnect();

}



run().catch((err) => {

  console.error("seedBrandedCatalog failed:", err.message);

  process.exit(1);

});


