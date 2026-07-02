require("dotenv").config();
const fs = require("fs");
const path = require("path");
const https = require("https");
const { CATALOG } = require("./productCatalog");
const { PRODUCT_PHOTO_URLS } = require("./productPhotoUrls");

const OUT = path.join(__dirname, "../frontend/public/products/photos");
const UA = "SmartCart/1.0";

const TYPE_MAP = {
  "samsung-55-crystal-4k-tv": "tv",
  "jbl-flip-6-bluetooth-speaker": "speaker",
  "dell-inspiron-15-laptop": "laptop",
  "canon-eos-1500d-dslr-camera": "camera",
  "razer-blackwidow-v4-keyboard": "keyboard",
  "adidas-essentials-3-stripes-hoodie": "hoodie",
  "puma-softride-enzo-5-sneakers": "sneakers",
  "levis-501-original-fit-jeans": "jeans",
  "h-m-regular-fit-cotton-t-shirt": "tshirt",
  "timberland-premium-6-inch-boots": "boots",
  "crocs-classic-clog-sandals": "sandals",
  "prestige-deluxe-alpha-pressure-cooker": "cooker",
  "borosil-microwave-safe-glass-bowl-set": "dinnerware",
  "wakefit-dual-comfort-mattress-6": "mattress",
  "ikea-frakta-shopping-bag": "shoppingbag",
  "tupperware-modular-mate-container-set": "container",
  "eureka-forbes-aquaguard-water-purifier": "waterpurifier",
  "hawkins-contura-pressure-cooker-3l": "cooker",
  "corelle-livingware-coffee-mug-set": "mug",
  "butterfly-matchless-pro-mixer-grinder": "blender",
  "orient-electric-apex-fan-1200mm": "fan",
  "amazon-basics-non-stick-frying-pan-28cm": "pan",
  "yonex-muscle-power-29-badminton-racket": "badminton",
  "spalding-nba-official-basketball": "football",
  "reebok-crossfit-nano-training-shoes": "sneakers",
  "under-armour-tech-2-0-t-shirt": "tshirt",
  "bowflex-selecttech-dumbbells-10kg": "dumbbell",
  "under-armour-hustle-5-0-backpack": "backpack",
  "wiley-clean-code-robert-martin": "book",
  "moleskine-classic-notebook-a5": "notebook",
  "crayola-colored-pencils-24-pack": "markers",
  "bic-cristal-ball-pen-pack-of-10": "pen",
  "faber-castell-pitt-artist-brush-pen-set": "markers"
};

function download(url, dest) {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": UA } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        download(res.headers.location, dest).then(resolve);
        return;
      }
      if (res.statusCode !== 200) { res.resume(); resolve(false); return; }
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => {
        const buf = Buffer.concat(chunks);
        if (buf.length < 800) { resolve(false); return; }
        fs.writeFileSync(dest, buf);
        resolve(true);
      });
    }).on("error", () => resolve(false));
  });
}

function hasGoodJpg(key) {
  const dest = path.join(OUT, `${key}.jpg`);
  return fs.existsSync(dest) && fs.statSync(dest).size > 800;
}

async function run() {
  let filled = 0;
  for (const p of CATALOG) {
    const key = p.imgKey;
    if (hasGoodJpg(key)) continue;
    const type = TYPE_MAP[key] || "book";
    const url = PRODUCT_PHOTO_URLS[type];
    if (!url) { console.log("skip no url", key); continue; }
    const ok = await download(url, path.join(OUT, `${key}.jpg`));
    console.log(key, ok ? "filled" : "fail");
    if (ok) filled++;
  }
  console.log(`Filled ${filled} missing catalog images`);
}

run();