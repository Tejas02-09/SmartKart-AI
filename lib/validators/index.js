const {
  MAX_IMAGES,
  validateImages,
  buildGlobalHashOwners,
  countDuplicateHashes,
  fileHash,
  absFromUrl
} = require("./catalogImages");
const {
  validateNameBrandModel,
  validatePrice,
  validateMetadata,
  validateProductCore
} = require("./catalogCore");

function validateProduct(product, options = {}) {
  const { globalHashOwners = {}, strictImages = true } = options;
  const issues = validateProductCore(product);
  if (strictImages) issues.push(...validateImages(product, globalHashOwners));

  return {
    valid: issues.length === 0,
    issues,
    imgKey: product.imgKey,
    name: product.name,
    subcategory: product.subcategory,
    hasImage: (product.productImages || []).length > 0
  };
}

function validateCatalog(products, options = {}) {
  const globalHashOwners = buildGlobalHashOwners(products);
  const results = products.map((p) => validateProduct(p, { ...options, globalHashOwners }));
  const passed = results.filter((r) => r.valid);
  const withImages = results.filter((r) => r.hasImage).length;
  return {
    total: products.length,
    passed: passed.length,
    failed: results.length - passed.length,
    passRate: products.length ? Math.round((passed.length / products.length) * 100) : 0,
    withImages,
    withoutImages: products.length - withImages,
    results,
    duplicateHashes: countDuplicateHashes(products)
  };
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
