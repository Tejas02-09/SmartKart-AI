/**
 * Product-specific e-commerce copy and specifications for the 100-item catalog.
 */
const { slugify } = require("./slugify");

function sku(category, name) {
  const prefix = { Electronics: "ELE", Fashion: "FAS", "Home & Kitchen": "HK", "Sports & Fitness": "SPT", "Books & Stationery": "BK" }[category] || "GEN";
  let h = 0;
  for (let i = 0; i < name.length; i++) h = ((h << 5) - h) + name.charCodeAt(i);
  return `SC-${prefix}-${Math.abs(h).toString(36).toUpperCase().slice(0, 6)}`;
}

function buildSpecs(p) {
  const n = p.name.toLowerCase();
  const base = { Brand: p.brand, Model: p.name, Category: p.category, "SmartCart SKU": sku(p.category, p.name) };

  if (p.category === "Electronics") {
    if (n.includes("iphone 15")) return { ...base, display: "6.1-inch Super Retina XDR OLED", processor: "Apple A16 Bionic", storage: "128 GB", camera: "48 MP Dual Camera System", battery: "Up to 20 hours video playback", os: "iOS 18", connectivity: "5G, USB-C, Wi‑Fi 6E" };
    if (n.includes("macbook air m2")) return { ...base, chip: "Apple M2", display: "13.6-inch Liquid Retina", memory: "8 GB unified memory", storage: "256 GB SSD", battery: "Up to 18 hours", weight: "1.24 kg", ports: "MagSafe 3, 2× Thunderbolt" };
    if (n.includes("airpods pro")) return { ...base, driver: "Custom high-excursion Apple driver", anc: "Active Noise Cancellation", battery: "Up to 6 hours (30 hours with case)", charging: "MagSafe, Qi wireless, USB-C", waterResistance: "IP54", codec: "AAC, Adaptive Audio" };
    if (n.includes("ipad 10")) return { ...base, display: "10.9-inch Liquid Retina", chip: "Apple A14 Bionic", storage: "64 GB / 256 GB", camera: "12 MP Wide", connectivity: "USB-C, Wi‑Fi 6", battery: "Up to 10 hours" };
    if (n.includes("watch series 9")) return { ...base, display: "Always-On Retina LTPO OLED", chip: "Apple S9 SiP", storage: "64 GB", sensors: "ECG, Blood Oxygen, Temperature", waterResistance: "50m WR", battery: "Up to 18 hours" };
    if (n.includes("galaxy s24")) return { ...base, display: "6.2-inch Dynamic AMOLED 2X", processor: "Snapdragon 8 Gen 3", ram: "8 GB", storage: "256 GB", camera: "50 MP Triple Camera", battery: "4000 mAh", os: "Android 14" };
    if (n.includes("galaxy buds2 pro")) return { ...base, driver: "10 mm woofer + 5.3 mm tweeter", anc: "Intelligent ANC", battery: "Up to 5 hours (18 hours with case)", waterResistance: "IPX7", codec: "Samsung Seamless Codec HiFi" };
    if (n.includes("crystal 4k tv")) return { ...base, screen: "55-inch Crystal UHD 4K", resolution: "3840 × 2160", hdr: "HDR10+", smartPlatform: "Tizen OS", refreshRate: "60 Hz", connectivity: "3× HDMI, USB, Wi‑Fi" };
    if (n.includes("wh-1000xm5")) return { ...base, driver: "30 mm dynamic", anc: "Industry-leading noise cancellation", battery: "Up to 30 hours", codec: "LDAC, AAC, SBC", weight: "250 g", connectivity: "Bluetooth 5.2, multipoint" };
    if (n.includes("ilce-6400") || n.includes("alpha")) return { ...base, sensor: "24.2 MP APS-C CMOS", video: "4K 30fps", autofocus: "425 phase-detection points", iso: "100–32000", mount: "Sony E-mount", weight: "403 g (body)" };
    if (n.includes("quietcomfort earbuds")) return { ...base, driver: "Custom-designed 9.3 mm", anc: "CustomTune ANC", battery: "Up to 6 hours (24 hours with case)", waterResistance: "IPX4", codec: "AAC, SBC" };
    if (n.includes("flip 6")) return { ...base, output: "30 W RMS", battery: "Up to 12 hours", waterResistance: "IP67", connectivity: "Bluetooth 5.3", charging: "USB-C" };
    if (n.includes("inspiron 15")) return { ...base, processor: "Intel Core i5 (13th Gen)", ram: "16 GB DDR4", storage: "512 GB SSD", display: "15.6-inch FHD", graphics: "Intel Iris Xe", os: "Windows 11 Home" };
    if (n.includes("mx master 3s")) return { ...base, sensor: "8000 DPI Darkfield", buttons: "7 programmable", battery: "Up to 70 days", connectivity: "Bluetooth, Logi Bolt USB", weight: "141 g" };
    if (n.includes("eos 1500d")) return { ...base, sensor: "24.1 MP APS-C CMOS", lens: "EF-S 18-55 mm kit lens", iso: "100–6400", video: "Full HD 30fps", screen: "3-inch LCD", weight: "475 g (body)" };
    if (n.includes("pixel buds pro")) return { ...base, driver: "11 mm dynamic", anc: "Active Noise Cancellation", battery: "Up to 11 hours (31 hours with case)", waterResistance: "IPX4", assistant: "Google Assistant built-in" };
    if (n.includes("forerunner 55")) return { ...base, display: "1.04-inch MIP", gps: "Built-in GPS", battery: "Up to 2 weeks (smartwatch mode)", waterRating: "5 ATM", metrics: "Pace, distance, heart rate, VO2 max" };
    if (n.includes("powercore 20000")) return { ...base, capacity: "20000 mAh", output: "22.5 W USB-A + USB-C", input: "USB-C 18 W", ports: "2 output ports", flightSafe: "Yes (under 27000 mAh limit)" };
    if (n.includes("ultrafine")) return { ...base, screen: "27-inch 4K UHD IPS", resolution: "3840 × 2160", color: "99% P3 wide color", connectivity: "USB-C 85 W PD, HDMI", brightness: "500 nits" };
    if (n.includes("blackwidow v4")) return { ...base, switches: "Razer Green mechanical", lighting: "Per-key Chroma RGB", layout: "Full-size 104 keys", pollingRate: "8000 Hz", connectivity: "USB wired" };
    return { ...base, warranty: "1 Year Manufacturer Warranty", "Country of Origin": "Imported / India", "Box Contents": "Main unit, cable, documentation" };
  }

  if (p.category === "Fashion") {
    const mat = n.includes("jeans") ? "Denim cotton blend" : n.includes("leather") ? "Genuine leather" : n.includes("silk") ? "Pure silk" : n.includes("cotton") ? "Cotton" : "Premium quality fabric";
    return { ...base, material: mat, fit: n.includes("slim") ? "Slim fit" : n.includes("regular") ? "Regular fit" : "Standard fit", care: "Follow garment care label", origin: "Imported / India", sizeGuide: "Standard Indian sizing" };
  }

  if (p.category === "Home & Kitchen") {
    if (n.includes("kettle")) return { ...base, capacity: "1.7 L", material: "Stainless steel", power: "1500 W", features: "Auto shut-off, boil-dry protection" };
    if (n.includes("pressure cooker")) return { ...base, capacity: n.includes("3l") ? "3 L" : "5 L", material: "Stainless steel", base: "Induction compatible", safety: "Pressure lock, safety valve" };
    if (n.includes("air fryer")) return { ...base, capacity: "4.1 L", technology: "Rapid Air", power: "1400 W", temperature: "80–200 °C" };
    if (n.includes("purifier")) return { ...base, purification: "RO + UV + MTDS", storage: "7–8 L", stages: "Multi-stage filtration", power: "Domestic 230 V" };
    if (n.includes("mattress")) return { ...base, thickness: "6 inch", type: "Dual comfort (firm + soft sides)", warranty: "10 years", size: "Queen / King variants" };
    return { ...base, material: "Food-grade / BIS certified where applicable", warranty: "1 Year standard warranty", usage: "Daily household use" };
  }

  if (p.category === "Sports & Fitness") {
    if (n.includes("football") || n.includes("basketball")) return { ...base, size: n.includes("basketball") ? "Size 7" : "Size 5", material: "Composite / TPU cover", use: "Training and match play" };
    if (n.includes("yoga mat")) return { ...base, thickness: n.includes("8mm") ? "8 mm" : "5 mm", material: "PVC / TPE foam", features: "Non-slip, carrying strap" };
    if (n.includes("badminton")) return { ...base, frame: "Aluminium / graphite blend", weight: "U (95–99 g)", includes: "Full cover" };
    if (n.includes("bike")) return { ...base, speeds: "21-speed", brakes: "V-brakes", wheelSize: "27.5 inch", frame: "Steel hardtail" };
    if (n.includes("dumbbell")) return { ...base, weight: "10 kg adjustable", material: "Steel plates", type: "SelectTech adjustable system" };
    return { ...base, idealFor: "Training, sports, fitness", material: "Sports-grade durable construction", warranty: "6 Months manufacturing warranty" };
  }

  if (p.category === "Books & Stationery") {
    if (n.includes("calculator")) return { ...base, display: n.includes("fx-991") ? "Natural textbook display" : "12-digit LCD", power: "Solar + battery backup", functions: n.includes("fx-991") ? "552 functions" : "Tax, GT, memory" };
    if (n.includes("dictionary")) return { ...base, edition: "10th Edition", entries: "185,000+ words", language: "English", format: "Hardcover / Paperback" };
    if (n.includes("notebook") || n.includes("moleskine")) return { ...base, size: "A5", pages: "192 ruled pages", cover: "Hard / soft cover", binding: "Thread-bound / spiral" };
    if (n.includes("pen") || n.includes("pencil")) return { ...base, tip: n.includes("0.5") ? "0.5 mm" : "Medium / fine point", ink: n.includes("erasable") ? "Thermo-sensitive erasable" : "Standard ink", packSize: p.name.match(/pack of (\d+)/i)?.[1] || "Single / multi-pack" };
    return { ...base, language: "English", format: n.includes("book") || n.includes("habits") || n.includes("money") || n.includes("code") || n.includes("economy") ? "Paperback / Hardcover" : "Retail pack", publisher: p.brand };
  }

  return base;
}

