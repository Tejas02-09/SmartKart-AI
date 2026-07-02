const fs = require("fs");
const path = require("path");
const https = require("https");
const { CATALOG } = require("./productCatalog");
const { getImageUrls } = require("./catalogImageUrls");
const { PHOTOS_DIR, MIN_IMAGE_BYTES, photoPath } = require("../utils/productImageUtils");

const UA = "SmartCart/1.0";
function fullSize(url) {
  const m = String(url).match(/\/commons\/thumb\/([^/]+)\/([^/]+)\/([^/]+)\/\d+px-/);
  if (m) return `https://upload.wikimedia.org/wikipedia/commons/${m[1]}/${m[2]}/${m[3]}`;
  return url;
}
function altUrl(url) {
  if (!url) return url;
  if (url.includes("/800px-")) return url.replace("/800px-", "/440px-");
  if (url.includes("/960px-")) return url.replace("/960px-", "/480px-");
  if (url.includes("?w=800")) return url.replace("?w=800", "?w=480");
  return url + (url.includes("?") ? "&" : "?") + "v=2";
}
function download(url, dest) {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": UA, Accept: "image/*" } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) return download(res.headers.location, dest).then(resolve);
      if (res.statusCode !== 200) { res.resume(); return resolve(false); }
      const c = []; res.on("data", (x) => c.push(x)); res.on("end", () => {
        const b = Buffer.concat(c); if (b.length < MIN_IMAGE_BYTES) return resolve(false);
        fs.writeFileSync(dest, b); resolve(true);
      });
    }).on("error", () => resolve(false));
  });
}
(async () => {
  let fixed = 0;
  for (const p of CATALOG) {
    const slug = p.imgKey;
    const p1 = path.join(PHOTOS_DIR, `${slug}-1.jpg`);
    const p2 = path.join(PHOTOS_DIR, `${slug}-2.jpg`);
    const urls = (getImageUrls(slug) || []).flatMap((u) => [u, fullSize(u), altUrl(u)]);
    if (!fs.existsSync(p1)) {
      for (const u of urls) { if (await download(u, p1)) break; }
    }
    if (!fs.existsSync(p2) || fs.statSync(p2).size < MIN_IMAGE_BYTES) {
      for (const u of urls) {
        if (u === urls[0] && fs.existsSync(p1)) continue;
        if (await download(u, p2)) { fixed++; break; }
      }
    }
  }
  console.log("Filled second images:", fixed);
})();
