const { validateSpecs, getPriceRange } = require("../../utils/productSpecSchemas");

const MIN_TAGS = 3;
const MIN_FEATURES = 3;

function norm(s) {
  return String(s || "").trim().toLowerCase();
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
    const modelTokens = model.replace(/[()]/g, " ").split(/\s+/).filter((t) => t.length >= 2);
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
    issues.push(`price ${price} outside range ${range.min}-${range.max} for ${product.subcategory}`);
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

function validateProductCore(product) {
  const issues = [];
  issues.push(...validateNameBrandModel(product));
  if (!product.subcategory) issues.push("missing subcategory");
  if (!product.category) issues.push("missing category");

  const specResult = validateSpecs(product.subcategory, product.specifications);
  if (!specResult.valid) issues.push(`incomplete specs: ${specResult.missing.join(", ")}`);

  issues.push(...validatePrice(product));
  issues.push(...validateMetadata(product));

  if (!product.tags || product.tags.length < MIN_TAGS) issues.push(`needs ${MIN_TAGS}+ tags`);
  if (!product.features || product.features.length < MIN_FEATURES) issues.push(`needs ${MIN_FEATURES}+ features`);

  const desc = product.shortDescription || product.description;
  if (!desc || desc.length < 40) issues.push("short description too short");

  const status = norm(product.status);
  if (status && !["approved", "pending", "rejected", "draft"].includes(status)) {
    issues.push(`invalid status: ${product.status}`);
  }
  return issues;
}

module.exports = {
  MIN_TAGS,
  MIN_FEATURES,
  validateNameBrandModel,
  validatePrice,
  validateMetadata,
  validateProductCore
};
