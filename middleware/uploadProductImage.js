const multer = require("multer");
const path = require("path");
const fs = require("fs");

const PHOTOS_DIR = path.join(__dirname, "../frontend/public/products/photos");

if (!fs.existsSync(PHOTOS_DIR)) {
  fs.mkdirSync(PHOTOS_DIR, { recursive: true });
}

function slugify(text) {
  return String(text || "product")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "product";
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, PHOTOS_DIR),
  filename: (req, file, cb) => {
    const slug = slugify(req.body.slug || req.body.name || path.parse(file.originalname).name);
    const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
    const safeExt = [".jpg", ".jpeg", ".png", ".webp"].includes(ext) ? ext : ".jpg";
    req.uploadedImgKey = slug;
    cb(null, `${slug}${safeExt === ".jpeg" ? ".jpg" : safeExt}`);
  }
});

const uploadProductImage = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (/^image\/(jpeg|png|webp|jpg)$/.test(file.mimetype)) cb(null, true);
    else cb(new Error("Only JPEG, PNG, or WebP images are allowed"));
  }
});

module.exports = { uploadProductImage, slugify, PHOTOS_DIR };