/**
 * Seed quality-approved catalog into MongoDB.
 * Run: node scripts/auditAndBuildCatalog.js && node scripts/seedProducts.js
 */
require('dotenv').config()
const fs = require('fs')
const path = require('path')
const mongoose = require('mongoose')
const Product = require('../models/product')
const Category = require('../models/Category')
const User = require('../models/User')
const { CATALOG, counts } = require('./productCatalog')

const CATEGORY_SELLER_EMAIL = {
  Electronics: 'tech@smartcart.com',
  Fashion: 'fashion@smartcart.com',
  'Home & Kitchen': 'home@smartcart.com',
  'Sports & Fitness': 'sports@smartcart.com',
  'Books & Stationery': 'books@smartcart.com'
}

const photosDir = path.join(__dirname, '../frontend/public/products/photos')
const missing = CATALOG.filter(p => {
  const jpg = path.join(photosDir, `${p.imgKey}.jpg`)
  const svg = path.join(photosDir, `${p.imgKey}.svg`)
  return !fs.existsSync(jpg) && !fs.existsSync(svg)
})
if (missing.length > 0) {
  console.warn(`Note: ${missing.length} products use placeholder/fallback images`)
}

const MONGO = process.env.MONGO_URI
if (!MONGO) { console.error('MONGO_URI required'); process.exit(1) }

async function run() {
  console.log('Product counts per category:', counts)

  await mongoose.connect(MONGO)
  console.log('Connected to MongoDB')

  await Product.deleteMany({})
  const categories = [...new Set(CATALOG.map(p => p.category))]
  await Category.deleteMany({ name: { $nin: categories } })

  const categoryMap = {}
  for (const name of categories) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    const cat = await Category.findOneAndUpdate(
      { name },
      { name, slug },
      { upsert: true, new: true }
    )
    categoryMap[name] = cat._id
  }

  const sellerMap = {}
  for (const [cat, email] of Object.entries(CATEGORY_SELLER_EMAIL)) {
    const u = await User.findOne({ email })
    if (u) sellerMap[cat] = u._id
  }

  const docs = CATALOG.map(p => ({
    name: p.name,
    brand: p.brand,
    slug: `${p.brand}-${p.name}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 80),
    price: p.price,
    mrp: p.mrp,
    discount: p.discount,
    stock: p.stock,
    description: p.description,
    longDescription: p.longDescription,
    highlights: p.highlights,
    specifications: p.specifications,
    ratingsAverage: p.ratingsAverage,
    ratingsCount: p.ratingsCount,
    images: p.images,
    imgKey: p.imgKey,
    category: categoryMap[p.category],
    seller: sellerMap[p.category] || null,
    sellerId: sellerMap[p.category] || null,
    status: "Approved",
    approvedAt: new Date()
  }))

  const inserted = await Product.insertMany(docs)
  console.log(`Seeded ${inserted.length} marketplace products (assigned to sellers)`)
  console.log('Run node scripts/seedSellers.js first if sellers are missing')
  categories.forEach(c => console.log(`  ${c}: ${counts[c]} products`))
  mongoose.disconnect()
}

run().catch(err => {
  console.error('Seed failed:', err.message)
  process.exit(1)
})
