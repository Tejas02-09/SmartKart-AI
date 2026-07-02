const CURATED = require("./curatedProductImages.json");

function getImageUrls(slug) {
  const urls = CURATED[slug];
  if (!urls || !urls.length) return null;
  return urls.slice(0, 2);
}

module.exports = { CURATED, getImageUrls };
