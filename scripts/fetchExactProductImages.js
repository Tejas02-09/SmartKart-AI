/**
 * Fetch one exact product photo per catalog item via Wikipedia + Openverse.
 * Run: node scripts/fetchExactProductImages.js
 */
const fs = require('fs')
const path = require('path')
const http = require('http')
const https = require('https')
const { CATALOG } = require('./productCatalog')
const { slugify } = require('./slugify')
const { productCardSvg } = require('./productCardSvg')

const OUT = path.join(__dirname, '../frontend/public/products/photos')
const MANIFEST = path.join(__dirname, 'exactProductImages.json')
const UA = 'SmartCart/1.0 (ecommerce demo; contact@example.com)'
const DELAY_MS = 3500

const sleep = ms => new Promise(r => setTimeout(r, ms))

function fetchJson(url, retries = 4) {
  return new Promise(resolve => {
    const req = https.get(url, { headers: { 'User-Agent': UA } }, res => {
      if (res.statusCode === 429 && retries > 0) {
        res.resume()
        setTimeout(() => resolve(fetchJson(url, retries - 1)), 15000)
        return
      }
      let d = ''
      res.on('data', c => { d += c })
      res.on('end', () => {
        try { resolve(JSON.parse(d)) } catch { resolve(null) }
      })
    })
    req.on('error', () => resolve(null))
  })
}

function download(url, dest, retries = 5) {
  return new Promise(resolve => {
    const mod = url.startsWith('https') ? https : http
    const req = mod.get(url, { timeout: 45000, headers: { 'User-Agent': UA, Accept: 'image/*,*/*' } }, res => {
      if (res.statusCode === 429 && retries > 0) {
        res.resume()
        setTimeout(() => resolve(download(url, dest, retries - 1)), 15000)
        return
      }
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        download(res.headers.location, dest, retries).then(resolve)
        return
      }
      if (res.statusCode !== 200) { res.resume(); resolve(false); return }
      const chunks = []
      res.on('data', c => chunks.push(c))
      res.on('end', () => {
        const buf = Buffer.concat(chunks)
        const isImage = buf[0] === 0xFF || buf[0] === 0x89 || buf.slice(0, 4).toString() === '<svg' || buf.slice(0, 5).toString().includes('<?xml')
        if (buf.length < 800 || !isImage) { resolve(false); return }
        fs.writeFileSync(dest, buf)
        resolve(true)
      })
    })
    req.on('error', () => resolve(false))
    req.on('timeout', () => { req.destroy(); resolve(false) })
  })
}

function cleanName(name) {
  return name.replace(/\([^)]*\)/g, '').replace(/"/g, '').replace(/\s+/g, ' ').trim()
}

