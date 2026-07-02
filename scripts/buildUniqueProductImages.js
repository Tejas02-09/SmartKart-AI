/**
 * Resolve + download ONE unique exact image per catalog product (no repeats).
 * Phase 1: resolve unique URLs (Wikipedia + Openverse, deduplicated)
 * Phase 2: download to frontend/public/products/photos/{slug}.jpg
 *
 * Run: node scripts/buildUniqueProductImages.js
 */
const fs = require('fs')
const path = require('path')
const http = require('http')
const https = require('https')
const crypto = require('crypto')
const { CATALOG } = require('./productCatalog')
const { slugify } = require('./slugify')

const OUT = path.join(__dirname, '../frontend/public/products/photos')
const URLS_FILE = path.join(__dirname, 'productImageUrls.json')
const UA = 'SmartCart/1.0 (education; contact@example.com)'
const DOWNLOAD_DELAY = 2500

const sleep = ms => new Promise(r => setTimeout(r, ms))

/** Known Wikipedia page titles for iconic products */
const WIKI_TITLE = {
  'apple-iphone-15-128gb': 'IPhone_15',
  'apple-macbook-air-m2-256gb': 'MacBook_Air_(M2)',
  'apple-airpods-pro-2nd-gen': 'AirPods_Pro',
  'apple-ipad-10th-generation': 'IPad_(10th_generation)',
  'apple-apple-watch-series-9': 'Apple_Watch_Series_9',
  'samsung-galaxy-s24-256gb': 'Samsung_Galaxy_S24',
  'samsung-galaxy-tab-s9-fe': 'Samsung_Galaxy_Tab_S9',
  'samsung-galaxy-buds2-pro': 'Samsung_Galaxy_Buds2_Pro',
  'samsung-galaxy-watch6': 'Samsung_Galaxy_Watch_6',
  'oneplus-oneplus-12r-256gb': 'OnePlus_12R',
  'sony-wh-1000xm5-headphones': 'Sony_WH-1000XM5',
  'canon-eos-1500d-dslr-camera': 'Canon_EOS_1500D',
  'logitech-mx-master-3s-mouse': 'Logitech_MX_Master_3S',
  'nike-air-max-270-sneakers': 'Nike_Air_Max_270',
  'adidas-ultraboost-22-running-shoes': 'Adidas_Ultraboost',
  'ray-ban-aviator-classic-sunglasses': 'Ray-Ban_Aviator',
  'penguin-atomic-habits-james-clear': 'Atomic_Habits',
  'penguin-the-psychology-of-money': 'The_Psychology_of_Money',
  'casio-fx-991ex-scientific-calculator': 'Casio_fx-991EX',
  'jbl-flip-6-bluetooth-speaker': 'JBL_Flip_6',
  'google-pixel-buds-pro': 'Pixel_Buds_Pro',
  'bose-quietcomfort-earbuds-ii': 'Bose_QuietComfort_Earbuds_II',
  'beats-studio-pro-headphones': 'Beats_Studio_Pro',
  'garmin-forerunner-55-gps-watch': 'Garmin_Forerunner_55',
  'garmin-venu-3-smartwatch': 'Garmin_Venu_3',
  'razer-blackwidow-v4-keyboard': 'Razer_BlackWidow',
  'ikea-lack-side-table': 'LACK',
  'ikea-frakta-shopping-bag': 'FRAKTA',
  'post-it-sticky-notes-3x3-pack-of-12': 'Post-it_note',
  'wiley-clean-code-robert-martin': 'Clean_Code',
  'philips-essential-air-fryer-hd9200': 'Air_fryer',
  'dell-inspiron-15-3530-laptop': 'Dell_Inspiron',
  'hp-pavilion-14-laptop': 'HP_Pavilion',
  'lenovo-ideapad-slim-3': 'Lenovo_IdeaPad',
  'levis-501-original-fit-jeans': '501_(jeans)',
  'fossil-grant-chronograph-watch': 'Fossil_Group',
  'tupperware-modular-mate-container-set': 'Tupperware',
  'amazon-basics-microfiber-bedsheet-king': 'AmazonBasics',
  'eureka-forbes-aquaguard-water-purifier': 'Eureka_Forbes',
  'decathlon-rockrider-st100-mountain-bike': 'Decathlon',
  'yonex-muscle-power-29-badminton-racket': 'Yonex',
  'wilson-ncaa-official-football-size-5': 'Wilson_Sporting_Goods',
  'spalding-nba-official-basketball': 'Spalding_(company)',
  'under-armour-hustle-5-0-backpack': 'Under_Armour',
  'the-north-face-borealis-backpack-28l': 'The_North_Face',
  'timberland-premium-6-inch-boots': 'Timberland',
  'michael-kors-floral-print-dress': 'Michael_Kors',
  'ralph-lauren-classic-polo-t-shirt': 'Ralph_Lauren_Corporation',
  'tommy-hilfiger-slim-fit-formal-shirt': 'Tommy_Hilfiger',
  'calvin-klein-slim-fit-blazer': 'Calvin_Klein',
  'lacoste-classic-polo-shirt': 'Lacoste',
  'h-m-regular-fit-cotton-t-shirt': 'H&M',
  'zara-basic-oversized-t-shirt': 'Zara',
  'prestige-popular-plus-induction-cooktop': 'Prestige_(company)',
  'philips-daily-collection-blender': 'Philips',
  'havells-aqua-plus-water-purifier': 'Havells',
  'milton-thermosteel-duo-750ml-bottle': 'Milton_(company)',
  'borosil-microwave-safe-glass-bowl-set': 'Borosil',
  'wakefit-dual-comfort-mattress-6': 'Wakefit',
  'crompton-ameo-ceiling-fan-1200mm': 'Crompton_Greaves',
  'faber-castell-goldfaber-color-pencil-36': 'Faber-Castell',
  'pilot-v7-liquid-ink-roller-pen-pack-of-5': 'Pilot_(pen_company)',
  'oxford-advanced-learner-dictionary': 'Oxford_Advanced_Learner\'s_Dictionary',
  'mcgraw-hill-data-structures-in-c-tanenbaum': 'Data_structures_and_algorithms',
  'nike-revolution-6-running-shoes': 'Nike_Revolution',
  'adidas-tango-rosario-football': 'Adidas_Tango',
  'reebok-crossfit-nano-training-shoes': 'Reebok_Nano',
  'puma-softride-enzo-5-sneakers': 'Puma_(brand)',
  'anker-powercore-20000mah-power-bank': 'Anker',
  'sandisk-extreme-1tb-portable-ssd': 'SanDisk',
  'tp-link-archer-ax23-wi-fi-6-router': 'TP-Link',
  'realme-realme-12-pro-5g': 'Realme',
  'xiaomi-redmi-note-13-pro': 'Redmi_Note_13_Pro',
  'samsung-55-crystal-4k-tv': 'Samsung_Crystal_UHD',
  'lg-27-ultrafine-monitor': 'LG_UltraFine',
  'sony-alpha-ilce-6400-camera': 'Sony_α6400',
  'bose-soundlink-flex-speaker': 'Bose_SoundLink',
  'beats-fit-pro-earbuds': 'Beats_Fit_Pro',
  'anker-313-wireless-charger-pad': 'Anker',
  'nike-dri-fit-training-t-shirt': 'Nike,_Inc.',
  'adidas-essentials-3-stripes-hoodie': 'Adidas',
  'puma-phase-backpack': 'Puma_(brand)',
  'titan-neo-splash-analog-watch': 'Titan_(watch)',
  'crocs-classic-clog-sandals': 'Crocs',
  'clarks-formal-leather-oxford-shoes': 'Clarks',
  'corelle-livingware-coffee-mug-set': 'Corelle',
  'hawkins-contura-pressure-cooker-3l': 'Hawkins_Cookers',
  'nordictrack-commercial-exercise-bike': 'NordicTrack',
  'bowflex-treadmill-series-7': 'Bowflex',
  'trx-home2-system-suspension-trainer': 'TRX_System',
  'moleskine-classic-notebook-a5': 'Moleskine',
  'crayola-dust-free-eraser-pack-of-20': 'Crayola',
  'staedtler-premium-notebook-a4-pack-of-6': 'Staedtler',
  'texas-instruments-ba-ii-plus-calculator': 'TI-BA_II_Plus',
  'expo-dry-erase-whiteboard-3x2-feet': 'Expo_(brand)',
  'bic-cristal-ball-pen-pack-of-10': 'Bic_Cristal',
  'staples-desk-organizer-bamboo': 'Staples_Inc.',
  'barron-s-sat-math-workbook': 'Barron\'s_Educational_Series',
  'pearson-indian-economy-ramesh-singh': 'Indian_economy',
  'wiley-system-design-interview-vol-1': 'System_design',
  'sharpie-permanent-marker-set': 'Sharpie_(marker)',
  'new-balance-442-team-football-size-5': 'New_Balance',
  'wilson-rush-pro-ace-tennis-shoes': 'Wilson_Sporting_Goods',
  'spalding-volleyball-size-5': 'Spalding_(company)',
  'nike-resistance-bands-set': 'Nike,_Inc.',
  'adidas-adjustable-dumbbells-5kg-pair': 'Dumbbell',
  'sg-cricket-bat-kashmir-willow': 'Cricket_bat',
  'decathlon-domyos-yoga-mat-8mm': 'Decathlon',
  'decathlon-artengo-badminton-racket': 'Decathlon',
  'decathlon-kipsta-f500-football': 'Decathlon',
  'yonex-mavis-350-shuttlecock-pack-of-6': 'Yonex',
  'amazon-basics-expanding-file-folder-a4': 'AmazonBasics',
  'amazon-basics-stapler-with-1000-staples': 'AmazonBasics',
  'amazon-basics-non-stick-frying-pan-28cm': 'AmazonBasics',
  'amazon-basics-led-bulb-9w-pack-of-6': 'LED_lamp',
  'cello-opalware-dinner-set-27-pcs': 'Cello_(company)',
  'butterfly-matchless-pro-mixer-grinder': 'Butterfly_(company)',
  'orient-electric-apex-fan-1200mm': 'Orient_Electric',
  'eureka-forbes-quick-clean-vacuum-cleaner': 'Eureka_Forbes',
  'philips-viva-collection-toaster': 'Philips',
  'philips-bt1235-cordless-trimmer': 'Philips',
  'jbl-tune-770nc-headphones': 'JBL',
  'jbl-wave-buds-tws': 'JBL',
  'oneplus-oneplus-buds-3': 'OnePlus_Buds_3',
  'oneplus-oneplus-pad-go': 'OnePlus_Pad_Go',
  'xiaomi-mi-tv-4a-43': 'Mi_TV',
  'xiaomi-redmi-watch-4': 'Redmi_Watch',
  'realme-realme-buds-t300': 'Realme',
  'sony-srs-xb43-bluetooth-speaker': 'Sony',
  'samsung-galaxy-buds2-pro': 'Samsung_Galaxy_Buds2_Pro'
}

