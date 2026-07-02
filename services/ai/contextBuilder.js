function formatPrice(n) {
  return `₹${Number(n).toLocaleString("en-IN")}`;
}

function pickFeatures(product) {
  const features = product.features || product.highlights || [];
  if (features.length) return features.slice(0, 3);
  const specs = product.specifications || {};
  const entries = Object.entries(specs).slice(0, 3);
  return entries.map(([k, v]) => `${k}: ${v}`);
}

function buildMatchReason(product, intent, index) {
  const reasons = [];
  if (intent.brand && product.brand && new RegExp(intent.brand, "i").test(product.brand)) {
    reasons.push(`${product.brand} matches your brand preference`);
  }
  if (intent.subcategory && product.subcategory === intent.subcategory) {
    reasons.push(`listed under ${intent.subcategory}`);
  }
  if (intent.maxPrice != null && product.price <= intent.maxPrice) {
    reasons.push(`within your ${formatPrice(intent.maxPrice)} budget`);
  }
  if (intent.useCase === "gaming") reasons.push("geared for gaming workloads");
  if (intent.useCase === "programming") reasons.push("suited for development and compile tasks");
  if (intent.useCase === "office") reasons.push("built for office productivity");
  if ((product.ratingsAverage || 0) >= 4.2) reasons.push(`strong ${product.ratingsAverage.toFixed(1)}★ rating`);

  const tagOverlap = (intent.tags || []).filter((t) =>
    (product.tags || []).some((pt) => String(pt).toLowerCase().includes(String(t).toLowerCase()))
  );
  if (tagOverlap.length) reasons.push(`tag match: ${tagOverlap.slice(0, 2).join(", ")}`);

  if (!reasons.length) reasons.push(index === 0 ? "best overall match in catalog" : "solid alternative in this category");
  return reasons.slice(0, 2).join("; ");
}

function buildProductContext(products, intent) {
  const header = [
    "=== SmartCart Catalog Context (RAG — retrieved from MongoDB) ===",
    "IMPORTANT: Answer ONLY using products listed below. Never invent names or prices.",
    `Customer intent: subcategory=${intent.subcategory || "any"}, brand=${intent.brand || "any"}, budget=${intent.maxPrice != null ? formatPrice(intent.maxPrice) : "none"}, useCase=${intent.useCase || "general"}`,
    `Product count: ${products.length}`,
    ""
  ].join("\n");

  const blocks = products.map((p, i) => {
    const features = pickFeatures(p);
    const reason = buildMatchReason(p, intent, i);
    return [
      `[${i + 1}] ${p.name}`,
      `Brand: ${p.brand || "N/A"} | Model: ${p.model || "N/A"}`,
      `Subcategory: ${p.subcategory || "N/A"} | Category: ${p.category?.name || "N/A"}`,
      `Price: ${formatPrice(p.price)} | Rating: ${(p.ratingsAverage || 0).toFixed(1)}★ (${p.ratingsCount || 0} reviews)`,
      `Tags: ${(p.tags || []).slice(0, 6).join(", ") || "none"}`,
      `Features: ${features.join(" | ") || "See product page"}`,
      `Why recommended: ${reason}`,
      `Stock: ${(p.stock ?? 0) > 0 ? "In stock" : "Limited"} | Seller: ${p.seller?.shopName || p.seller?.name || "Marketplace"}`
    ].join("\n");
  });

  return `${header}${blocks.join("\n\n")}`;
}

module.exports = { buildProductContext, buildMatchReason, pickFeatures, formatPrice };
