/**
 * Regenerate wikiProductTitles.js: auto-generated titles + strict WIKI_TITLE overrides.
 * Run: node scripts/generateWikiTitles.js && node scripts/mergeWikiTitles.js
 */
const fs = require("fs");
const path = require("path");

const OUT = path.join(__dirname, "wikiProductTitles.js");
const STRICT_SRC = path.join(__dirname, "downloadStrictVerifiedImages.js");

function extractStrictMap() {
  const src = fs.readFileSync(STRICT_SRC, "utf8");
  const start = src.indexOf("const WIKI_TITLE = {");
  if (start < 0) throw new Error("WIKI_TITLE block not found");
  let i = start + "const WIKI_TITLE = ".length;
  let depth = 0;
  for (; i < src.length; i++) {
    if (src[i] === "{") depth++;
    if (src[i] === "}") {
      depth--;
      if (depth === 0) break;
    }
  }
  const block = src.slice(start + "const WIKI_TITLE = ".length, i + 1);
  // eslint-disable-next-line no-new-func
  return Function(`"use strict"; return ${block};`)();
}

function fixUtf16(file) {
  const b = fs.readFileSync(file);
  if (b.length >= 2 && b[0] === 0xff && b[1] === 0xfe) {
    fs.writeFileSync(file, b.toString("utf16le"), "utf8");
    console.log("Fixed UTF-16:", file);
  }
}

fixUtf16(OUT);

let generated = {};
try {
  generated = require("./wikiProductTitles");
} catch {
  require("./generateWikiTitles.js");
  delete require.cache[require.resolve("./wikiProductTitles")];
  generated = require("./wikiProductTitles");
}

const strict = extractStrictMap();
const merged = { ...generated, ...strict };
const body = `/** Wikipedia page titles per imgKey — ${Object.keys(merged).length} products (generated + strict overrides) */\nmodule.exports = ${JSON.stringify(merged, null, 2)};\n`;
fs.writeFileSync(OUT, body, "utf8");
console.log("Merged wiki titles:", Object.keys(merged).length, "(strict overrides:", Object.keys(strict).length + ")");
