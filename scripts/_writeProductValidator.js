const fs = require("fs");
const path = require("path");
const target = path.join(__dirname, "../utils/productValidator.js");
const content = `/**
 * Product validation pipeline — rejects invalid catalog entries before seed/insert.
 * Image policy: 0 or 1 verified image only (images optional).
 */
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { validateSpecs, getPriceRange } = require("./productSpecSchemas");
const { PHOTOS_DIR, fileOk } = require("./productImageUtils");

const MAX_IMAGES = 1;
const MIN_TAGS = 3;
const MIN_FEATURES = 3;

function norm(s) {
  return String(s || "").trim().toLowerCase();
}

function fileHash(absPath) {
  try {
    if (!fileOk(absPath)) return null;
    return crypto.createHash("md5").update(fs.readFileSync(absPath)).digest("hex");
  } catch {
    return null;
  }
}

function absFromUrl(url) {
  if (!url || typeof url !== "string") return null;
  if (url.startsWith("http")) return null;
  const name = path.basename(url.split("?")[0]);
  return path.join(PHOTOS_DIR, name);
}

function validateNameBrandModel(product) {
  const issues = [];
  const name = norm(product.name);
  const brand = norm(product.brand);
  const model = norm(product.model);

  if (!brand) issues.push("missing brand");
  if (!model) issues.push("missing model");
  if (!name) issues.push("missing name");

  if (brand && name && !name.includes(brand.split(" ")[0])) {
    issues.push("name does not include brand");
  }
  if (model && name) {
    const modelTokens = model.replace(/[()]/g, " ").split(/\\s+/).filter((t) => t.length >= 2);
    const hit = modelTokens.some((t) => name.includes(t));
    if (!hit && modelTokens.length) issues.push("name/model mismatch");
  }
  return issues;
}

function validatePrice(product) {
  const issues = [];
  const price = Number(product.price);
  if (!Number.isFinite(price) || price <= 0) {
    issues.push("invalid price");
    return issues;
  }
  const range = getPriceRange(product.subcategory);
  if (price < range.min || price > range.max) {
    issues.push(\`price \${price} outside range \${range.min}-\${range.max} for \${product.subcategory}\`);
  }
  return issues;
}

function validateMetadata(product) {
  const issues = [];
  const stock = Number(product.stock);
  if (!Number.isFinite(stock) || stock < 0) issues.push("invalid stock");

  const rating = Number(product.rating ?? product.ratingsAverage);
  if (!Number.isFinite(rating) || rating < 0 || rating > 5) issues.push("invalid rating");

  if (!product.warranty) issues.push("missing warranty");
  if (!product.deliveryTime) issues.push("missing deliveryTime");

  if (!product.keywords?.length) issues.push("missing keywords");
  if (!product.purpose?.length) issues.push("missing purpose");

  const seo = product.seoMetadata;
  if (!seo?.title) issues.push("missing seoMetadata.title");
  if (!seo?.description) issues.push("missing seoMetadata.description");
  if (!seo?.slug) issues.push("missing seoMetadata.slug");

  return issues;
}

function validateImages(product, globalHashOwners = {}) {
  const issues = [];
  const images = product.productImages || [];

  if (images.length > MAX_IMAGES) {
    issues.push(\`at most \${MAX_IMAGES} productImage allowed (has \${images.length})\`);
  }

  if (images.length === 0) {
    if (product.imageVerified) issues.push("imageVerified is true but no productImages");
    return issues;
  }

  if (!product.imageVerified) {
    issues.push("has productImages but imageVerified is false");
    return issues;
  }

  const hashes = [];
  for (const img of images) {
    const abs = absFromUrl(img.url || img);
    if (abs) {
      const h = fileHash(abs);
      if (!h) issues.push(\`missing local file: \${path.basename(abs)}\`);
      else {
        if (globalHashOwners[h] && globalHashOwners[h] !== product.imgKey) {
          issues.push(\`duplicate image hash shared with \${globalHashOwners[h]}\`);
        }
        hashes.push(h);
      }
    } else if (typeof (img.url || img) === "string" && String(img.url || img).startsWith("http")) {
      issues.push("external image urls not allowed for verified catalog");
    } else {
      issues.push("invalid image url");
    }
  }

  const uniqueHashes = new Set(hashes);
  if (hashes.length >= 2 && uniqueHashes.size < hashes.length) {
    issues.push("duplicate images within product");
  }
  return issues;
}

function validateProduct(product, options = {}) {
  const { globalHashOwners = {}, strictImages = true } = options;
  const issues = [];

  issues.push(...validateNameBrandModel(product));
  if (!product.subcategory) issues.push("missing subcategory");
  if (!product.category) issues.push("missing category");

  const specResult = validateSpecs(product.subcategory, product.specifications);
  if (!specResult.valid) issues.push(\`incomplete specs: \${specResult.missing.join(", ")}\`);

  issues.push(...validatePrice(product));
  issues.push(...validateMetadata(product));

  if (!product.tags || product.tags.length < MIN_TAGS) issues.push(\`needs \${MIN_TAGS}+ tags\`);
  if (!product.features || product.features.length < MIN_FEATURES) issues.push(\`needs \${MIN_FEATURES}+ features\`);

  const desc = product.shortDescription || product.description;
  if (!desc || desc.length < 40) issues.push("short description too short");

  if (strictImages) issues.push(...validateImages(product, globalHashOwners));

  const status = norm(product.status);
  if (status && !["approved", "pending", "rejected", "draft"].includes(status)) {
    issues.push(\`invalid status: \${product.status}\`);
  }

  return {
    valid: issues.length === 0,
    issues,
    imgKey: product.imgKey,
    name: product.name,
    subcategory: product.subcategory,
    hasImage: (product.productImages || []).length > 0
  };
}

function buildGlobalHashOwners(products) {
  const owners = {};
  for (const p of products) {
    for (const img of p.productImages || []) {
      const abs = absFromUrl(img.url || img);
      if (!abs) continue;
      const h = fileHash(abs);
      if (!h) continue;
      if (!owners[h]) owners[h] = p.imgKey;
      else if (p.imgKey < owners[h]) owners[h] = p.imgKey;
    }
  }
  return owners;
}

function validateCatalog(products, options = {}) {
  const globalHashOwners = buildGlobalHashOwners(products);
  const results = products.map((p) => validateProduct(p, { ...options, globalHashOwners }));
  const passed = results.filter((r) => r.valid);
  const failed = results.filter((r) => !r.valid);
  const withImages = results.filter((r) => r.hasImage).length;
  return {
    total: products.length,
    passed: passed.length,
    failed: failed.length,
    passRate: products.length ? Math.round((passed.length / products.length) * 100) : 0,
    withImages,
    withoutImages: products.length - withImages,
    results,
    duplicateHashes: countDuplicateHashes(products)
  };
}

function countDuplicateHashes(products) {
  const hashToProducts = {};
  for (const p of products) {
    for (const img of p.productImages || []) {
      const abs = absFromUrl(img.url || img);
      if (!abs) continue;
      const h = fileHash(abs);
      if (!h) continue;
      if (!hashToProducts[h]) hashToProducts[h] = [];
      hashToProducts[h].push(p.imgKey);
    }
  }
  return Object.entries(hashToProducts).filter(([, keys]) => new Set(keys).size > 1).length;
}

module.exports = {
  MAX_IMAGES,
  validateProduct,
  validateCatalog,
  validateNameBrandModel,
  validatePrice,
  validateMetadata,
  validateImages,
  buildGlobalHashOwners,
  countDuplicateHashes,
  fileHash,
  absFromUrl
};
`;
try { fs.unlinkSync(target); } catch {}
fs.writeFileSync(target, content, "utf8");
console.log("Wrote", target, fs.statSync(target).size, "bytes");
