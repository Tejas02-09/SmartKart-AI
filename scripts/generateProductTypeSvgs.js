/**
 * Generate local SVG product-type images (always load, no external CDN).
 * Run: node scripts/generateProductTypeSvgs.js
 */
const fs = require('fs')
const path = require('path')
const { PRODUCT_IMAGES } = require('./productImages')

const OUT = path.join(__dirname, '../frontend/public/products/types')

const META = {
  smartphone: { emoji: '📱', label: 'Smartphone', c1: '#4f46e5', c2: '#7c3aed' },
  laptop: { emoji: '💻', label: 'Laptop', c1: '#2563eb', c2: '#4f46e5' },
  tablet: { emoji: '📱', label: 'Tablet', c1: '#6366f1', c2: '#8b5cf6' },
  smartwatch: { emoji: '⌚', label: 'Smartwatch', c1: '#0ea5e9', c2: '#6366f1' },
  watch: { emoji: '⌚', label: 'Watch', c1: '#334155', c2: '#64748b' },
  earbuds: { emoji: '🎧', label: 'Earbuds', c1: '#7c3aed', c2: '#a855f7' },
  headphones: { emoji: '🎧', label: 'Headphones', c1: '#6366f1', c2: '#8b5cf6' },
  speaker: { emoji: '🔊', label: 'Speaker', c1: '#dc2626', c2: '#f97316' },
  tv: { emoji: '📺', label: 'Smart TV', c1: '#1e293b', c2: '#475569' },
  camera: { emoji: '📷', label: 'Camera', c1: '#374151', c2: '#6b7280' },
  webcam: { emoji: '📹', label: 'Webcam', c1: '#0284c7', c2: '#2563eb' },
  keyboard: { emoji: '⌨️', label: 'Keyboard', c1: '#4b5563', c2: '#6b7280' },
  mouse: { emoji: '🖱️', label: 'Mouse', c1: '#475569', c2: '#64748b' },
  monitor: { emoji: '🖥️', label: 'Monitor', c1: '#1d4ed8', c2: '#3b82f6' },
  ssd: { emoji: '💾', label: 'Storage', c1: '#0891b2', c2: '#0284c7' },
  charger: { emoji: '🔌', label: 'Charger', c1: '#059669', c2: '#10b981' },
  router: { emoji: '📡', label: 'Router', c1: '#2563eb', c2: '#0ea5e9' },
  powerbank: { emoji: '🔋', label: 'Power Bank', c1: '#16a34a', c2: '#22c55e' },
  trimmer: { emoji: '✂️', label: 'Trimmer', c1: '#64748b', c2: '#94a3b8' },
  tshirt: { emoji: '👕', label: 'T-Shirt', c1: '#ec4899', c2: '#f43f5e' },
  jeans: { emoji: '👖', label: 'Jeans', c1: '#1e40af', c2: '#3b82f6' },
  trousers: { emoji: '👔', label: 'Trousers', c1: '#475569', c2: '#64748b' },
  jacket: { emoji: '🧥', label: 'Jacket', c1: '#78350f', c2: '#92400e' },
  hoodie: { emoji: '🧥', label: 'Hoodie', c1: '#6b7280', c2: '#9ca3af' },
  sneakers: { emoji: '👟', label: 'Sneakers', c1: '#ef4444', c2: '#f97316' },
  formalshoes: { emoji: '👞', label: 'Formal Shoes', c1: '#44403c', c2: '#78716c' },
  boots: { emoji: '🥾', label: 'Boots', c1: '#57534e', c2: '#78716c' },
  sandals: { emoji: '🩴', label: 'Sandals', c1: '#0d9488', c2: '#14b8a6' },
  slides: { emoji: '🩴', label: 'Slides', c1: '#0284c7', c2: '#38bdf8' },
  cap: { emoji: '🧢', label: 'Cap', c1: '#2563eb', c2: '#3b82f6' },
  wallet: { emoji: '👛', label: 'Wallet', c1: '#92400e', c2: '#b45309' },
  belt: { emoji: '🔗', label: 'Belt', c1: '#44403c', c2: '#57534e' },
  tie: { emoji: '👔', label: 'Tie', c1: '#be123c', c2: '#e11d48' },
  sunglasses: { emoji: '🕶️', label: 'Sunglasses', c1: '#111827', c2: '#374151' },
  backpack: { emoji: '🎒', label: 'Backpack', c1: '#059669', c2: '#10b981' },
  dress: { emoji: '👗', label: 'Dress / Kurti', c1: '#db2777', c2: '#ec4899' },
  formalshirt: { emoji: '👔', label: 'Formal Shirt', c1: '#1e40af', c2: '#2563eb' },
  saree: { emoji: '🥻', label: 'Saree', c1: '#c026d3', c2: '#d946ef' },
  stole: { emoji: '🧣', label: 'Stole', c1: '#7c2d12', c2: '#ea580c' },
  kettle: { emoji: '☕', label: 'Kettle', c1: '#64748b', c2: '#94a3b8' },
  induction: { emoji: '🍳', label: 'Induction', c1: '#475569', c2: '#64748b' },
  cooker: { emoji: '🍲', label: 'Cooker', c1: '#b45309', c2: '#d97706' },
  pan: { emoji: '🍳', label: 'Cookware', c1: '#78716c', c2: '#a8a29e' },
  blender: { emoji: '🥤', label: 'Mixer / Blender', c1: '#0f766e', c2: '#14b8a6' },
  airfryer: { emoji: '🍟', label: 'Air Fryer', c1: '#ea580c', c2: '#f97316' },
  toaster: { emoji: '🍞', label: 'Toaster', c1: '#ca8a04', c2: '#eab308' },
  bottle: { emoji: '🍼', label: 'Bottle', c1: '#0284c7', c2: '#0ea5e9' },
  container: { emoji: '🥡', label: 'Containers', c1: '#0891b2', c2: '#06b6d4' },
  dinnerware: { emoji: '🍽️', label: 'Dinner Set', c1: '#64748b', c2: '#94a3b8' },
  mug: { emoji: '☕', label: 'Mug Set', c1: '#78350f', c2: '#92400e' },
  pillow: { emoji: '🛏️', label: 'Pillow', c1: '#6366f1', c2: '#818cf8' },
  mattress: { emoji: '🛏️', label: 'Mattress', c1: '#4f46e5', c2: '#6366f1' },
  bedsheet: { emoji: '🛏️', label: 'Bedsheet', c1: '#7c3aed', c2: '#8b5cf6' },
  lamp: { emoji: '💡', label: 'Lamp', c1: '#eab308', c2: '#facc15' },
  fan: { emoji: '🌀', label: 'Fan', c1: '#0ea5e9', c2: '#38bdf8' },
  clock: { emoji: '🕐', label: 'Wall Clock', c1: '#475569', c2: '#64748b' },
  vacuum: { emoji: '🧹', label: 'Vacuum', c1: '#7c3aed', c2: '#8b5cf6' },
  waterpurifier: { emoji: '💧', label: 'Water Purifier', c1: '#0284c7', c2: '#0ea5e9' },
  immersion: { emoji: '♨️', label: 'Immersion Rod', c1: '#dc2626', c2: '#ef4444' },
  sidetable: { emoji: '🪑', label: 'Side Table', c1: '#78350f', c2: '#92400e' },
  hanger: { emoji: '👔', label: 'Hangers', c1: '#64748b', c2: '#94a3b8' },
  shoppingbag: { emoji: '🛍️', label: 'Shopping Bag', c1: '#2563eb', c2: '#facc15' },
  ledbulb: { emoji: '💡', label: 'LED Bulb', c1: '#facc15', c2: '#fde047' },
  yogamat: { emoji: '🧘', label: 'Yoga Mat', c1: '#7c3aed', c2: '#a855f7' },
  dumbbell: { emoji: '🏋️', label: 'Dumbbells', c1: '#374151', c2: '#4b5563' },
  bands: { emoji: '🎯', label: 'Resistance Bands', c1: '#dc2626', c2: '#f97316' },
  gloves: { emoji: '🥊', label: 'Gloves', c1: '#b91c1c', c2: '#dc2626' },
  football: { emoji: '⚽', label: 'Football', c1: '#16a34a', c2: '#22c55e' },
  cricket: { emoji: '🏏', label: 'Cricket', c1: '#15803d', c2: '#16a34a' },
  cricketbat: { emoji: '🏏', label: 'Cricket Bat', c1: '#92400e', c2: '#b45309' },
  cricketgloves: { emoji: '🧤', label: 'Cricket Gloves', c1: '#1d4ed8', c2: '#2563eb' },
  badminton: { emoji: '🏸', label: 'Badminton', c1: '#0891b2', c2: '#06b6d4' },
  shuttlecock: { emoji: '🏸', label: 'Shuttlecock', c1: '#0891b2', c2: '#06b6d4' },
  overgrip: { emoji: '🎾', label: 'Overgrip', c1: '#059669', c2: '#10b981' },
  cycle: { emoji: '🚴', label: 'Cycle', c1: '#ea580c', c2: '#f97316' },
  treadmill: { emoji: '🏃', label: 'Treadmill', c1: '#475569', c2: '#64748b' },
  rope: { emoji: '➰', label: 'Skipping Rope', c1: '#dc2626', c2: '#ef4444' },
  trackpants: { emoji: '🩳', label: 'Track Pants', c1: '#1e293b', c2: '#334155' },
  shorts: { emoji: '🩳', label: 'Shorts', c1: '#2563eb', c2: '#3b82f6' },
  tennisball: { emoji: '🎾', label: 'Tennis Ball', c1: '#ca8a04', c2: '#eab308' },
  volleyball: { emoji: '🏐', label: 'Volleyball', c1: '#0284c7', c2: '#ffffff' },
  helmet: { emoji: '⛑️', label: 'Helmet', c1: '#1e40af', c2: '#2563eb' },
  gymball: { emoji: '⚽', label: 'Gym Ball', c1: '#7c3aed', c2: '#a855f7' },
  pushupbars: { emoji: '💪', label: 'Push-Up Bars', c1: '#374151', c2: '#4b5563' },
  handgrip: { emoji: '✊', label: 'Hand Grip', c1: '#64748b', c2: '#94a3b8' },
  sportbottle: { emoji: '🥤', label: 'Sports Bottle', c1: '#0ea5e9', c2: '#38bdf8' },
  book: { emoji: '📚', label: 'Book', c1: '#7c3aed', c2: '#8b5cf6' },
  notebook: { emoji: '📓', label: 'Notebook', c1: '#2563eb', c2: '#3b82f6' },
  pen: { emoji: '🖊️', label: 'Pen', c1: '#1e40af', c2: '#2563eb' },
  eraser: { emoji: '🧽', label: 'Eraser', c1: '#f472b6', c2: '#ec4899' },
  stickynotes: { emoji: '📝', label: 'Sticky Notes', c1: '#facc15', c2: '#fde047' },
  markers: { emoji: '🖍️', label: 'Markers', c1: '#dc2626', c2: '#f97316' },
  organizer: { emoji: '🗂️', label: 'Organizer', c1: '#78350f', c2: '#92400e' },
  calculator: { emoji: '🧮', label: 'Calculator', c1: '#374151', c2: '#4b5563' },
  file: { emoji: '📁', label: 'File Folder', c1: '#2563eb', c2: '#3b82f6' },
  whiteboard: { emoji: '📋', label: 'Whiteboard', c1: '#64748b', c2: '#94a3b8' }
}

function svgFor(key) {
  const m = META[key] || { emoji: '🛒', label: key, c1: '#2563eb', c2: '#4f46e5' }
  const label = m.label.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${m.c1}"/>
      <stop offset="100%" stop-color="${m.c2}"/>
    </linearGradient>
  </defs>
  <rect width="600" height="400" fill="url(#bg)"/>
  <circle cx="520" cy="70" r="90" fill="white" opacity="0.12"/>
  <circle cx="70" cy="330" r="70" fill="white" opacity="0.08"/>
  <text x="300" y="185" font-size="96" text-anchor="middle">${m.emoji}</text>
  <text x="300" y="295" fill="white" font-size="24" font-weight="700" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif">${label}</text>
  <text x="300" y="340" fill="white" font-size="14" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" opacity="0.85">SmartCart</text>
</svg>`
}

fs.mkdirSync(OUT, { recursive: true })
const keys = Object.keys(PRODUCT_IMAGES)
keys.forEach(key => {
  fs.writeFileSync(path.join(OUT, `${key}.svg`), svgFor(key))
})
console.log(`Generated ${keys.length} product type SVGs in frontend/public/products/types/`)
