/**
 * Audit master catalog → download images → keep only quality-approved products.
 * Run: node scripts/auditAndBuildCatalog.js
 */
const fs = require('fs')
const path = require('path')
const https = require('https')
const crypto = require('crypto')
const { MASTER_CATALOG } = require('./masterCatalog')
const WIKI = require('./premiumImageUrls')
const DIRECT = require('./directImageUrls')
const { validateProductData, imageTitleMatchesProduct } = require('./imageValidation')

const OUT = path.join(__dirname, '../frontend/public/products/photos')
const REPORT = path.join(__dirname, 'catalog-audit-report.json')
const APPROVED = path.join(__dirname, 'approvedCatalog.js')
const UA = 'SmartCart/1.0 (demo catalog audit)'
const DELAY = 2000

const sleep = ms => new Promise(r => setTimeout(r, ms))

function fetchJson(url) {
  return new Promise(resolve => {
    https.get(url, { headers: { 'User-Agent': UA } }, res => {
      let d = ''
      res.on('data', c => { d += c })
      res.on('end', () => { try { resolve(JSON.parse(d)) } catch { resolve(null) } })
    }).on('error', () => resolve(null))
  })
}

function download(url, dest) {
  return new Promise(resolve => {
    https.get(url, { headers: { 'User-Agent': UA, Accept: 'image/*' } }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        download(res.headers.location, dest).then(resolve)
        return
      }
      if (res.statusCode !== 200) { res.resume(); resolve(false); return }
      const chunks = []
      res.on('data', c => chunks.push(c))
      res.on('end', () => {
        const buf = Buffer.concat(chunks)
        if (buf.length < 900) { resolve(false); return }
        fs.writeFileSync(dest, buf)
        resolve(true)
      })
    }).on('error', () => resolve(false))
  })
}

async function wikiMeta(title) {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`
  const json = await fetchJson(url)
  if (!json?.thumbnail?.source) return null
  return { thumb: json.thumbnail.source, pageTitle: json.title || title, wikiTitle: title }
}

function writeApprovedCatalog(products) {
  const counts = {}
  products.forEach(p => { counts[p.category] = (counts[p.category] || 0) + 1 })

  const lines = products.map(p => {
    const tag = (p.tagline || '').replace(/'/g, "\\'")
    const brand = p.brand.includes("'") ? `"${p.brand}"` : `'${p.brand}'`
    return `  item(${brand}, '${p.name.replace(/'/g, "\\'")}', '${p.category}', ${p.price}, ${p.stock}, '${tag}')`
  })

  const content = `/** Auto-generated approved catalog — ${products.length} quality-verified products */
const { enrichProduct } = require('./enrichProduct')
const { slugify } = require('./slugify')

function item(brand, name, category, price, stock, tagline) {
  const imgKey = slugify(\`\${brand} \${name}\`)
  return enrichProduct({ brand, name, category, price, stock, imgKey, tagline })
}

const CATALOG = [
${lines.join(',\n')}
]

const counts = ${JSON.stringify(counts, null, 2)}
const CATEGORIES = ${JSON.stringify(Object.keys(counts))}

module.exports = { CATALOG, counts, CATEGORIES }
`
  fs.writeFileSync(APPROVED, content)

  const imageMap = Object.fromEntries(products.map(p => [p.imgKey, `/products/photos/${p.imgKey}.jpg`]))
  const imgLines = Object.keys(imageMap).sort().map(k => `  ${JSON.stringify(k)}: ${JSON.stringify(imageMap[k])}`)
  fs.writeFileSync(path.join(__dirname, 'productImages.js'), `const PRODUCT_IMAGES = {
${imgLines.join(',\n')}
}
function syncFrontend() {
  const fs = require('fs')
  const path = require('path')
  fs.writeFileSync(path.join(__dirname, '../frontend/src/data/productTypeImages.js'),
    'export const PRODUCT_TYPE_IMAGES = ' + JSON.stringify(PRODUCT_IMAGES, null, 2) + '\\n')
}
module.exports = { PRODUCT_IMAGES, syncFrontend }
`)
  require('./productImages').syncFrontend()
}

