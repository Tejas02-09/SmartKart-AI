const fs = require("fs");
const f = "scripts/mergeCuratedUrls.js";
let s = fs.readFileSync(f, "utf8");
if (!s.includes("okUrl")) {
  s = s.replace(
    "function thumbVariants(url) {",
    `function okUrl(u) {
  return u && !/\\.svg/i.test(u) && !/(symbol_|semi-protection|category_class)/i.test(u);
}
function thumbVariants(url) {`
  );
  s = s.replace(
    "for (const u of urls || []) {",
    "for (const u of (urls || []).filter(okUrl)) {"
  );
  fs.writeFileSync(f, s, "utf8");
}
require("child_process").execSync("node scripts/mergeCuratedUrls.js", { stdio: "inherit" });
