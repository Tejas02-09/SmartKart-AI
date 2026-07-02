const fs = require("fs");
const path = require("path");

const OUT = path.join(__dirname, "../frontend/public/products/illustrations");
const SUBS = {
  Smartphones: "#2563eb",
  Laptops: "#4f46e5",
  Tablets: "#0891b2",
  "Smart Watches": "#0d9488",
  Headphones: "#7c3aed",
  Earbuds: "#9333ea",
  Speakers: "#dc2626",
  Cameras: "#475569",
  Televisions: "#1d4ed8",
  "Gaming Consoles": "#be123c",
  Monitors: "#0284c7",
  Keyboards: "#6366f1",
  Mouse: "#64748b",
  "Storage Devices": "#059669",
  Printers: "#334155",
  "Running Shoes": "#ea580c",
  "Casual Shoes": "#db2777",
  Clothing: "#e11d48",
  Backpacks: "#ca8a04",
  Handbags: "#c026d3",
  "Home Appliances": "#16a34a",
  "Kitchen Appliances": "#15803d"
};

const SHAPES = {
  Smartphones: '<rect x="62" y="28" width="76" height="124" rx="14" fill="#fff" opacity=".95"/><rect x="70" y="40" width="60" height="96" rx="4" fill="#fff" opacity=".35"/>',
  Laptops: '<rect x="40" y="58" width="120" height="72" rx="8" fill="#fff" opacity=".95"/><rect x="30" y="118" width="140" height="12" rx="4" fill="#fff" opacity=".8"/>',
  Tablets: '<rect x="52" y="34" width="96" height="118" rx="12" fill="#fff" opacity=".95"/>',
  "Smart Watches": '<circle cx="100" cy="90" r="42" fill="#fff" opacity=".95"/><rect x="88" y="30" width="24" height="24" rx="4" fill="#fff" opacity=".7"/><rect x="88" y="126" width="24" height="24" rx="4" fill="#fff" opacity=".7"/>',
  Headphones: '<path d="M55 95c0-28 20-48 45-48s45 20 45 48v28H55V95z" fill="#fff" opacity=".95"/><rect x="45" y="95" width="22" height="38" rx="8" fill="#fff"/><rect x="133" y="95" width="22" height="38" rx="8" fill="#fff"/>',
  Earbuds: '<circle cx="72" cy="95" r="18" fill="#fff" opacity=".95"/><circle cx="128" cy="95" r="18" fill="#fff" opacity=".95"/>',
  Speakers: '<rect x="58" y="48" width="84" height="84" rx="18" fill="#fff" opacity=".95"/><circle cx="100" cy="90" r="22" fill="#fff" opacity=".35"/>',
  Cameras: '<rect x="48" y="58" width="104" height="72" rx="10" fill="#fff" opacity=".95"/><circle cx="100" cy="94" r="24" fill="#fff" opacity=".35"/><rect x="78" y="48" width="28" height="14" rx="4" fill="#fff" opacity=".8"/>',
  Televisions: '<rect x="36" y="44" width="128" height="78" rx="8" fill="#fff" opacity=".95"/><rect x="88" y="122" width="24" height="10" fill="#fff" opacity=".8"/>',
  "Gaming Consoles": '<rect x="44" y="62" width="112" height="56" rx="14" fill="#fff" opacity=".95"/><circle cx="72" cy="90" r="8" fill="#fff" opacity=".45"/><circle cx="128" cy="90" r="8" fill="#fff" opacity=".45"/>',
  Monitors: '<rect x="38" y="40" width="124" height="78" rx="8" fill="#fff" opacity=".95"/><rect x="88" y="118" width="24" height="14" rx="3" fill="#fff" opacity=".8"/>',
  Keyboards: '<rect x="34" y="72" width="132" height="48" rx="8" fill="#fff" opacity=".95"/>',
  Mouse: '<ellipse cx="100" cy="96" rx="34" ry="48" fill="#fff" opacity=".95"/>',
  "Storage Devices": '<rect x="52" y="54" width="96" height="72" rx="10" fill="#fff" opacity=".95"/>',
  Printers: '<rect x="52" y="70" width="96" height="52" rx="8" fill="#fff" opacity=".95"/><rect x="64" y="48" width="72" height="28" rx="6" fill="#fff" opacity=".85"/>',
  "Running Shoes": '<path d="M42 108c8-36 28-52 58-52s50 16 58 52H42z" fill="#fff" opacity=".95"/>',
  "Casual Shoes": '<path d="M42 108c8-36 28-52 58-52s50 16 58 52H42z" fill="#fff" opacity=".95"/>',
  Clothing: '<path d="M72 44l-18 18v78h92V62L128 44l-28 20L72 44z" fill="#fff" opacity=".95"/>',
  Backpacks: '<rect x="56" y="58" width="88" height="72" rx="10" fill="#fff" opacity=".95"/><path d="M76 58c0-14 10-22 24-22s24 8 24 22" stroke="#fff" stroke-width="8" fill="none" opacity=".8"/>',
  Handbags: '<rect x="62" y="68" width="76" height="58" rx="10" fill="#fff" opacity=".95"/><path d="M82 68c0-16 12-24 36-24s36 8 36 24" stroke="#fff" stroke-width="7" fill="none" opacity=".85"/>',
  "Home Appliances": '<rect x="48" y="50" width="104" height="80" rx="12" fill="#fff" opacity=".95"/><circle cx="100" cy="90" r="18" fill="#fff" opacity=".35"/>',
  "Kitchen Appliances": '<ellipse cx="100" cy="96" rx="52" ry="40" fill="#fff" opacity=".95"/>'
};

function slug(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

fs.mkdirSync(OUT, { recursive: true });
for (const [sub, color] of Object.entries(SUBS)) {
  const shape = SHAPES[sub] || SHAPES.Smartphones;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 160"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${color}" stop-opacity="0.2"/><stop offset="100%" stop-color="${color}" stop-opacity="0.5"/></linearGradient></defs><rect width="200" height="160" fill="url(#g)" rx="12"/>${shape}</svg>`;
  fs.writeFileSync(path.join(OUT, `${slug(sub)}.svg`), svg);
}
console.log(`Created ${Object.keys(SUBS).length} subcategory illustrations in ${OUT}`);