function buildHighlights(p) {
  const tag = p.tagline || "";
  const tagParts = tag.split(/[,;]/).map((s) => s.trim()).filter(Boolean);
  const productSpecific = tagParts.slice(0, 4);
  const trust = [
    `100% authentic ${p.brand} product`,
    "SmartCart quality verification before dispatch",
    "7-day easy returns on eligible orders"
  ];
  return [...productSpecific, ...trust].slice(0, 6);
}

function buildDescription(p) {
  const tag = p.tagline ? ` ${p.tagline}` : "";
  return `${p.brand} ${p.name} — a premium ${p.category.toLowerCase()} listing on SmartCart.${tag}`.trim();
}

function buildLongDescription(p) {
  const specs = buildSpecs(p);
  const specLines = Object.entries(specs)
    .filter(([k]) => !["SmartCart SKU", "Category"].includes(k))
    .slice(0, 5)
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");

  return `${p.brand} ${p.name} is a verified catalog product in SmartCart's ${p.category} collection.

${buildDescription(p)}

Key specifications:
${specLines}

Every SmartCart order includes secure packaging, invoice, and manufacturer warranty where applicable. Free standard delivery on orders above ₹999 across most serviceable pin codes in India.`;
}

function getCuratedDetails(product) {
  return {
    description: buildDescription(product),
    longDescription: buildLongDescription(product),
    highlights: buildHighlights(product),
    specifications: buildSpecs(product)
  };
}

function imgKeyFor(product) {
  return product.imgKey || slugify(`${product.brand} ${product.name}`);
}

module.exports = { getCuratedDetails, buildSpecs, buildHighlights, imgKeyFor, sku };
