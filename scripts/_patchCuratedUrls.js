/** Patch buildCuratedImageUrls.js — loosen rejectMeta */
const fs = require("fs");
const path = require("path");
const file = path.join(__dirname, "buildCuratedImageUrls.js");
let s = fs.readFileSync(file, "utf8");

const oldReject = `function rejectMeta(p, text) {
  const t = String(text || "").toLowerCase();
  if (BAD.test(t)) return true;
  if (p.brand.toLowerCase() === "apple" && FRUIT.test(t)) return true;
  const brand = p.brand.toLowerCase();
  if (!t.includes(brand.split(" ")[0]) && !/iphone|macbook|ipad|airpods|watch|magic|galaxy|pixel/.test(t)) {
    return true;
  }
  return false;
}`;

const newReject = `function rejectMeta(p, text) {
  const t = String(text || "").toLowerCase();
  if (BAD.test(t)) return true;
  if (p.brand.toLowerCase() === "apple" && FRUIT.test(t)) return true;
  if (/\\.svg(\\?|$)/i.test(t)) return true;
  return false;
}`;

if (s.includes("brand.split")) {
  s = s.replace(oldReject, newReject);
  fs.writeFileSync(file, s, "utf8");
  console.log("patched rejectMeta");
} else {
  console.log("rejectMeta already patched or changed");
}
