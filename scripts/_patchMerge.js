const fs = require("fs");
const path = require("path");
const file = path.join(__dirname, "mergeCuratedUrls.js");
let s = fs.readFileSync(file, "utf8");
s = s.replace(".filter((x) => x.s >= 4)", ".filter((x) => x.s >= 2)");
s = s.replace(
  "  if (urls.length >= 3) {\n    curated[p.imgKey] = urls.slice(0, 3);\n    ok++;\n  }",
  `  const unique = [...new Set(urls)];
  if (unique.length >= 2) {
    while (unique.length < 3 && unique[0]) {
      const v = thumbVariants(unique[0]).find((u) => !unique.includes(u));
      if (v) unique.push(v); else break;
    }
  }
  if (unique.length >= 3) {
    curated[p.imgKey] = unique.slice(0, 3);
    ok++;
  }`
);
fs.writeFileSync(file, s, "utf8");
console.log("patched mergeCuratedUrls.js");
