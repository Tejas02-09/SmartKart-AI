/**
 * Enrich premium catalog entries with professional e-commerce fields.
 */
const { slugify } = require("../slugify");
const { buildComparePrices } = require("../../utils/comparePriceHelper");
const { resolveVerifiedForCatalog } = require("../../utils/verifiedImagePolicy");

function hash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = ((h << 5) - h) + str.charCodeAt(i);
  return Math.abs(h).toString(36).toUpperCase().slice(0, 6);
}

function skuFor(p) {
  const prefix = { Electronics: "EL", Fashion: "FA", "Home & Kitchen": "HK" }[p.category] || "SC";
  return `SC-${prefix}-${hash(p.brand + p.model)}`;
}

function ratingSeed(name) {
  const h = hash(name);
  const avg = 3.9 + (parseInt(h.slice(0, 2), 36) % 10) / 10;
  const count = 120 + (parseInt(h.slice(2, 5), 36) % 2800);
  return { ratingsAverage: Math.min(4.9, Math.round(avg * 10) / 10), ratingsCount: count };
}

function mrpFor(price) {
  const bump = 1.08 + (price % 17) / 100;
  return Math.round((price * bump) / 50) * 50 || Math.round(price * bump);
}

function buildDescription(p) {
  const lines = [
    `${p.brand} ${p.model} is engineered for shoppers who expect flagship-grade quality and verified authenticity on SmartCart.`,
    p.tagline,
    `Category: ${p.subcategory}. Every unit is quality-checked before dispatch with manufacturer-backed support in India.`
  ];
  return lines.join(" ");
}

function buildLongDescription(p) {
  const intro = buildDescription(p);
  const body = `${p.name} ships in secure retail packaging with all standard in-box accessories unless noted in specifications. SmartCart lists only genuine ${p.brand} inventory with transparent specs and hassle-free 7-day returns on eligible orders.`;
  const shipping = "Standard delivery in 3-5 business days. Free shipping on orders above ₹999. Express delivery available in select metros.";
  return `${intro}\n\n${body}\n\n${shipping}`;
}

function enrichPremium(raw) {
  const name = raw.name || `${raw.brand} ${raw.model}`.trim();
  const imgKey = raw.imgKey || slugify(`${raw.brand} ${raw.model}`);
  const slug = slugify(name);
  const mrp = mrpFor(raw.price);
  const discount = Math.max(0, Math.round((1 - raw.price / mrp) * 100));
  const ratings = ratingSeed(name);
  const purpose = derivePurpose(raw);
  const keywords = deriveKeywords(raw);
  const searchAliases = deriveSearchAliases(raw, purpose);
  const synonyms = deriveSynonyms(raw);
  const useCases = deriveUseCases(raw, purpose);
  const imageData = resolveVerifiedForCatalog({
    imgKey,
    brand: raw.brand,
    model: raw.model,
    subcategory: raw.subcategory,
    name
  });

  const specifications = {
    Brand: raw.brand,
    Model: raw.model,
    Category: raw.subcategory,
    SKU: skuFor(raw),
    Warranty: raw.warranty || defaultWarranty(raw),
    "Delivery Time": raw.deliveryTime || "3-5 business days",
    ...raw.specs
  };

  const highlights = [
    ...(raw.features || []).slice(0, 4),
    `Genuine ${raw.brand} — SmartCart verified listing`,
    "Secure packaging & quality check before dispatch"
  ].slice(0, 6);

  return {
    name,
    brand: raw.brand,
    model: raw.model,
    subcategory: raw.subcategory,
    category: raw.category,
    price: raw.price,
    stock: raw.stock,
    imgKey,
    slug,
    tagline: raw.tagline,
    tags: [...new Set((raw.tags || []).map((t) => String(t).toLowerCase()))],
    keywords,
    searchAliases,
    synonyms,
    useCases,
    purpose,
    features: raw.features || [],
    specifications,
    description: buildDescription(raw),
    shortDescription: buildDescription(raw),
    longDescription: buildLongDescription({ ...raw, name }),
    highlights,
    productImages: imageData.productImages,
    images: imageData.images,
    imageVerified: imageData.imageVerified,
    seoMetadata: buildSeoMetadata({ ...raw, imgKey, imageVerified: imageData.imageVerified }, name, slug),
    mrp,
    discount,
    deliveryTime: raw.deliveryTime || "3-5 business days",
    warranty: raw.warranty || defaultWarranty(raw),
    sku: skuFor(raw),
    rating: ratings.ratingsAverage,
    reviewsCount: ratings.ratingsCount,
    ...ratings,
    comparePrices: buildComparePrices(raw.price, name),
    status: "Approved",
    isCatalog: true
  };
}

function defaultWarranty(p) {
  if (p.category === "Electronics") return "1 Year Manufacturer Warranty";
  if (p.category === "Fashion") return "30-Day SmartCart Quality Guarantee";
  return "1 Year Standard Warranty";
}

