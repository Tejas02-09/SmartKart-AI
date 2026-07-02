/**
 * Upload verified local catalog images to Cloudinary.
 *
 * Setup (add to .env):
 *   CLOUDINARY_CLOUD_NAME=your_cloud
 *   CLOUDINARY_API_KEY=your_key
 *   CLOUDINARY_API_SECRET=your_secret
 *
 * Without credentials, prints setup instructions and exits.
 * Run: node scripts/uploadCatalogToCloudinary.js
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const https = require("https");
const crypto = require("crypto");
const mongoose = require("mongoose");
const Product = require("../models/product");
const { loadManifest } = require("../utils/verifiedImagePolicy");
const { PHOTOS_DIR } = require("../utils/productImageUtils");

const CLOUD = process.env.CLOUDINARY_CLOUD_NAME;
const KEY = process.env.CLOUDINARY_API_KEY;
const SECRET = process.env.CLOUDINARY_API_SECRET;

function cloudinaryReady() {
  return CLOUD && KEY && SECRET;
}

function sign(params) {
  const sorted = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&");
  const sig = crypto.createHash("sha1").update(sorted + SECRET).digest("hex");
  return sig;
}

function uploadBuffer(buffer, publicId) {
  return new Promise((resolve, reject) => {
    const timestamp = Math.floor(Date.now() / 1000);
    const params = { public_id: publicId, timestamp, folder: "smartcart/catalog" };
    const signature = sign(params);
    const boundary = "----SmartCart" + Date.now();
    const bodyParts = [];
    for (const [k, v] of Object.entries({ ...params, api_key: KEY, signature })) {
      bodyParts.push(`--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`);
    }
    bodyParts.push(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${publicId}.jpg"\r\nContent-Type: image/jpeg\r\n\r\n`);
    const tail = `\r\n--${boundary}--\r\n`;
    const head = Buffer.from(bodyParts.join(""));
    const tailBuf = Buffer.from(tail);
    const payload = Buffer.concat([head, buffer, tailBuf]);

    const req = https.request({
      hostname: "api.cloudinary.com",
      path: `/v1_1/${CLOUD}/image/upload`,
      method: "POST",
      headers: { "Content-Type": `multipart/form-data; boundary=${boundary}`, "Content-Length": payload.length }
    }, (res) => {
      let raw = "";
      res.on("data", (c) => { raw += c; });
      res.on("end", () => {
        try {
          const j = JSON.parse(raw);
          if (j.secure_url) resolve(j.secure_url);
          else reject(new Error(j.error?.message || raw));
        } catch (e) { reject(e); }
      });
    });
    req.on("error", reject);
    req.write(payload);
    req.end();
  });
}

async function run() {
  if (!cloudinaryReady()) {
    console.log("Cloudinary credentials not configured.");
    console.log("Add to .env: CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET");
    console.log("Catalog works with local verified images until Cloudinary is configured.");
    process.exit(0);
  }

  const manifest = loadManifest();
  const entries = Object.entries(manifest);
  if (!entries.length) {
    console.error("No verified manifest. Run: node scripts/downloadCuratedImages.js");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  let uploaded = 0;

  for (const [imgKey, entry] of entries) {
    const productImages = [];
    const images = [];
    for (let i = 0; i < (entry.files || []).length; i++) {
      const rel = entry.files[i];
      const abs = path.join(PHOTOS_DIR, path.basename(rel));
      if (!fs.existsSync(abs)) continue;
      const buf = fs.readFileSync(abs);
      const publicId = `${imgKey}-${i + 1}`;
      const url = await uploadBuffer(buf, publicId);
      productImages.push({ url, alt: entry.alts?.[i] || imgKey, type: entry.types?.[i] || "front" });
      images.push(url);
      uploaded++;
      console.log("uploaded", publicId);
    }
    if (productImages.length) {
      await Product.updateMany({ imgKey }, { $set: { images, productImages, imageVerified: true } });
    }
  }

  console.log(`Cloudinary upload complete: ${uploaded} images`);
  await mongoose.disconnect();
}

if (require.main === module) {
  run().catch((e) => { console.error(e); process.exit(1); });
}
module.exports = { run, cloudinaryReady };
