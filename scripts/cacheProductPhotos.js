/**
 * Download product photos locally + update productImages.js (100% reliable).
 * Run: node scripts/cacheProductPhotos.js
 */
const fs = require('fs')
const path = require('path')
const http = require('http')
const httpsMod = require('https')
const { PRODUCT_PHOTO_URLS, OPENVERSE_QUERY } = require('./productPhotoUrls')
const { CATALOG } = require('./productCatalog')

const OUT = path.join(__dirname, '../frontend/public/products/photos')
const UA = 'SmartCart/1.0 (ecommerce demo; contact@example.com)'

const CATEGORY_UI = {
  Electronics: { from: '#eff6ff', to: '#dbeafe', darkFrom: '#0f172a', darkTo: '#1e3a8a', accent: '#2563eb' },
  Fashion: { from: '#fff1f2', to: '#ffe4e6', darkFrom: '#1c1917', darkTo: '#881337', accent: '#e11d48' },
  'Home & Kitchen': { from: '#ecfdf5', to: '#d1fae5', darkFrom: '#0f172a', darkTo: '#064e3b', accent: '#059669' },
  'Sports & Fitness': { from: '#fff7ed', to: '#ffedd5', darkFrom: '#1c1917', darkTo: '#7c2d12', accent: '#ea580c' },
  'Books & Stationery': { from: '#f5f3ff', to: '#ede9fe', darkFrom: '#0f172a', darkTo: '#4c1d95', accent: '#7c3aed' }
}

function download(url, dest) {
  return new Promise(resolve => {
    const mod = url.startsWith('https') ? httpsMod : http
    const req = mod.get(url, { timeout: 30000, headers: { 'User-Agent': UA } }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        download(res.headers.location, dest).then(resolve)
        return
      }
      if (res.statusCode !== 200) {
        res.resume()
        resolve(false)
        return
      }
      const chunks = []
      res.on('data', c => chunks.push(c))
      res.on('end', () => {
        const buf = Buffer.concat(chunks)
        if (buf.length < 800) { resolve(false); return }
        fs.writeFileSync(dest, buf)
        resolve(true)
      })
    })
    req.on('error', () => resolve(false))
    req.on('timeout', () => { req.destroy(); resolve(false) })
  })
}

function fetchJson(url) {
  return new Promise(resolve => {
    httpsMod.get(url, { headers: { 'User-Agent': UA } }, res => {
      let data = ''
      res.on('data', c => { data += c })
      res.on('end', () => {
        try { resolve(JSON.parse(data)) } catch { resolve(null) }
      })
    }).on('error', () => resolve(null))
  })
}

async function openverseUrl(query) {
  const api = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&page_size=1&license=cc0,by,by-sa`
  const json = await fetchJson(api)
  return json?.results?.[0]?.url || null
}

async function fetchOne(key, url) {
  const dest = path.join(OUT, `${key}.jpg`)
  if (await download(url, dest)) return true
  const q = OPENVERSE_QUERY[key] || key.replace(/([a-z])([A-Z])/g, '$1 $2')
  const ov = await openverseUrl(q)
  if (ov && await download(ov, dest)) return true
  if (fs.existsSync(dest) && fs.statSync(dest).size > 800) return true
  return false
}

function writeProductImagesJs(keys) {
  const lines = keys.map(k => `  ${k}: '/products/photos/${k}.jpg'`)
  const content = `/**
 * Local product photos — always served from /products/photos/
 * Regenerate: node scripts/cacheProductPhotos.js
 */
const fs = require('fs')
const path = require('path')

const PRODUCT_IMAGES = {
${lines.join(',\n')}
}

const CATEGORY_UI = ${JSON.stringify(CATEGORY_UI, null, 2)}

function syncFrontend() {
  const out = path.join(__dirname, '../frontend/src/data/productTypeImages.js')
  fs.writeFileSync(out, \`/** Auto-synced local photos */\\nexport const PRODUCT_TYPE_IMAGES = \${JSON.stringify(PRODUCT_IMAGES, null, 2)}\\n\\nexport const CATEGORY_UI = \${JSON.stringify(CATEGORY_UI, null, 2)}\\n\`)
  console.log('Synced frontend product image map')
}

if (require.main === module) syncFrontend()

module.exports = { PRODUCT_IMAGES, CATEGORY_UI, syncFrontend }
`
  fs.writeFileSync(path.join(__dirname, 'productImages.js'), content)
}

async function run() {
  fs.mkdirSync(OUT, { recursive: true })
  const keys = Object.keys(PRODUCT_PHOTO_URLS)
  let ok = 0
  const failed = []
  for (const key of keys) {
    if (await fetchOne(key, PRODUCT_PHOTO_URLS[key])) { ok++; process.stdout.write('.') }
    else { failed.push(key); console.log('\nFAILED', key) }
  }
  console.log(`\nCached ${ok}/${keys.length} photos`)
  if (failed.length) console.warn('Still missing:', failed.join(', '))

  const usedKeys = [...new Set(CATALOG.map(p => p.imgKey))]
  const missing = usedKeys.filter(k => !fs.existsSync(path.join(OUT, `${k}.jpg`)))
  if (missing.length) {
    console.error('Catalog imgKeys without photo files:', missing.join(', '))
    process.exitCode = 1
  }

  writeProductImagesJs(keys)
  require('./productImages').syncFrontend()
}

run().catch(e => { console.error(e); process.exit(1) })
