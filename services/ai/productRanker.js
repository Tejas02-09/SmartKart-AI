function scoreProduct(product, intent) {
  let score = 0;
  const tags = (product.tags || []).map((t) => String(t).toLowerCase());
  const name = String(product.name || "").toLowerCase();
  const desc = String(product.description || product.longDescription || "").toLowerCase();
  const brand = String(product.brand || "").toLowerCase();
  const intentBrand = String(intent.brand || "").toLowerCase();

  if (intent.subcategory && product.subcategory === intent.subcategory) score += 40;
  if (intentBrand && brand.startsWith(intentBrand)) score += 30;

  for (const tag of intent.tags || []) {
    const t = String(tag).toLowerCase();
    if (tags.some((pt) => pt.includes(t) || t.includes(pt))) score += 8;
    if (name.includes(t)) score += 5;
    if (desc.includes(t)) score += 3;
  }

  if (intent.useCase === "gaming" && tags.some((t) => /gaming|rtx|rog|legion|katana/.test(t))) score += 20;
  if (intent.useCase === "programming" && (tags.some((t) => /developer|programming|coding|pro|creative|thinkpad|macbook/.test(t)) || /developer|programming|coding|compile/.test(desc))) score += 20;
  if (intent.useCase === "office" && (tags.some((t) => /office|business|student|everyday|pavilion|thinkpad/.test(t)) || /office|business|productivity/.test(desc))) score += 20;

  if (intent.maxPrice != null && product.price <= intent.maxPrice) {
    const headroom = intent.maxPrice - product.price;
    score += Math.min(15, Math.round(headroom / intent.maxPrice * 15));
  }

  score += (product.ratingsAverage || 0) * 4;
  score += Math.min(10, Math.log10((product.ratingsCount || 0) + 1) * 3);

  if (intent.sort === "cheap") score -= product.price / 100000;

  return score;
}

function rankProducts(products, intent) {
  if (!Array.isArray(products) || !products.length) return [];
  return [...products]
    .map((p) => ({ product: p, score: scoreProduct(p, intent) }))
    .sort((a, b) => b.score - a.score || (b.product.ratingsAverage || 0) - (a.product.ratingsAverage || 0) || a.product.price - b.product.price)
    .map((x) => x.product);
}

const COMPARE_DIMENSIONS = ["Display", "Processor", "Camera", "Battery", "Gaming", "Photography", "Value"];

function specText(product, keys) {
  const specs = product.specifications || {};
  for (const key of keys) {
    const val = specs[key];
    if (val != null && String(val).trim()) return String(val).trim();
  }
  return "";
}

function extractNumber(text, patterns) {
  if (!text) return 0;
  for (const re of patterns) {
    const m = String(text).match(re);
    if (m) return Number(m[1]) || 0;
  }
  return 0;
}

