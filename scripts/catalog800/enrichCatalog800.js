/**
 * Enrich catalog800 products with SEO, AI metadata, keywords — no images.
 */
const crypto = require("crypto");
const { buildSeoMetadata } = require("../../utils/prepareProductData");
const { enrichPremium } = require("../premiumCatalog150/enrichPremium");
const { getSchema } = require("../../utils/productSpecSchemas");

const SELLER_MAP = {
  Electronics: "TechZone Store",
  Fashion: "StyleHub Fashion",
  "Home & Kitchen": "HomeMart India",
  "Beauty & Personal Care": "StyleHub Beauty",
  "Sports & Fitness": "FitPro Sports",
  Grocery: "HomeMart Grocery"
};

const AUDIENCE_MAP = {
  Electronics: ["Tech enthusiasts", "Professionals", "Students", "Gamers"],
  Fashion: ["Men", "Women", "Teens", "Professionals"],
  "Home & Kitchen": ["Homeowners", "Families", "New homeowners"],
  "Beauty & Personal Care": ["Men", "Women", "Teens", "Self-care focused"],
  "Sports & Fitness": ["Athletes", "Fitness enthusiasts", "Beginners", "Outdoor lovers"],
  Grocery: ["Families", "Households", "Budget shoppers", "Daily essentials"]
};

const SKU_PREFIX = {
  Electronics: "EL",
  Fashion: "FA",
  "Home & Kitchen": "HK",
  "Beauty & Personal Care": "BT",
  "Sports & Fitness": "SP",
  Grocery: "GR"
};

const SPEC_DEFAULTS = {
  Smartphones: { Display: "See manufacturer specs", Processor: "See manufacturer specs", RAM: "See manufacturer specs", Storage: "See manufacturer specs", Camera: "See manufacturer specs", Battery: "See manufacturer specs", OS: "See manufacturer specs", Connectivity: "Wi-Fi, Bluetooth" },
  "Smart Watches": { Sensors: "Heart rate, SpO2, accelerometer", "Water Resistance": "IP68 or equivalent" },
  Headphones: { "Noise Cancellation": "Active or passive as specified" },
  Earbuds: { "Noise Cancellation": "Active or passive as specified", "Water Resistance": "IPX4 or higher" },
  Speakers: { "Water Resistance": "See manufacturer rating" },
  Cameras: { Resolution: "See sensor specs", "Lens Mount": "Kit lens included", "ISO Range": "100-25600" },
  Televisions: { "Panel Type": "LED/OLED as specified", HDR: "HDR10 or Dolby Vision" },
  "Gaming Consoles": { Processor: "Custom console processor", Media: "Digital and physical media support" },
  Accessories: { Connectivity: "USB/Bluetooth/Wi-Fi", Compatibility: "Universal", Material: "Durable composite", Weight: "See specifications" },
  Handbags: { Closure: "Zip or magnetic flap", Strap: "Adjustable shoulder strap" },
  Backpacks: { Compartments: "Main + organizer pockets", Weight: "See specifications" },
  Clothing: { Care: "Machine wash as per label", Sizes: "S-XXL" },
  "Home Appliances": { Power: "Standard AC", Safety: "ISI certified", Material: "Premium grade" },
  "Kitchen Appliances": { Power: "Standard AC", Safety: "ISI certified", Material: "Food-grade" },
  Kitchen: { "Heat Resistance": "High heat safe", Care: "Hand wash or dishwasher safe" },
  Skincare: { "Skin Type": "All skin types", Type: "Daily care", "Key Ingredient": "See product label" },
  "Hair Care": { "Hair Type": "All hair types", Type: "Daily care", "Key Ingredient": "See product label" },
  Makeup: { Finish: "Natural", Coverage: "Medium", "Skin Type": "All skin types" },
  "Personal Care": { Type: "Daily hygiene", "Key Benefit": "See product label" },
  Sportswear: { Care: "Machine wash cold", Sizes: "S-XXL" },
  "Fitness Equipment": { Use: "Home and gym fitness", Weight: "See specifications" },
  Staples: { Origin: "India", "Shelf Life": "See pack date" },
  Snacks: { Flavour: "As labelled", Vegetarian: "Yes" },
  Dairy: { "Fat Content": "As labelled", Storage: "Refrigerate" },
  Beverages: { Flavour: "As labelled", Packaging: "Tetra pack or bottle" }
};

