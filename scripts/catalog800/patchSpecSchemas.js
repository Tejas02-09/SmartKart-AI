/**
 * Rewrite productSpecSchemas.js as UTF-8 with Beauty/Sports/Grocery schemas.
 */
const fs = require("fs");
const path = require("path");
const specPath = path.join(__dirname, "../../utils/productSpecSchemas.js");
const spec = require(specPath);

const EXTRA_SCHEMAS = {
  Skincare: { required: ["Volume", "Skin Type", "Type", "Key Ingredient"], optional: ["SPF", "Texture"] },
  "Hair Care": { required: ["Volume", "Hair Type", "Type", "Key Ingredient"], optional: ["Sulphate Free"] },
  Makeup: { required: ["Volume", "Finish", "Coverage", "Skin Type"], optional: ["SPF", "Shade"] },
  "Personal Care": { required: ["Weight", "Type", "Key Benefit"], optional: ["Volume"] },
  Sportswear: { required: ["Material", "Fit", "Care", "Sizes"], optional: ["Weight"] },
  "Fitness Equipment": { required: ["Material", "Weight", "Use"], optional: ["Dimensions"] },
  Staples: { required: ["Weight", "Type", "Origin", "Shelf Life"], optional: ["Protein"] },
  Snacks: { required: ["Weight", "Type", "Flavour", "Vegetarian"], optional: ["Texture"] },
  Dairy: { required: ["Volume", "Type", "Fat Content", "Storage"], optional: ["Packaging"] },
  Beverages: { required: ["Volume", "Type", "Flavour", "Packaging"], optional: ["Preservative"] }
};

const EXTRA_PRICES = {
  Skincare: { min: 50, max: 10000 },
  "Hair Care": { min: 50, max: 5000 },
  Makeup: { min: 100, max: 10000 },
  "Personal Care": { min: 50, max: 5000 },
  Sportswear: { min: 300, max: 30000 },
  "Fitness Equipment": { min: 300, max: 50000 },
  Staples: { min: 50, max: 5000 },
  Snacks: { min: 15, max: 3000 },
  Dairy: { min: 30, max: 2000 },
  Beverages: { min: 30, max: 3000 },
  Handbags: { min: 1000, max: 100000 }
};

Object.assign(spec.SPEC_SCHEMAS, EXTRA_SCHEMAS);
Object.assign(spec.PRICE_RANGES, EXTRA_PRICES);

const content = `/**
 * Category-specific specification schemas for product validation.
 * Each subcategory defines required spec keys that must be present on seed/insert.
 */

const SPEC_SCHEMAS = ${JSON.stringify(spec.SPEC_SCHEMAS, null, 2)};

const PRICE_RANGES = ${JSON.stringify(spec.PRICE_RANGES, null, 2)};

function getSchema(subcategory) {
  return SPEC_SCHEMAS[subcategory] || null;
}

function getPriceRange(subcategory) {
  return PRICE_RANGES[subcategory] || PRICE_RANGES.default;
}

function validateSpecs(subcategory, specifications = {}) {
  const schema = getSchema(subcategory);
  if (!schema) {
    return { valid: true, missing: [], warnings: [\`No schema for subcategory: \${subcategory}\`] };
  }
  const specs = specifications || {};
  const missing = schema.required.filter((key) => {
    const val = specs[key];
    return val == null || String(val).trim() === "";
  });
  return {
    valid: missing.length === 0,
    missing,
    required: schema.required,
    optional: schema.optional
  };
}

function flattenSpecs(specifications = {}) {
  const parts = [];
  for (const [k, v] of Object.entries(specifications || {})) {
    if (v != null && String(v).trim()) parts.push(\`\${k}: \${v}\`);
  }
  return parts.join(" | ");
}

module.exports = {
  SPEC_SCHEMAS,
  PRICE_RANGES,
  getSchema,
  getPriceRange,
  validateSpecs,
  flattenSpecs
};
`;

fs.writeFileSync(specPath, content, "utf8");
console.log("Patched", specPath, "— schemas:", Object.keys(spec.SPEC_SCHEMAS).length);
