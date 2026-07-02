/**
 * Validate the live approved catalog (read-only check).
 * Rebuild catalog: node scripts/auditAndBuildCatalog.js
 */
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const { CATALOG, counts } = require('./productCatalog')
const { validateProductData } = require('./imageValidation')

const PHOTOS = path.join(__dirname, '../frontend/public/products/photos')
const issues = []

for (const p of CATALOG) {
  issues.push(...validateProductData(p).map(e => `${p.imgKey}: ${e}`))
  const photo = path.join(PHOTOS, `${p.imgKey}.jpg`)
  if (!fs.existsSync(photo)) issues.push(`${p.imgKey}: missing image`)
  else if (fs.statSync(photo).size < 900) issues.push(`${p.imgKey}: broken image`)
}

const hashMap = {}
for (const p of CATALOG) {
  const photo = path.join(PHOTOS, `${p.imgKey}.jpg`)
  if (!fs.existsSync(photo)) continue
  const h = crypto.createHash('md5').update(fs.readFileSync(photo)).digest('hex')
  if (!hashMap[h]) hashMap[h] = []
  hashMap[h].push(p.imgKey)
}
for (const slugs of Object.values(hashMap)) {
  if (slugs.length > 1) issues.push(`duplicate image: ${slugs.join(', ')}`)
}

console.log('Approved catalog:', CATALOG.length, 'products')
console.log('Per category:', counts)
console.log('Issues:', issues.length)
issues.forEach(i => console.log(' -', i))
if (issues.length) process.exit(1)
console.log('Catalog audit passed.')
