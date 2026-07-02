/**
 * Enrich catalog items with e-commerce-grade details (curated per product).
 */
const { buildComparePrices } = require('../utils/comparePriceHelper');
const { getCuratedDetails } = require('./curatedProductDetails');
const { resolveLocalImages } = require('../utils/productImageUtils');

const CATEGORY_SPECS = {
  Electronics: (p) => ({
    Brand: p.brand,
    Model: p.name,
    'Country of Origin': 'India / Imported',
    Warranty: '1 Year Manufacturer Warranty',
    'Box Contents': 'Main unit, charging cable, user manual',
    'SmartCart SKU': `SC-ELE-${hash(p.name)}`
  }),
  Fashion: (p) => ({
    Brand: p.brand,
    'Product Type': p.name,
    Material: 'Premium quality fabric / material',
    Care: 'Machine wash cold, do not bleach',
    'Size Guide': 'Standard Indian sizing',
    'SmartCart SKU': `SC-FAS-${hash(p.name)}`
  }),
  'Home & Kitchen': (p) => ({
    Brand: p.brand,
    Model: p.name,
    Material: 'Food-grade / BIS certified where applicable',
    Warranty: '1 Year standard warranty',
    'Power Source': p.name.match(/induction|electric|led|fan/i) ? 'Electric' : 'Manual',
    'SmartCart SKU': `SC-HK-${hash(p.name)}`
  }),
  'Sports & Fitness': (p) => ({
    Brand: p.brand,
    'Product Type': p.name,
    'Ideal For': 'Home gym / Outdoor / Training',
    Material: 'Durable sports-grade material',
    Warranty: '6 Months manufacturing warranty',
    'SmartCart SKU': `SC-SPT-${hash(p.name)}`
  }),
  'Books & Stationery': (p) => ({
    Brand: p.brand,
    Title: p.name,
    Language: 'English',
    'Print Type': p.name.match(/book|dictionary|economy|habits/i) ? 'Paperback / Hardcover' : 'Standard pack',
    'SmartCart SKU': `SC-BK-${hash(p.name)}`
  })
}

function hash(str) {
  let h = 0
  for (let i = 0; i < str.length; i++) h = ((h << 5) - h) + str.charCodeAt(i)
  return Math.abs(h).toString(36).toUpperCase().slice(0, 6)
}

function ratingSeed(name) {
  const h = hash(name)
  const avg = 3.8 + (parseInt(h.slice(0, 2), 36) % 12) / 10
  const count = 45 + (parseInt(h.slice(2, 4), 36) % 950)
  return { ratingsAverage: Math.min(4.9, Math.round(avg * 10) / 10), ratingsCount: count }
}

function mrpFor(price, name) {
  const bump = 1.15 + (hash(name).charCodeAt(0) % 20) / 100
  return Math.round(price * bump / 100) * 100 || Math.round(price * bump)
}

function highlightsFor(p) {
  const base = [
    `Genuine ${p.brand} product — 100% authentic`,
    'Secure packaging with SmartCart quality check',
    'Easy returns & replacement within 7 days',
    'Cash on Delivery available on eligible orders'
  ]
  const cat = {
    Electronics: ['Latest technology with reliable performance', 'Compatible with standard Indian power outlets (110–240V)', 'Manufacturer warranty included'],
    Fashion: ['Trendy design for everyday wear', 'Comfortable fit with quality stitching', 'Easy exchange on size issues within 7 days'],
    'Home & Kitchen': ['Built for daily Indian kitchen use', 'Easy to clean and maintain', 'Energy-efficient where applicable'],
    'Sports & Fitness': ['Designed for home workouts and outdoor sports', 'Lightweight and durable construction', 'Suitable for beginners and professionals'],
    'Books & Stationery': ['Perfect for students and professionals', 'High-quality paper and ink (where applicable)', 'Ideal for gifting and office use']
  }[p.category] || []
  return [...base.slice(0, 2), ...cat.slice(0, 3), base[2]].slice(0, 6)
}

function catalogDescription(p) {
  const tag = p.tagline || p.description || ''
  const templates = {
    Electronics: `${p.brand} ${p.name} delivers premium electronics performance trusted worldwide. ${tag}`,
    Fashion: `${p.brand} ${p.name} combines iconic style with everyday comfort and quality craftsmanship. ${tag}`,
    'Home & Kitchen': `${p.brand} ${p.name} is built for modern Indian homes — reliable, practical, and easy to use. ${tag}`,
    'Sports & Fitness': `${p.brand} ${p.name} is engineered for training, sports, and an active lifestyle. ${tag}`,
    'Books & Stationery': `${p.brand} ${p.name} — a trusted choice for students, professionals, and lifelong learners. ${tag}`
  }
  return (templates[p.category] || `${p.brand} ${p.name}. ${tag}`).trim()
}

function longDescriptionFor(p) {
  const description = catalogDescription(p)
  const intro = `${p.name} by ${p.brand} is a curated pick in SmartCart's ${p.category} collection. ${description}`
  const body = `SmartCart selects only well-known global brands that shoppers recognize and trust. ${p.name} meets our quality bar for authentic products, clear specifications, and reliable after-sales support.

Every order is quality-checked before dispatch. You receive exactly what is listed — correct brand, model, and category — with secure packaging and hassle-free returns within 7 days on eligible items.`
  const shipping = `Free standard delivery on orders above ₹999 across most Indian pin codes. Express delivery available in select metros.`
  return { intro, body, shipping }
}

function ensureImages(p) {
  return resolveLocalImages(p.imgKey || 'placeholder')
}

function enrichProduct(p) {
  const curated = getCuratedDetails(p)
  const mrp = mrpFor(p.price, p.name)
  const discount = Math.max(0, Math.round((1 - p.price / mrp) * 100))
  const ratings = ratingSeed(p.name)

  return {
    ...p,
    description: curated.description,
    longDescription: curated.longDescription,
    highlights: curated.highlights,
    specifications: {
      ...curated.specifications,
      'MRP': `₹${mrp.toLocaleString('en-IN')}`,
      'Selling Price': `₹${p.price.toLocaleString('en-IN')}`
    },
    ...ratings,
    mrp,
    discount,
    comparePrices: buildComparePrices(p.price, `${p.brand} ${p.name}`),
    images: ensureImages(p)
  }
}

module.exports = { enrichProduct, ensureImages }
