/**
 * Audit all product images — find missing/broken URLs
 * Run: node scripts/auditProductImages.js
 */
require('dotenv').config()
const mongoose = require('mongoose')
const Product = require('../models/product')
require('../models/Category')
const { PRODUCT_IMAGES } = require('./productImages')
const https = require('https')

function head(url) {
  return new Promise(resolve => {
    const req = https.request(url, { method: 'HEAD', timeout: 10000 }, res => {
      resolve({ ok: res.statusCode >= 200 && res.statusCode < 400, status: res.statusCode })
    })
    req.on('error', () => resolve({ ok: false, status: 0 }))
    req.on('timeout', () => { req.destroy(); resolve({ ok: false, status: 'timeout' }) })
    req.end()
  })
}

async function run() {
  await mongoose.connect(process.env.MONGO_URI)
  const products = await Product.find().populate('category').lean()
  console.log(`Auditing ${products.length} products...\n`)

  const issues = []
  const imgKeyCounts = {}

  for (const p of products) {
    const img = Array.isArray(p.images) ? p.images[0] : null
    const hasSvg = img && img.endsWith('.svg')
    const hasLocal = img && img.startsWith('/products/')
    const hasHttp = img && img.startsWith('http')
    const hasImgKey = p.imgKey && PRODUCT_IMAGES[p.imgKey]
    const fallback = hasImgKey ? PRODUCT_IMAGES[p.imgKey] : null

    if (!img || hasSvg || hasLocal) {
      issues.push({ id: p._id, name: p.name, imgKey: p.imgKey, problem: 'missing_or_local', img, fallback })
    } else if (!hasHttp) {
      issues.push({ id: p._id, name: p.name, imgKey: p.imgKey, problem: 'invalid_url', img })
    }

    if (p.imgKey) imgKeyCounts[p.imgKey] = (imgKeyCounts[p.imgKey] || 0) + 1
    if (p.imgKey && !PRODUCT_IMAGES[p.imgKey]) {
      issues.push({ id: p._id, name: p.name, imgKey: p.imgKey, problem: 'unknown_imgKey' })
    }
  }

  // Test unique URLs
  const urls = [...new Set(products.map(p => p.images?.[0]).filter(u => u && u.startsWith('http')))]
  const broken = []
  for (const url of urls) {
    const r = await head(url)
    if (!r.ok) broken.push({ url, status: r.status })
  }

  console.log('Issues (missing/local/invalid):', issues.length)
  issues.slice(0, 15).forEach(i => console.log(' -', i.problem, i.name, i.imgKey, i.img?.slice?.(0, 50)))
  console.log('\nBroken HTTP URLs:', broken.length)
  broken.forEach(b => console.log(' -', b.status, b.url.slice(0, 80)))

  const noImgKey = products.filter(p => !p.imgKey)
  console.log('\nProducts without imgKey:', noImgKey.length)

  mongoose.disconnect()
}

run().catch(e => { console.error(e); process.exit(1) })