async function run() {
  fs.mkdirSync(OUT, { recursive: true })
  const report = { passed: [], failed: [], excluded: [], startedAt: new Date().toISOString() }
  const approved = []
  const usedHashes = new Set()
  const usedUrls = new Set()
  const seenProducts = new Set()

  console.log(`Auditing ${MASTER_CATALOG.length} candidate products...\n`)

  for (let i = 0; i < MASTER_CATALOG.length; i++) {
    const p = MASTER_CATALOG[i]
    const slug = p.imgKey
    const productKey = `${p.brand}|${p.name}`.toLowerCase()
    const fail = (reason) => {
      report.failed.push({ slug, brand: p.brand, name: p.name, reason })
      console.log(`✗ ${slug} — ${reason}`)
    }

    process.stdout.write(`[${i + 1}/${MASTER_CATALOG.length}] ${p.brand} ${p.name}… `)

    if (seenProducts.has(productKey)) {
      fail('duplicate product')
      continue
    }
    seenProducts.add(productKey)

    const dataErrors = validateProductData(p)
    if (dataErrors.length) {
      fail(dataErrors.join('; '))
      continue
    }

    const wikiTitle = WIKI[slug]
    const directUrl = DIRECT[slug]
    if (!wikiTitle && !directUrl) {
      fail('no verified image mapping')
      continue
    }

    let thumb = directUrl
    let sourceTitle = wikiTitle || slug
    if (!thumb && wikiTitle) {
      const meta = await wikiMeta(wikiTitle)
      if (!meta?.thumb) {
        fail('image not found on Wikipedia')
        await sleep(DELAY)
        continue
      }
      if (!imageTitleMatchesProduct(p, wikiTitle)) {
        fail(`image page "${wikiTitle}" does not match product/category`)
        await sleep(DELAY)
        continue
      }
      thumb = meta.thumb
      sourceTitle = wikiTitle
    }

    if (usedUrls.has(thumb)) {
      fail('duplicate image URL (same as another product)')
      await sleep(DELAY)
      continue
    }

    const dest = path.join(OUT, `${slug}.jpg`)
    const ok = await download(thumb, dest)
    if (!ok) {
      fail('image download failed or file too small')
      await sleep(DELAY)
      continue
    }

    const hash = crypto.createHash('md5').update(fs.readFileSync(dest)).digest('hex')
    if (usedHashes.has(hash)) {
      fs.unlinkSync(dest)
      fail('duplicate image content')
      await sleep(DELAY)
      continue
    }

    usedHashes.add(hash)
    usedUrls.add(thumb)
    approved.push(p)
    report.passed.push({ slug, brand: p.brand, name: p.name, category: p.category, wikiTitle: sourceTitle, imageUrl: thumb })
    console.log('✓ approved')
    await sleep(DELAY)
  }

  report.excluded = report.failed.map(f => f.slug)
  report.summary = {
    candidates: MASTER_CATALOG.length,
    approved: approved.length,
    excluded: report.failed.length,
    byCategory: approved.reduce((a, p) => { a[p.category] = (a[p.category] || 0) + 1; return a }, {})
  }
  report.finishedAt = new Date().toISOString()

  fs.writeFileSync(REPORT, JSON.stringify(report, null, 2))
  writeApprovedCatalog(approved)

  console.log('\n── Audit Summary ──')
  console.log(`Approved:  ${approved.length}`)
  console.log(`Excluded:  ${report.failed.length}`)
  console.log('By category:', report.summary.byCategory)
  console.log(`Report:    ${REPORT}`)
  console.log(`Catalog:   ${APPROVED}`)

  if (approved.length === 0) {
    console.error('\nNo products passed audit.')
    process.exit(1)
  }
}

run().catch(e => { console.error(e); process.exit(1) })
