const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

/**
 * SmartCart image policy: random or unverified photos are worse than no image.
 * imageVerified=true only when verifiedProductImages.json has a manifest entry
 * matching this product (brand/model/name) and the referenced file exists on disk.
 * Never infer verification from disk filenames alone — unverified products use
 * category placeholders (ProductPlaceholder.jsx), not disk photos.
 */
const COMING_SOON = "/products/photos/image-coming-soon.svg";
const MANIFEST_PATH = path.join(__dirname, "../scripts/verifiedProductImages.json");
const PHOTOS_DIR = path.join(__dirname, "../frontend/public/products/photos");
const MIN_IMAGE_BYTES = 8000;
const MAX_IMAGES = 1;

function loadManifest() {
  try {
    const raw = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
    return raw.verified || {};
  } catch {
    return {};
  }
}

function fileOk(absPath) {
  try {
    return fs.existsSync(absPath) && fs.statSync(absPath).size >= MIN_IMAGE_BYTES;
  } catch {
    return false;
  }
}

function absFromUrl(url) {
  if (!url || typeof url !== "string") return null;
  const name = path.basename(url.split("?")[0]);
  return path.join(PHOTOS_DIR, name);
}

function pathMatchesImgKey(imgKey, url) {
  if (!imgKey || !url) return false;
  const base = path.basename(url).replace(/\.(jpg|jpeg|png|webp|svg)$/i, "");
  return base === imgKey || (/^(.+)-\d+$/.test(base) && base.startsWith(imgKey + "-"));
}

function matchesProduct(entry, product) {
  const norm = (s) => String(s || "").trim().toLowerCase();
  if (entry.brand && norm(entry.brand) !== norm(product.brand)) return false;
  if (entry.model && norm(entry.model) !== norm(product.model)) return false;
  if (entry.subcategory && norm(entry.subcategory) !== norm(product.subcategory)) return false;
  if (entry.name && norm(entry.name) !== norm(product.name)) return false;
  return true;
}

function fileHash(absPath) {
  try {
    if (!fileOk(absPath)) return null;
    return crypto.createHash("md5").update(fs.readFileSync(absPath)).digest("hex");
  } catch {
    return null;
  }
}

let hashOwnersCache = null;
let hashOwnersCacheAt = 0;
const HASH_CACHE_MS = 5000;

function buildHashOwners(manifest) {
  const now = Date.now();
  if (hashOwnersCache && now - hashOwnersCacheAt < HASH_CACHE_MS) {
    return hashOwnersCache;
  }
  const owners = {};
  for (const [imgKey, entry] of Object.entries(manifest)) {
    const url = (entry.files || entry.images || [])[0];
    const abs = absFromUrl(url);
    const hash = abs ? fileHash(abs) : null;
    if (!hash) continue;
    if (!owners[hash]) owners[hash] = imgKey;
    else if (imgKey < owners[hash]) owners[hash] = imgKey;
  }
  hashOwnersCache = owners;
  hashOwnersCacheAt = now;
  return owners;
}

function validateImageFile(product, url) {
  if (!pathMatchesImgKey(product.imgKey, url)) return false;
  const abs = absFromUrl(url);
  return abs ? fileOk(abs) : false;
}

function resolveFromManifest(product, manifest, hashOwners) {
  const entry = manifest[product.imgKey];
  if (!entry || !matchesProduct(entry, product)) return null;

  const candidateUrls = (entry.files || entry.images || []).filter((u) => validateImageFile(product, u));
  if (candidateUrls.length === 0) return null;

  const url = candidateUrls[0];
  const primaryHash = fileHash(absFromUrl(url));
  if (primaryHash && hashOwners[primaryHash] && hashOwners[primaryHash] !== product.imgKey) {
    return null;
  }

  const usedByOthers = Object.entries(manifest).some(
    ([key, other]) => key !== product.imgKey && (other.files || other.images || []).includes(url)
  );
  if (usedByOthers) return null;

  const name = product.name || `${product.brand} ${product.model}`.trim();
  return {
    images: [url],
    productImages: [{
      url,
      alt: entry.alts?.[0] || `${name} front view`,
      type: entry.types?.[0] || "front"
    }],
    imageVerified: true
  };
}

/**
 * Resolve 0 or 1 verified image for a product (manifest-only; no blind disk lookup).
 */
function resolveVerifiedImages(product) {
  const empty = { images: [], productImages: [], imageVerified: false };
  if (!product?.imgKey) return empty;

  const manifest = loadManifest();
  const hashOwners = buildHashOwners(manifest);

  return resolveFromManifest(product, manifest, hashOwners) || empty;
}

function resolveVerifiedForCatalog(product) {
  return resolveVerifiedImages(product);
}

function normalizeProductImageFields(product) {
  const verified = resolveVerifiedImages(product);
  if (verified.imageVerified) return verified;
  return { images: [], productImages: [], imageVerified: false };
}

module.exports = {
  COMING_SOON,
  MAX_IMAGES,
  loadManifest,
  validateImageFile,
  resolveVerifiedImages,
  resolveVerifiedForCatalog,
  normalizeProductImageFields,
  pathMatchesImgKey,
  matchesProduct
};
