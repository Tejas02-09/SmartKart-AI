function hash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = ((h << 5) - h) + str.charCodeAt(i);
  return Math.abs(h);
}

function roundPrice(n) {
  if (n >= 10000) return Math.round(n / 100) * 100;
  if (n >= 1000) return Math.round(n / 50) * 50;
  return Math.round(n / 10) * 10;
}

function buildComparePrices(price, name = "") {
  const p = Number(price) || 0;
  const h = hash(name || String(p));
  const amazon = roundPrice(p * (1.04 + (h % 9) / 100));
  const flipkart = roundPrice(p * (1.02 + (h % 7) / 100));
  return {
    amazon: Math.max(amazon, p + roundPrice(p * 0.02)),
    flipkart: Math.max(flipkart, p + roundPrice(p * 0.01)),
    lastUpdated: new Date()
  };
}

function getPriceCompareSummary(product) {
  const smartcart = Number(product?.price) || 0;
  const cp = product?.comparePrices || {};
  const amazon = Number(cp.amazon) || 0;
  const flipkart = Number(cp.flipkart) || 0;
  const others = [amazon, flipkart].filter((n) => n > smartcart);
  const bestOther = others.length ? Math.min(...others) : smartcart;
  const savings = Math.max(0, bestOther - smartcart);
  const lowest = savings > 0 ? "smartcart" : "tie";
  return { smartcart, amazon, flipkart, savings, lowest, lastUpdated: cp.lastUpdated };
}

module.exports = { buildComparePrices, getPriceCompareSummary, roundPrice };