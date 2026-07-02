const fs = require("fs");
const path = require("path");
const { COMING_SOON, resolveVerifiedImages } = require("./verifiedImagePolicy");

const PHOTOS_DIR = path.join(__dirname, "../frontend/public/products/photos");
const MIN_IMAGE_BYTES = 8000;

function photoPath(filename) {
  return `/products/photos/${filename}`;
}

function fileOk(absPath) {
  try {
    return fs.existsSync(absPath) && fs.statSync(absPath).size >= MIN_IMAGE_BYTES;
  } catch {
    return false;
  }
}

function imageUrl(img) {
  if (!img) return null;
  if (typeof img === "string") return img;
  return img.url || null;
}

/** Only return images explicitly verified for this exact product. */
function resolveLocalImages(imgKey, productImages, product = null) {
  if (product) {
    const verified = resolveVerifiedImages(product);
    if (verified.imageVerified) return verified.images;
    return [];
  }
  return [];
}

function buildProductImages(imgKey, brand, model, count = 1) {
  const verified = resolveVerifiedImages({ imgKey, brand, model, name: `${brand} ${model}`.trim() });
  if (verified.imageVerified) return verified.productImages;
  return [];
}

module.exports = {
  PHOTOS_DIR,
  MIN_IMAGE_BYTES,
  COMING_SOON,
  photoPath,
  fileOk,
  imageUrl,
  resolveLocalImages,
  buildProductImages
};