function scoreDisplay(product) {
  const text = specText(product, ["Display", "Screen Size", "Screen"]);
  const inches = extractNumber(text, [/(\d+\.?\d*)\s*["″']/i, /(\d+\.?\d*)\s*inch/i]);
  const res = extractNumber(text, [/(\d{3,4})\s*x\s*(\d{3,4})/i]);
  const res2 = text.match(/(\d{3,4})\s*x\s*(\d{3,4})/i);
  const pixels = res2 ? Number(res2[1]) * Number(res2[2]) : res;
  return Math.min(100, Math.round(inches * 8 + Math.log10(pixels + 1) * 6));
}

function scoreProcessor(product) {
  const text = specText(product, ["Processor", "Chipset", "CPU"]).toLowerCase();
  let score = 30;
  if (/m3|m2|m1|a17|a16|a15|snapdragon\s*8\s*gen\s*3|gen\s*3|dimensity\s*9/i.test(text)) score += 45;
  else if (/snapdragon\s*8|gen\s*2|a14|dimensity\s*8|ryzen\s*9|i9|i7/i.test(text)) score += 35;
  else if (/snapdragon\s*7|a13|dimensity\s*7|ryzen\s*7|i5|m1/i.test(text)) score += 25;
  else if (/snapdragon\s*6|a12|ryzen\s*5|i3|celeron|pentium/i.test(text)) score += 15;
  if (/bionic|ultra|plus|pro/i.test(text)) score += 10;
  return Math.min(100, score);
}

function scoreCamera(product) {
  const text = specText(product, ["Camera", "Rear Camera", "Main Camera"]);
  const mp = extractNumber(text, [/(\d+)\s*mp/i]);
  const count = (text.match(/\d+\s*mp/gi) || []).length;
  return Math.min(100, Math.round(mp * 1.2 + count * 8));
}

function scoreBattery(product) {
  const text = specText(product, ["Battery", "Battery Capacity"]);
  const mah = extractNumber(text, [/(\d{3,5})\s*mah/i]);
  return Math.min(100, Math.round(mah / 50));
}

function scoreGaming(product) {
  const gfx = specText(product, ["Graphics", "GPU"]).toLowerCase();
  const proc = specText(product, ["Processor", "Chipset"]).toLowerCase();
  const tags = (product.tags || []).join(" ").toLowerCase();
  const purpose = (product.purpose || []).join(" ").toLowerCase();
  let score = 20;
  if (/rtx\s*40|rtx\s*30|rx\s*7|arc\s*a770|rog|legion|katana|tuf gaming/i.test(`${gfx} ${proc} ${tags} ${purpose}`)) score += 55;
  else if (/rtx|gtx|rx\s*6|gaming|snapdragon\s*8/i.test(`${gfx} ${proc} ${tags} ${purpose}`)) score += 40;
  else if (/gaming|esports|120hz|144hz/i.test(`${tags} ${purpose} ${specText(product, ["Display"])}`)) score += 25;
  return Math.min(100, score);
}

function scorePhotography(product) {
  const cam = scoreCamera(product);
  const text = `${specText(product, ["Camera"])} ${(product.purpose || []).join(" ")} ${(product.tags || []).join(" ")}`.toLowerCase();
  let bonus = 0;
  if (/photo|camera|48mp|50mp|108mp|ultra|telephoto|ois|night/i.test(text)) bonus += 25;
  return Math.min(100, Math.round(cam * 0.7 + bonus));
}

function scoreValue(product) {
  const price = Number(product.price) || 0;
  if (!price) return 0;
  const mrp = Number(product.mrp) || price * 1.15;
  const discount = mrp > price ? (1 - price / mrp) * 100 : 0;
  const rating = Number(product.ratingsAverage) || 0;
  const priceScore = Math.max(0, 100 - price / 2000);
  return Math.min(100, Math.round(priceScore * 0.5 + discount * 0.3 + rating * 6));
}

const DIMENSION_SCORERS = {
  Display: scoreDisplay,
  Processor: scoreProcessor,
  Camera: scoreCamera,
  Battery: scoreBattery,
  Gaming: scoreGaming,
  Photography: scorePhotography,
  Value: scoreValue
};

function dimensionEvidence(product, dimension) {
  switch (dimension) {
    case "Display":
      return specText(product, ["Display", "Screen Size", "Screen"]) || "No display spec";
    case "Processor":
      return specText(product, ["Processor", "Chipset", "CPU"]) || "No processor spec";
    case "Camera":
      return specText(product, ["Camera", "Rear Camera", "Main Camera"]) || "No camera spec";
    case "Battery":
      return specText(product, ["Battery", "Battery Capacity"]) || "No battery spec";
    case "Gaming": {
      const parts = [
        specText(product, ["Graphics", "GPU"]),
        specText(product, ["Processor", "Chipset"])
      ].filter(Boolean);
      return parts.length ? parts.join(" · ") : "No gaming-related specs";
    }
    case "Photography":
      return specText(product, ["Camera", "Rear Camera", "Main Camera"]) || "No camera spec";
    case "Value":
      return `₹${Number(product.price || 0).toLocaleString("en-IN")}${product.mrp ? ` (MRP ₹${Number(product.mrp).toLocaleString("en-IN")})` : ""}`;
    default:
      return "";
  }
}

function compareProducts(products) {
  if (!Array.isArray(products) || products.length < 2) {
    throw new Error("At least 2 products required for comparison");
  }

  const items = products.map((p) => {
    const scores = {};
    const evidence = {};
    for (const dim of COMPARE_DIMENSIONS) {
      scores[dim] = DIMENSION_SCORERS[dim](p);
      evidence[dim] = dimensionEvidence(p, dim);
    }
    const total = COMPARE_DIMENSIONS.reduce((s, d) => s + scores[d], 0);
    return {
      id: String(p._id),
      name: p.name,
      brand: p.brand || "",
      subcategory: p.subcategory || "",
      price: p.price,
      scores,
      evidence,
      totalScore: total
    };
  });

  const matrix = COMPARE_DIMENSIONS.map((dim) => {
    const ranked = [...items].sort((a, b) => b.scores[dim] - a.scores[dim]);
    const best = ranked[0];
    const row = { dimension: dim, winner: best.id, winnerName: best.name, evidence: best.evidence[dim] };
    row.products = items.map((it) => ({
      id: it.id,
      name: it.name,
      score: it.scores[dim],
      evidence: it.evidence[dim],
      winner: it.id === best.id
    }));
    return row;
  });

  const wins = {};
  items.forEach((it) => { wins[it.id] = 0; });
  matrix.forEach((row) => { wins[row.winner] = (wins[row.winner] || 0) + 1; });

  const recommended = [...items].sort((a, b) => {
    const winDiff = (wins[b.id] || 0) - (wins[a.id] || 0);
    if (winDiff) return winDiff;
    return b.totalScore - a.totalScore || a.price - b.price;
  })[0];

  const summaryParts = items.map((it) => {
    const leadDims = matrix.filter((r) => r.winner === it.id).map((r) => r.dimension);
    if (!leadDims.length) return `${it.name}: competitive on price (₹${Number(it.price).toLocaleString("en-IN")})`;
    const dimDetail = leadDims.slice(0, 3).map((d) => `${d} (${it.evidence[d]})`).join(", ");
    return `${it.name} leads in ${dimDetail}`;
  });

  const summary = `Spec-based comparison of ${items.map((i) => i.name).join(" vs ")}. ${summaryParts.join(". ")}. All claims sourced from stored MongoDB specifications only.`;

  const recommendation = {
    productId: recommended.id,
    productName: recommended.name,
    reason: `${recommended.name} wins ${wins[recommended.id] || 0} of ${COMPARE_DIMENSIONS.length} categories (${matrix.filter((r) => r.winner === recommended.id).map((r) => r.dimension).join(", ") || "Value"}) based on catalog specs at ₹${Number(recommended.price).toLocaleString("en-IN")}.`
  };

  return {
    products: items,
    dimensions: COMPARE_DIMENSIONS,
    matrix,
    summary,
    recommendation,
    wins
  };
}

module.exports = { rankProducts, scoreProduct, compareProducts, COMPARE_DIMENSIONS };
