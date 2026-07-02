require('dotenv').config()
const fs = require('fs')
const path = require('path')
const mongoose = require('mongoose')
const Product = require('../models/product')
const { resolveVerifiedImages } = require('../utils/verifiedImagePolicy')
const { normalizeProductImages } = require('../utils/normalizeProduct')

const PHOTOS_DIR = path.join(__dirname, '../frontend/public/products/photos')

function localFileFor(imgKey) {
  const names = [`${imgKey}-1.jpg`, `${imgKey}.jpg`, `${imgKey}-1.jpeg`, `${imgKey}.jpeg`]
  for (const n of names) {
    const abs = path.join(PHOTOS_DIR, n)
    if (fs.existsSync(abs) && fs.statSync(abs).size >= 8000) return n
  }
  return null
}

async function run() {
  const jpgs = fs.readdirSync(PHOTOS_DIR).filter(f => /\.jpe?g$/i.test(f))
  console.log('DISK: total files', fs.readdirSync(PHOTOS_DIR).length, 'jpgs', jpgs.length)

  await mongoose.connect(process.env.MONGO_URI)
  const filter = { isCatalog: true, status: 'Approved' }
  const total = await Product.countDocuments(filter)
  const verified = await Product.countDocuments({ ...filter, imageVerified: true })
  const withImages = await Product.countDocuments({ ...filter, 'images.0': { $exists: true, $ne: '' } })
  const withProductImages = await Product.countDocuments({ ...filter, 'productImages.0': { $exists: true } })
  console.log('MONGODB catalog:', { total, imageVerified: verified, imagesArray: withImages, productImagesArray: withProductImages })

  const products = await Product.find(filter).select('name imgKey imageVerified images').lean()
  let diskMatch = 0, policyOk = 0, apiOk = 0
  for (const p of products) {
    if (localFileFor(p.imgKey)) diskMatch++
    if (resolveVerifiedImages(p).imageVerified) policyOk++
    if (normalizeProductImages(p).imageVerified) apiOk++
  }
  console.log('RESOLVE: disk file match', diskMatch, 'policy verified', policyOk, 'normalize would verify', apiOk)

  console.log('\nSAMPLE (first 10 with disk file):')
  let shown = 0
  for (const p of products) {
    const f = localFileFor(p.imgKey)
    if (!f) continue
    const norm = normalizeProductImages(p)
    console.log(JSON.stringify({
      name: p.name.slice(0, 40),
      imgKey: p.imgKey,
      dbVerified: p.imageVerified,
      dbUrl: p.images?.[0] || null,
      diskFile: f,
      apiVerified: norm.imageVerified,
      apiUrl: norm.images?.[0] || null
    }))
    if (++shown >= 10) break
  }
  await mongoose.disconnect()
}

run().catch(e => { console.error(e); process.exit(1) })