function skuFor800(p) {
  const prefix = SKU_PREFIX[p.category] || "SC";
  const digest = crypto.createHash("md5").update(`${p.brand}|${p.model}|${p.subcategory}`).digest("hex").slice(0, 10).toUpperCase();
  return `SC-${prefix}-${digest}`;
}

function normalizeSpecifications(raw) {
  const specs = { ...(raw.specs || {}) };
  const sub = raw.subcategory;
  if (sub === "Televisions" && specs.Panel && !specs["Panel Type"]) specs["Panel Type"] = specs.Panel;
  if (sub === "Cameras" && specs.Sensor && !specs.Resolution) specs.Resolution = specs.Sensor;
  if (sub === "Headphones" && specs.ANC && !specs["Noise Cancellation"]) specs["Noise Cancellation"] = specs.ANC;
  if (sub === "Earbuds" && specs.ANC && !specs["Noise Cancellation"]) specs["Noise Cancellation"] = specs.ANC;
  if (sub === "Earbuds" && specs.Water && !specs["Water Resistance"]) specs["Water Resistance"] = specs.Water;
  if (sub === "Speakers" && specs.Water && !specs["Water Resistance"]) specs["Water Resistance"] = specs.Water;
  if (sub === "Gaming Consoles" && specs.Controller && !specs.Media) specs.Media = "Physical and digital games";
  const schema = getSchema(sub);
  const defaults = SPEC_DEFAULTS[sub] || {};
  if (schema) {
    for (const key of schema.required) {
      if (specs[key] == null || String(specs[key]).trim() === "") specs[key] = defaults[key] || "See manufacturer specifications";
    }
  }
  return specs;
}

function deriveTargetAudience(p) {
  const base = AUDIENCE_MAP[p.category] || ["General shoppers"];
  const extra = [];
  const tagStr = (p.tags || []).join(" ").toLowerCase();
  if (/gaming|rtx|rog/.test(tagStr)) extra.push("Gamers");
  if (/student|budget/.test(tagStr)) extra.push("Students");
  if (/professional|office|formal/.test(tagStr)) extra.push("Working professionals");
  if (/running|marathon|fitness/.test(tagStr)) extra.push("Runners");
  if (/baby|kids|family/.test(tagStr)) extra.push("Parents");
  return [...new Set([...base.slice(0, 2), ...extra])].slice(0, 5);
}

function buildAiMetadata(p) {
  return {
    productType: p.subcategory,
    category: p.category,
    primaryUse: (p.purpose || [])[0] || "Everyday",
    searchIntents: (p.searchAliases || []).slice(0, 5),
    comparisonGroup: `${p.brand} ${p.subcategory}`,
    semanticTags: (p.tags || []).slice(0, 8),
    priceSegment: p.price >= 50000 ? "premium" : p.price >= 10000 ? "mid-range" : "budget",
    enrichedAt: new Date().toISOString(),
    confidence: "verified-catalog"
  };
}

function defaultWarranty(p) {
  if (p.category === "Electronics") return "1 Year Manufacturer Warranty";
  if (p.category === "Fashion") return "30-Day SmartCart Quality Guarantee";
  if (p.category === "Grocery") return "Best Before Date Printed on Pack";
  if (p.category === "Beauty & Personal Care") return "Manufacturer Seal Intact Guarantee";
  if (p.category === "Sports & Fitness") return "6 Months SmartCart Sports Guarantee";
  return "1 Year Standard Warranty";
}

function enrichCatalog800(raw) {
  const normalized = { ...raw, specs: normalizeSpecifications(raw) };
  const enriched = enrichPremium({ ...normalized, warranty: raw.warranty || defaultWarranty(raw) });
  const sku = skuFor800(raw);
  const availability = enriched.stock > 0 ? "In Stock" : "Out of Stock";
  enriched.sku = sku;
  enriched.specifications = { ...enriched.specifications, SKU: sku, Warranty: enriched.warranty };
  enriched.images = [];
  enriched.productImages = [];
  enriched.imageVerified = false;
  enriched.availability = availability;
  enriched.seller = SELLER_MAP[raw.category] || "SmartCart Official";
  enriched.targetAudience = deriveTargetAudience(enriched);
  enriched.aiMetadata = buildAiMetadata(enriched);
  enriched.seoMetadata = buildSeoMetadata({ ...enriched, imageVerified: false, sku }, raw.category);
  return enriched;
}

module.exports = { enrichCatalog800, skuFor800, buildAiMetadata, deriveTargetAudience, normalizeSpecifications };