function fetchJson(url, retries = 4) {
  return new Promise(resolve => {
    https.get(url, { headers: { 'User-Agent': UA } }, res => {
      if (res.statusCode === 429 && retries > 0) {
        res.resume()
        setTimeout(() => resolve(fetchJson(url, retries - 1)), 12000)
        return
      }
      let d = ''
      res.on('data', c => { d += c })
      res.on('end', () => {
        try { resolve(JSON.parse(d)) } catch { resolve(null) }
      })
    }).on('error', () => resolve(null))
  })
}

function cleanName(name) {
  return name.replace(/\([^)]*\)/g, '').replace(/"/g, '').replace(/\s+/g, ' ').trim()
}

async function wikiThumbFromTitle(title) {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`
  const json = await fetchJson(url)
  return json?.thumbnail?.source || null
}

async function wikiSearchThumbs(query, limit = 8) {
  const api = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=${limit}&format=json`
  const json = await fetchJson(api)
  const titles = (json?.query?.search || []).map(r => r.title)
  const thumbs = []
  for (const title of titles) {
    const t = await wikiThumbFromTitle(title)
    if (t) thumbs.push({ url: t, title, source: 'wikipedia' })
    await sleep(300)
  }
  return thumbs
}

async function openverseThumbs(query, limit = 5) {
  const api = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&page_size=${limit}&license=cc0,by,by-sa`
  const json = await fetchJson(api)
  return (json?.results || [])
    .filter(r => r.url && !/logo\.svg|icon\.svg/i.test(r.url))
    .map(r => ({ url: r.url, title: r.title, source: 'openverse' }))
}

function download(url, dest, retries = 5) {
  return new Promise(resolve => {
    const mod = url.startsWith('https') ? https : http
    const req = mod.get(url, { timeout: 45000, headers: { 'User-Agent': UA, Accept: 'image/*,*/*' } }, res => {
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
      res.on('data', c => chunks.push(c))
      res.on('end', () => {
        const buf = Buffer.concat(chunks)
        if (buf.length < 500) { resolve(false); return }
        fs.writeFileSync(dest, buf)
        resolve(true)
      })
    })
    req.on('error', () => resolve(false))
    req.on('timeout', () => { req.destroy(); resolve(false) })
  })
}

function fileHash(filePath) {
  return crypto.createHash('md5').update(fs.readFileSync(filePath)).digest('hex')
}

async function resolveUniqueUrl(p, slug, usedUrls) {
  const q = `${p.brand} ${cleanName(p.name)}`
  const candidates = []

  if (WIKI_TITLE[slug]) {
    const t = await wikiThumbFromTitle(WIKI_TITLE[slug])
    if (t) candidates.push({ url: t, source: 'curated-wiki', title: WIKI_TITLE[slug] })
  }

  candidates.push(...await wikiSearchThumbs(q, 6))
  candidates.push(...await openverseThumbs(q, 4))
  candidates.push(...await openverseThumbs(`${p.brand} product`, 3))

  for (const c of candidates) {
    if (!c.url || usedUrls.has(c.url)) continue
    usedUrls.add(c.url)
    return c
  }
  return null
}

function writeProductImagesJs(map) {
  const lines = Object.keys(map).sort().map(k => `  ${JSON.stringify(k)}: ${JSON.stringify(map[k])}`)
  const content = `/** Unique product image per slug — ${Object.keys(map).length} products, no repeats */
const PRODUCT_IMAGES = {
${lines.join(',\n')}
}

function syncFrontend() {
  const fs = require('fs')
  const path = require('path')
  const out = path.join(__dirname, '../frontend/src/data/productTypeImages.js')
  fs.writeFileSync(out, \`/** Auto-synced unique product photos */\\nexport const PRODUCT_TYPE_IMAGES = \${JSON.stringify(PRODUCT_IMAGES, null, 2)}\\n\`)
}

if (require.main === module) syncFrontend()
module.exports = { PRODUCT_IMAGES, syncFrontend }
`
  fs.writeFileSync(path.join(__dirname, 'productImages.js'), content)
}

async function run() {
  fs.mkdirSync(OUT, { recursive: true })
  const usedUrls = new Set()
  const usedHashes = new Set()
  const urlMap = {}
  const imageMap = {}

  console.log('Phase 1: Resolving unique image URLs for', CATALOG.length, 'products...')
  for (let i = 0; i < CATALOG.length; i++) {
    const p = CATALOG[i]
    const slug = p.imgKey || slugify(`${p.brand} ${p.name}`)
    process.stdout.write(`[${i + 1}/${CATALOG.length}] ${slug.slice(0, 45)}… `)

    const resolved = await resolveUniqueUrl(p, slug, usedUrls)
    if (resolved) {
      urlMap[slug] = resolved
      console.log(resolved.source)
    } else {
      console.log('NO URL')
    }
    await sleep(800)
  }

  fs.writeFileSync(URLS_FILE, JSON.stringify(urlMap, null, 2))
  console.log('\nPhase 2: Downloading', Object.keys(urlMap).length, 'unique images...')

  let ok = 0
  let dupRetry = 0
  for (let i = 0; i < CATALOG.length; i++) {
    const p = CATALOG[i]
    const slug = p.imgKey || slugify(`${p.brand} ${p.name}`)
    const info = urlMap[slug]
    const dest = path.join(OUT, `${slug}.jpg`)
    if (!info?.url) continue

    process.stdout.write(`[${i + 1}/${CATALOG.length}] ${slug.slice(0, 40)}… `)
    let saved = await download(info.url, dest)

    if (saved) {
      const hash = fileHash(dest)
      if (usedHashes.has(hash)) {
        fs.unlinkSync(dest)
        dupRetry++
        console.log('duplicate hash, retrying…')
        usedUrls.delete(info.url)
        const alt = await resolveUniqueUrl(p, slug, usedUrls)
        if (alt) {
          urlMap[slug] = alt
          saved = await download(alt.url, dest)
          if (saved) {
            const h2 = fileHash(dest)
            if (usedHashes.has(h2)) { fs.unlinkSync(dest); saved = false }
            else usedHashes.add(h2)
          }
        } else saved = false
      } else {
        usedHashes.add(hash)
      }
    }

    if (saved) {
      imageMap[slug] = `/products/photos/${slug}.jpg`
      ok++
      console.log('ok')
    } else {
      console.log('fail')
    }
    await sleep(DOWNLOAD_DELAY)
  }

  writeProductImagesJs(imageMap)
  require('./productImages').syncFrontend()

  console.log(`\nDone: ${ok}/${CATALOG.length} unique product images saved`)
  console.log('URL map:', URLS_FILE)
  console.log('Next: node scripts/seedProducts.js')
}

run().catch(e => { console.error(e); process.exit(1) })
