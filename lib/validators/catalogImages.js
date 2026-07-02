const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { PHOTOS_DIR, fileOk } = require("../../utils/productImageUtils");

const MAX_IMAGES = 1;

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

function validateImages(product, globalHashOwners = {}) {
  const issues = [];
  const images = product.productImages || [];

  if (images.length > MAX_IMAGES) {
    issues.push(`at most ${MAX_IMAGES} productImage allowed (has ${images.length})`);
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
      if (!h) issues.push(`missing local file: ${path.basename(abs)}`);
      else {
        if (globalHashOwners[h] && globalHashOwners[h] !== product.imgKey) {
          issues.push(`duplicate image hash shared with ${globalHashOwners[h]}`);
        }
        hashes.push(h);
      }
    } else if (typeof (img.url || img) === "string" && String(img.url || img).startsWith("http")) {
      issues.push("external image urls not allowed for verified catalog");
    } else {
      issues.push("invalid image url");
    }
  }

  if (hashes.length >= 2 && new Set(hashes).size < hashes.length) {
    issues.push("duplicate images within product");
  }
  return issues;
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
  validateImages,
  buildGlobalHashOwners,
  countDuplicateHashes,
  fileHash,
  absFromUrl
};
