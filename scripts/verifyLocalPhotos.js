/**
 * Verify every product imgKey has a local photo file on disk.
 * Run: node scripts/verifyLocalPhotos.js
 */
require('dotenv').config()
const fs = require('fs')
const path = require('path')
const mongoose = require('mongoose')
const Product = require('../models/product')

const PHOTOS = path.join(__dirname, '../frontend/public/products/photos')

async function run() {
  const files = new Set(
    fs.readdirSync(PHOTOS).filter(f => f.endsWith('.jpg')).map(f => f.replace('.jpg', ''))
  )
  await mongoose.connect(process.env.MONGO_URI)
  const products = await Product.find().lean()
  const missing = []
  for (const p of products) {
    if (!p.imgKey || !files.has(p.imgKey)) {
      missing.push({ name: p.name, imgKey: p.imgKey })
    }
  }
  console.log(`Products: ${products.length}`)
  console.log(`Photo files: ${files.size}`)
  console.log(`Missing local photo: ${missing.length}`)
  missing.slice(0, 20).forEach(m => console.log(' -', m.name, m.imgKey))
  mongoose.disconnect()
  process.exit(missing.length ? 1 : 0)
}

run().catch(e => { console.error(e); process.exit(1) })
