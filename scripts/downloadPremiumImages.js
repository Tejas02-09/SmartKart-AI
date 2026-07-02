/**
 * AUTOMATIC IMAGE SEARCH DISABLED — brand-only search produced wrong images.
 * Use scripts/verifiedProductImages.json + scripts/resetProductImages.js instead.
 */
console.error("DISABLED: Automatic image download is turned off.");
process.exit(1);

/**
 * Download unique verified images for premium catalog (100 products).
 * Run: node scripts/downloadPremiumImages.js
 */
const fs = require('fs')
const path = require('path')
const https = require('https')
const crypto = require('crypto')
const { CATALOG } = require('./productCatalog')
const WIKI = require('./premiumImageUrls')

const OUT = path.join(__dirname, '../frontend/public/products/photos')
const UA = 'SmartCart/1.0 (education demo)'
const DELAY = 3000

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

function download(url, dest, retries = 4) {
  return new Promise(resolve => {
    https.get(url, { headers: { 'User-Agent': UA, Accept: 'image/*' } }, res => {
      if (res.statusCode === 429 && retries > 0) {
        res.resume()
        setTimeout(() => resolve(download(url, dest, retries - 1)), 12000)
        return
      }
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        download(res.headers.location, dest, retries).then(resolve)
        return
      }
      if (res.statusCode !== 200) { res.resume(); resolve(false); return }
      const chunks = []
      res.on('data', chunk => chunks.push(chunk))
      res.on('end', () => {
        const buf = Buffer.concat(chunks)
        if (buf.length < 900) { resolve(false); return }
        fs.writeFileSync(dest, buf)
        resolve(true)
      })
    }).on('error', () => resolve(false))
  })
}

async function wikiThumb(title) {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`
  const json = await fetchJson(url)
  return json?.thumbnail?.source || null
}

async function resolveThumb(slug, p) {
  const titles = [WIKI[slug], `${p.brand} ${p.name.split('(')[0].trim()}`, p.brand].filter(Boolean)
  for (const t of titles) {
    const thumb = await wikiThumb(t)
    if (thumb) return thumb
    await sleep(500)
  }
  const q = encodeURIComponent(`${p.brand} ${p.name}`)
  const search = await fetchJson(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${q}&srlimit=3&format=json`)
  for (const hit of search?.query?.search || []) {
    const thumb = await wikiThumb(hit.title)
    if (thumb) return thumb
    await sleep(500)
  }
  return null
}

function writeProductImagesJs(map) {
  const lines = Object.keys(map).sort().map(k => `  ${JSON.stringify(k)}: ${JSON.stringify(map[k])}`)
  fs.writeFileSync(path.join(__dirname, 'productImages.js'), `/** Premium catalog — ${Object.keys(map).length} unique images */
const PRODUCT_IMAGES = {
${lines.join(',\n')}
}

function syncFrontend() {
  const fs = require('fs')
  const path = require('path')
  const out = path.join(__dirname, '../frontend/src/data/productTypeImages.js')
  fs.writeFileSync(out, \`export const PRODUCT_TYPE_IMAGES = \${JSON.stringify(PRODUCT_IMAGES, null, 2)}\\n\`)
}

if (require.main === module) syncFrontend()
module.exports = { PRODUCT_IMAGES, syncFrontend }
`)
}

async function run() {
  fs.mkdirSync(OUT, { recursive: true })
  const imageMap = {}
  const usedHashes = new Set()
  const usedUrls = new Set()
  const failed = []

  for (let i = 0; i < CATALOG.length; i++) {
    const p = CATALOG[i]
    const slug = p.imgKey
    const dest = path.join(OUT, `${slug}.jpg`)
    process.stdout.write(`[${i + 1}/${CATALOG.length}] ${slug}… `)

    let url = await resolveThumb(slug, p)
    if (!url) { failed.push(slug); console.log('NO URL'); await sleep(DELAY); continue }

    if (usedUrls.has(url)) {
      const alt = await resolveThumb(slug, { ...p, name: p.name + ' product' })
      url = alt && !usedUrls.has(alt) ? alt : url
    }

    let ok = await download(url, dest)
    if (!ok) { failed.push(slug); console.log('DOWNLOAD FAIL'); await sleep(DELAY); continue }

    const hash = crypto.createHash('md5').update(fs.readFileSync(dest)).digest('hex')
    if (usedHashes.has(hash)) {
      fs.unlinkSync(dest)
      failed.push(slug)
      console.log('DUPLICATE IMAGE')
      await sleep(DELAY)
      continue
    }

    usedHashes.add(hash)
    usedUrls.add(url)
    imageMap[slug] = `/products/photos/${slug}.jpg`
    console.log('ok')
    await sleep(DELAY)
  }

  writeProductImagesJs(imageMap)
  require('./productImages').syncFrontend()

  console.log(`\nDone: ${Object.keys(imageMap).length}/${CATALOG.length} unique images`)
  if (failed.length) {
    console.log('Failed:', failed.join(', '))
    process.exitCode = 1
  }
}

run().catch(e => { console.error(e); process.exit(1) })
