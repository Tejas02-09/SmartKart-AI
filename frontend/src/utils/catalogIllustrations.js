import { getCategoryName } from './productHelpers'

const SUBCATEGORY_SLUG = {
  Smartphones: 'smartphones',
  Laptops: 'laptops',
  Tablets: 'tablets',
  'Smart Watches': 'smart-watches',
  Headphones: 'headphones',
  Earbuds: 'earbuds',
  Speakers: 'speakers',
  Cameras: 'cameras',
  Televisions: 'televisions',
  'Gaming Consoles': 'gaming-consoles',
  Monitors: 'monitors',
  Keyboards: 'keyboards',
  Mouse: 'mouse',
  'Storage Devices': 'storage-devices',
  Printers: 'printers',
  'Running Shoes': 'running-shoes',
  'Casual Shoes': 'casual-shoes',
  Clothing: 'clothing',
  Backpacks: 'backpacks',
  Handbags: 'handbags',
  'Home Appliances': 'home-appliances',
  'Kitchen Appliances': 'kitchen-appliances'
}

const CATEGORY_SLUG = {
  Electronics: 'smartphones',
  Fashion: 'running-shoes',
  'Home & Kitchen': 'kitchen-appliances',
  'Sports & Fitness': 'running-shoes',
  'Books & Stationery': 'clothing'
}

export function getSubcategoryIllustration(product) {
  const sub = product?.subcategory
  const slug = SUBCATEGORY_SLUG[sub] || CATEGORY_SLUG[getCategoryName(product)] || 'smartphones'
  return `/products/illustrations/${slug}.svg`
}

export function getBrandAccent(product) {
  const brand = String(product?.brand || 'SmartCart').toLowerCase()
  const accents = {
    apple: 'from-slate-700 to-slate-900',
    samsung: 'from-blue-600 to-indigo-700',
    sony: 'from-slate-800 to-black',
    nike: 'from-orange-500 to-red-600',
    adidas: 'from-slate-900 to-blue-900',
    puma: 'from-red-600 to-red-800',
    asus: 'from-cyan-600 to-blue-700',
    dell: 'from-blue-700 to-blue-900',
    hp: 'from-sky-600 to-blue-700'
  }
  for (const [key, cls] of Object.entries(accents)) {
    if (brand.includes(key)) return cls
  }
  return 'from-primary-600 to-indigo-700'
}
