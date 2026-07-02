const fs = require("fs");
const path = require("path");
const file = path.join(__dirname, "downloadCuratedImages.js");
let s = fs.readFileSync(file, "utf8");
if (!s.includes("Mozilla/5.0")) {
  s = s.replace(
    'const UA = "SmartCart/1.0 (curated download)";',
    'const UA = "Mozilla/5.0 (compatible; SmartCartBot/1.0; +https://smartcart.com)";\nconst sleep = (ms) => new Promise((r) => setTimeout(r, ms));'
  );
  s = s.replace(
    "function download(url) {\n  return new Promise((resolve) => {",
    "function download(url, retries = 3) {\n  return new Promise((resolve) => {"
  );
  s = s.replace(
    "if (res.statusCode !== 200) { res.resume(); return resolve(null); }",
    "if (res.statusCode === 429 && retries > 0) { res.resume(); return setTimeout(() => resolve(download(url, retries - 1)), 8000); }\n      if (res.statusCode !== 200) { res.resume(); return resolve(null); }"
  );
  s = s.replace(
    "for (let n = 0; n < MIN_IMAGES; n++) {\n      const dest = path.join(PHOTOS_DIR, `${p.imgKey}-${n + 1}.jpg`);\n      const buf = await download(urls[n]);",
    "const urlPool = [...urls];\n    for (let n = 0; n < MIN_IMAGES; n++) {\n      const dest = path.join(PHOTOS_DIR, `${p.imgKey}-${n + 1}.jpg`);\n      let buf = null;\n      while (urlPool.length && !buf) {\n        const u = urlPool.shift();\n        buf = await download(u);\n        await sleep(400);\n      }"
  );
  s = s.replace(
    "console.log(`OK (${files.length} images)`);",
    "console.log(`OK (${files.length} images)`);\n    await sleep(1500);"
  );
  fs.writeFileSync(file, s, "utf8");
  console.log("patched downloadCuratedImages.js");
} else console.log("already patched");