const PURPOSE_MAP = {
  Smartphones: ["Communication", "Photography", "Productivity"],
  Laptops: ["Programming", "Office", "Creative Work", "Gaming"],
  Tablets: ["Entertainment", "Reading", "Productivity"],
  "Smart Watches": ["Fitness", "Health Tracking", "Notifications"],
  Headphones: ["Music", "Travel", "Office"],
  Earbuds: ["Music", "Commute", "Calls"],
  Speakers: ["Music", "Home Audio", "Party"],
  Cameras: ["Photography", "Vlogging", "Travel"],
  Televisions: ["Entertainment", "Gaming", "Home Cinema"],
  Monitors: ["Programming", "Gaming", "Design", "Office"],
  "Gaming Consoles": ["Gaming", "Entertainment"],
  Keyboards: ["Programming", "Gaming", "Office"],
  Mouse: ["Programming", "Gaming", "Office"],
  "Storage Devices": ["Backup", "Gaming", "Creative Work"],
  Printers: ["Office", "Home", "Student"],
  "Running Shoes": ["Running", "Training", "Marathon"],
  "Casual Shoes": ["Everyday", "Walking", "Casual"],
  Clothing: ["Everyday", "Office", "Casual"],
  Backpacks: ["Travel", "School", "Commute"],
  Handbags: ["Everyday", "Office", "Travel"],
  "Home Appliances": ["Home", "Kitchen", "Cleaning"],
  "Kitchen Appliances": ["Cooking", "Home", "Meal Prep"],
  Accessories: ["Productivity", "Travel", "Everyday"]
};

function derivePurpose(p) {
  const base = PURPOSE_MAP[p.subcategory] || ["Everyday"];
  const extra = [];
  const tagStr = (p.tags || []).join(" ").toLowerCase();
  if (/gaming|rtx|rog|legion|fps/.test(tagStr)) extra.push("Gaming");
  if (/programming|developer|coding|macbook pro|thinkpad/.test(tagStr)) extra.push("Programming");
  if (/running|marathon|training/.test(tagStr)) extra.push("Running");
  if (/camera|photo|48mp|vlog/.test(tagStr)) extra.push("Photography");
  return [...new Set([...base, ...extra])].slice(0, 6);
}

function deriveKeywords(p) {
  const parts = [
    p.brand,
    p.model,
    p.subcategory,
    ...(p.tags || []),
    ...(derivePurpose(p))
  ];
  return [...new Set(parts.map((x) => String(x).toLowerCase().trim()).filter(Boolean))].slice(0, 20);
}

const ALIAS_MAP = {
  Smartphones: ["mobile phone", "cell phone", "android phone", "5g phone"],
  Laptops: ["notebook", "ultrabook", "programming laptop", "student laptop", "gaming laptop"],
  "Smart Watches": ["smartwatch", "fitness watch", "wearable"],
  Headphones: ["over ear headphones", "wireless headphones", "noise cancelling headphones"],
  Earbuds: ["wireless earbuds", "tws", "bluetooth earbuds", "in ear headphones"],
  Cameras: ["dslr", "mirrorless camera", "digital camera"],
  Televisions: ["smart tv", "4k tv", "oled tv"],
  Monitors: ["computer monitor", "gaming monitor", "display screen"],
  "Running Shoes": ["running sneakers", "jogging shoes", "marathon shoes"],
  "Casual Shoes": ["sneakers", "casual sneakers", "everyday shoes"],
  Clothing: ["apparel", "wear", "outfit"],
  Backpacks: ["backpack", "rucksack", "daypack"],
  "Home Appliances": ["home appliance", "household appliance"],
  Accessories: ["computer accessory", "tech accessory", "peripheral"]
};

function deriveSearchAliases(p, purpose) {
  const base = ALIAS_MAP[p.subcategory] || [];
  const brandModel = [`${p.brand} ${p.model}`.toLowerCase(), `${p.brand} ${p.subcategory}`.toLowerCase()];
  const purposeAliases = (purpose || []).map((x) => `${x.toLowerCase()} ${p.subcategory.toLowerCase()}`);
  return [...new Set([...base, ...brandModel, ...purposeAliases])].slice(0, 12);
}

function deriveSynonyms(p) {
  const syns = [p.brand, p.model, p.subcategory, ...(p.tags || []).slice(0, 4)];
  if (/iphone|galaxy|pixel/i.test(p.model)) syns.push("flagship phone", "smartphone");
  if (/macbook|thinkpad|legion/i.test(p.model)) syns.push("laptop computer");
  if (/air max|revolution|stan smith/i.test(p.model)) syns.push("sneakers", "trainers");
  return [...new Set(syns.map((x) => String(x).toLowerCase().trim()).filter(Boolean))].slice(0, 10);
}

function deriveUseCases(p, purpose) {
  const cases = [...(purpose || [])];
  const tagStr = (p.tags || []).join(" ").toLowerCase();
  if (/gaming|rtx|rog/.test(tagStr)) cases.push("Competitive gaming", "Esports setup");
  if (/programming|developer|macbook|thinkpad/.test(tagStr)) cases.push("Software development", "Remote work");
  if (/running|marathon/.test(tagStr)) cases.push("Daily jogging", "Half marathon training");
  if (/camera|photo|48mp/.test(tagStr)) cases.push("Travel photography", "Social media content");
  if (/anc|noise cancel/.test(tagStr)) cases.push("Commuting", "Open office focus");
  return [...new Set(cases)].slice(0, 6);
}

function buildSeoMetadata(p, name, slug) {
  const canonical = `/products/${slug}`;
  const title = `${name} — Buy Online | SmartCart`;
  const description = (p.tagline || p.description || name).slice(0, 160);
  const metaKeywords = deriveKeywords(p);
  const ogImage = p.imgKey && p.imageVerified !== false
    ? `/products/photos/${p.imgKey}-1.jpg`
    : "/products/photos/image-coming-soon.svg";
  return {
    title,
    description,
    metaKeywords,
    canonicalUrl: canonical,
    slug,
    openGraph: { title, description, image: ogImage, type: "product" },
    twitterCard: { card: "summary_large_image", title, description, image: ogImage },
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Product",
      name,
      brand: p.brand,
      sku: skuFor(p),
      description
    }
  };
}

module.exports = { enrichPremium, skuFor };
