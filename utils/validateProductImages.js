const fs = require("fs");
const path = require("path");
const { PHOTOS_DIR, MIN_IMAGE_BYTES, fileOk } = require("./productImageUtils");

function validateImagePaths(images = []) {
  const errors = [];
  const valid = [];

  for (const url of images) {
    if (!url || typeof url !== "string") {
      errors.push("Invalid image entry");
      continue;
    }
    if (url.startsWith("http://") || url.startsWith("https://")) {
      valid.push(url);
      continue;
    }
    const rel = url.replace(/^\/products\/photos\//, "");
    const abs = path.join(PHOTOS_DIR, rel);
    if (fileOk(abs)) {
      valid.push(url);
    } else {
      errors.push(`Broken or missing image: ${url}`);
    }
  }

  return { valid, errors };
}

function assertSellerImages(data) {
  const images = Array.isArray(data.images) ? data.images : [];
  if (data.imgKey) {
    const local = [`/products/photos/${data.imgKey}.jpg`, `/products/photos/${data.imgKey}.png`, `/products/photos/${data.imgKey}.webp`];
    const { valid } = validateImagePaths([...images, ...local]);
    if (valid.length) return { ok: true, images: valid };
  }
  const { valid, errors } = validateImagePaths(images);
  if (!valid.length) {
    return { ok: false, message: "At least one valid product image is required. Upload an image or provide working image URLs." };
  }
  return { ok: true, images: valid, warnings: errors };
}

module.exports = { validateImagePaths, assertSellerImages, MIN_IMAGE_BYTES };