function wikiTitleGuesses(p) {
  const brand = p.brand.replace(/'/g, '')
  const name = cleanName(p.name)
  const combined = `${brand} ${name}`.trim()
  const guesses = new Set([
    combined.replace(/ /g, '_'),
    name.replace(/ /g, '_'),
    `${brand}_${name.split(' ')[0]}`.replace(/ /g, '_'),
    `${brand.replace(/ /g, '_')}_${name.replace(/ /g, '_')}`
  ])
  if (/iphone/i.test(name)) guesses.add('IPhone_' + name.match(/\d+/)[0])
  if (/galaxy s/i.test(name)) guesses.add('Samsung_Galaxy_S' + name.match(/S(\d+)/i)[1])
  if (/macbook/i.test(name)) guesses.add('MacBook_Air')
  if (/airpods/i.test(name)) guesses.add('AirPods_Pro')
  return [...guesses]
}

async function wikiSummaryThumb(title) {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`
  const json = await fetchJson(url)
  return json?.thumbnail?.source || null
}

async function wikiSearchThumb(query) {
  const searchUrl = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(query)}&limit=3&namespace=0&format=json`
  const json = await fetchJson(searchUrl)
  const titles = json?.[1] || []
  for (const title of titles) {
    const thumb = await wikiSummaryThumb(title)
    if (thumb) return thumb
  }
  return null
}

async function openverseUrl(query) {
  const api = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&page_size=3&license=cc0,by,by-sa`
  const json = await fetchJson(api)
  for (const r of json?.results || []) {
    if (r.url && !/logo\.svg/i.test(r.url)) return r.url
  }
  return null
}

async function resolveImageUrl(p) {
  const q = `${p.brand} ${cleanName(p.name)}`
  for (const title of wikiTitleGuesses(p)) {
    const thumb = await wikiSummaryThumb(title)
    if (thumb) return { url: thumb, source: 'wikipedia-direct' }
    await sleep(400)
  }
  const searchThumb = await wikiSearchThumb(q)
  if (searchThumb) return { url: searchThumb, source: 'wikipedia-search' }
  const ov = await openverseUrl(q)
  if (ov) return { url: ov, source: 'openverse' }
  return null
}

function writeSvgFallback(p, slug) {
  const svgPath = path.join(OUT, `${slug}.svg`)
  fs.writeFileSync(svgPath, productCardSvg(p))
  return `/products/photos/${slug}.svg`
}

async function run() {
  fs.mkdirSync(OUT, { recursive: true })
  const manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : {}
  let ok = 0
  let svgFallback = 0
  let skipped = 0

  for (let i = 0; i < CATALOG.length; i++) {
    const p = CATALOG[i]
    const slug = p.imgKey || slugify(`${p.brand} ${p.name}`)
    const dest = path.join(OUT, `${slug}.jpg`)
    const existing = manifest[slug]

    if (existing?.source && existing.source !== 'generated-svg' && fs.existsSync(dest)) {
      skipped++
      continue
    }

    process.stdout.write(`[${i + 1}/${CATALOG.length}] ${slug.slice(0, 40)}… `)

    const resolved = await resolveImageUrl(p)
    let imagePath = `/products/photos/${slug}.jpg`
    let saved = false

    if (resolved?.url) {
      saved = await download(resolved.url, dest)
    }

    if (!saved) {
      const svgPath = writeSvgFallback(p, slug)
      imagePath = svgPath
      svgFallback++
      console.log('svg fallback')
    } else {
      ok++
      console.log(resolved.source)
    }

    manifest[slug] = {
      path: imagePath,
      brand: p.brand,
      name: p.name,
      category: p.category,
      source: saved ? resolved.source : 'generated-svg'
    }

    await sleep(DELAY_MS)
  }

  console.log(`\nPhotos: ${ok} downloaded, ${svgFallback} SVG cards, ${skipped} skipped (already had photo)`)
  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2))

  const imageMap = Object.fromEntries(Object.entries(manifest).map(([k, v]) => [k, v.path]))
  const lines = Object.keys(imageMap).sort().map(k => `  ${JSON.stringify(k)}: ${JSON.stringify(imageMap[k])}`)
  const content = `/** Auto-generated exact product photos — ${Object.keys(imageMap).length} products */
const PRODUCT_IMAGES = {
${lines.join(',\n')}
}

function syncFrontend() {
  const fs = require('fs')
  const path = require('path')
  const out = path.join(__dirname, '../frontend/src/data/productTypeImages.js')
  fs.writeFileSync(out, \`/** Auto-synced exact product photos */\\nexport const PRODUCT_TYPE_IMAGES = \${JSON.stringify(PRODUCT_IMAGES, null, 2)}\\n\`)
  console.log('Synced frontend product image map')
}

if (require.main === module) syncFrontend()

module.exports = { PRODUCT_IMAGES, syncFrontend }
`
  fs.writeFileSync(path.join(__dirname, 'productImages.js'), content)
  require('./productImages').syncFrontend()
}

run().catch(e => { console.error(e); process.exit(1) })
