/**
 * Branded product card SVG when no photo is found online.
 */
const CATEGORY_COLORS = {
  Electronics: { bg: '#eff6ff', accent: '#2563eb', text: '#1e3a8a' },
  Fashion: { bg: '#fff1f2', accent: '#e11d48', text: '#881337' },
  'Home & Kitchen': { bg: '#ecfdf5', accent: '#059669', text: '#064e3b' },
  'Sports & Fitness': { bg: '#fff7ed', accent: '#ea580c', text: '#7c2d12' },
  'Books & Stationery': { bg: '#f5f3ff', accent: '#7c3aed', text: '#4c1d95' }
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function wrap(text, max = 22) {
  const words = text.split(' ')
  const lines = []
  let line = ''
  for (const w of words) {
    const next = line ? `${line} ${w}` : w
    if (next.length > max && line) { lines.push(line); line = w }
    else line = next
  }
  if (line) lines.push(line)
  return lines.slice(0, 3)
}

function productCardSvg(p) {
  const c = CATEGORY_COLORS[p.category] || CATEGORY_COLORS.Electronics
  const nameLines = wrap(p.name)
  const nameSvg = nameLines.map((l, i) =>
    `<tspan x="300" dy="${i === 0 ? 0 : 28}">${esc(l)}</tspan>`
  ).join('')
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c.bg}"/>
      <stop offset="100%" stop-color="#ffffff"/>
    </linearGradient>
  </defs>
  <rect width="600" height="600" fill="url(#g)"/>
  <rect x="40" y="40" width="520" height="520" rx="24" fill="#fff" stroke="${c.accent}" stroke-width="3"/>
  <text x="300" y="200" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="42" font-weight="700" fill="${c.accent}">${esc(p.brand)}</text>
  <text x="300" y="280" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="26" fill="${c.text}">${nameSvg}</text>
  <rect x="200" y="380" width="200" height="4" fill="${c.accent}" opacity="0.5"/>
  <text x="300" y="430" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="18" fill="#64748b">SmartCart</text>
</svg>`
}

module.exports = { productCardSvg }
