/**
 * Image ↔ product validation rules by category.
 */
const VALID_CATEGORIES = ['Electronics', 'Fashion', 'Home & Kitchen', 'Sports & Fitness', 'Books & Stationery']

const CATEGORY_KEYWORDS = {
  Electronics: ['phone', 'iphone', 'galaxy', 'macbook', 'laptop', 'airpod', 'ipad', 'watch', 'buds', 'headphone', 'camera', 'speaker', 'mouse', 'keyboard', 'monitor', 'tv', 'pixel', 'garmin', 'power', 'bank', 'razer', 'canon', 'sony', 'bose', 'jbl', 'dell', 'logitech', 'google', 'samsung', 'apple', 'electronic'],
  Fashion: ['nike', 'adidas', 'puma', 'jeans', 'sneaker', 'shoe', 'boot', 'shirt', 'polo', 'dress', 'tie', 'watch', 'backpack', 'sunglass', 'aviator', 'crocs', 'lacoste', 'blazer', 'timberland', 'clarks', 'oxford', 'fossil', 'fashion', 'clothing', 'apparel'],
  'Home & Kitchen': ['kettle', 'cooker', 'pressure', 'blender', 'fryer', 'purifier', 'water', 'bottle', 'mattress', 'table', 'fan', 'toaster', 'pan', 'mug', 'bed', 'sheet', 'container', 'tupperware', 'kitchen', 'mixer', 'glass', 'borosil', 'ikea', 'frakta'],
  'Sports & Fitness': ['football', 'basketball', 'badminton', 'racket', 'yoga', 'mat', 'bike', 'bicycle', 'dumbbell', 'glove', 'shuttlecock', 'tennis', 'running', 'training', 'sport', 'exercise', 'fitness', 'nano', 'trx', 'suspension', 'bowflex'],
  'Books & Stationery': ['book', 'habits', 'money', 'dictionary', 'code', 'structure', 'pencil', 'pen', 'calculator', 'notebook', 'moleskine', 'post-it', 'sticky', 'marker', 'crayola', 'pilot', 'casio', 'staedtler', 'faber', 'stationery', 'sat', 'economy']
}

/** Generic wiki titles that are too broad — image likely won't match a specific product */
const GENERIC_WIKI_TITLES = new Set([
  'backpack', 'hoodie', 'sneakers', 't-shirt', 'jeans', 'dress', 'blazer', 'polo_shirt',
  'dress_shirt', 'necktie', 'oxford_shoe', 'electric_kettle', 'pressure_cooker', 'blender',
  'water_purifier', 'thermos_flask', 'mattress', 'bed_sheet', 'mug', 'frying_pan', 'toaster',
  'ceiling_fan', 'electric_fan', 'yoga_mat', 'exercise_mat', 'american_football',
  'association_football', 'basketball', 'dumbbell', 'glove', 'track_pants', 'tennis_shoe',
  'colored_pencil', 'rollerball_pen', 'mechanical_pencil', 'ballpoint_pen', 'brush_pen',
  'notebook', 'bookmark', 'calculator', 'erasable_pen', 'power_bank', 'borosilicate_glass',
  'mixer_(appliance)', 'moisture-wicking_clothing', 'badminton_racket', 'exercise_bicycle',
  'suspension_training', 'data_structure', 'sat', 'economy_of_india', 'crayola', 'lacoste',
  'fossil_group', 'the_north_face', 'under_armour'
])

function extractKeywords(text) {
  return String(text).toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 2)
}

function imageTitleMatchesProduct(product, wikiTitle) {
  const title = wikiTitle.toLowerCase().replace(/_/g, ' ')
  const brand = product.brand.toLowerCase().replace(/'/g, '')
  const nameWords = extractKeywords(product.name)
  const catWords = CATEGORY_KEYWORDS[product.category] || []

  const brandHit = title.includes(brand.split(' ')[0]) || nameWords.some(w => title.includes(w))
  const productHit = nameWords.filter(w => w.length > 3).some(w => title.includes(w))
  const categoryHit = catWords.some(k => title.includes(k.replace(/[^a-z0-9]/g, ' ').trim()))

  if (title.includes(brand.split(' ')[0])) {
    const keywords = nameWords.filter(w => w.length > 3)
    if (keywords.some(w => title.includes(w))) return true
    if (GENERIC_WIKI_TITLES.has(wikiTitle.toLowerCase())) return categoryHit
    return true
  }
  if (GENERIC_WIKI_TITLES.has(wikiTitle.toLowerCase())) return categoryHit || productHit
  return brandHit || productHit || categoryHit
}

function validateProductData(product) {
  const errors = []
  if (!product.brand?.trim()) errors.push('missing brand')
  if (!product.name?.trim()) errors.push('missing title')
  if (!VALID_CATEGORIES.includes(product.category)) errors.push(`invalid category: ${product.category}`)
  if (!product.description || product.description.length < 40) errors.push('description too short')
  if (!product.imgKey) errors.push('missing imgKey')
  return errors
}

module.exports = {
  VALID_CATEGORIES,
  GENERIC_WIKI_TITLES,
  imageTitleMatchesProduct,
  validateProductData
}
