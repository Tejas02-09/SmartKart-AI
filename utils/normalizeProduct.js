const { resolveVerifiedImages, COMING_SOON } = require("./verifiedImagePolicy");

function normalizeStructuredImages(productImages, product) {
  const verified = resolveVerifiedImages(product);
  if (!verified.imageVerified) return [];
  return verified.productImages;
}

function normalizeProductImages(product) {
  if (!product) return product;
  const obj = product.toObject ? product.toObject() : { ...product };

  if (!obj.imageVerified) {
    obj.imageVerified = false;
    obj.productImages = [];
    obj.images = [];
    return obj;
  }

  const verified = resolveVerifiedImages(obj);
  if (verified.imageVerified) {
    obj.imageVerified = true;
    obj.productImages = verified.productImages;
    obj.images = verified.images;
    return obj;
  }

  obj.imageVerified = false;
  obj.productImages = [];
  obj.images = [];
  return obj;
}

function normalizeCartItems(items) {
  if (!Array.isArray(items)) return items;
  return items
    .map((item) => {
      if (!item?.product) return item?.toObject ? item.toObject() : item;
      const plain = item.toObject ? item.toObject() : { ...item };
      return { ...plain, product: normalizeProductImages(plain.product) };
    })
    .filter(Boolean);
}

module.exports = {
  COMING_SOON,
  normalizeProductImages,
  normalizeCartItems,
  normalizeStructuredImages
};
