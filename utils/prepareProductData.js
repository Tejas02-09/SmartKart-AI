const { slugify } = require("../middleware/uploadProductImage");
const { validateSpecs } = require("./productSpecSchemas");
const { validatePrice, validateMetadata } = require("../lib/validators/catalogCore");

const SITE_BASE = process.env.SITE_URL || "https://smartcart.ai";

function deriveKeywords(data) {
  const words = [
    data.brand,
    data.model,
    data.name,
    data.subcategory,
    ...(data.tags || []),
    ...(data.keywords || []),
    ...(data.purpose || [])
  ]
    .filter(Boolean)
    .map((w) => String(w).toLowerCase().trim())
    .filter((w) => w.length > 1);
  return [...new Set(words)].slice(0, 15);
}

function buildSeoMetadata(data, categoryName = "") {
  const slug = data.slug || slugify(data.name || "product");
  const name = data.name || slug;
  const brand = data.brand || "";
  const title = `${name} — Buy Online | SmartCart`;
  const description = String(
    data.shortDescription || data.description || data.tagline || `${brand} ${name} available on SmartCart electronics marketplace.`
  ).slice(0, 160);
  const metaKeywords = deriveKeywords(data);
  const canonicalUrl = `${SITE_BASE}/products/${slug}`;
  const image = data.images?.[0]
    || (data.imgKey ? `/products/photos/${data.imgKey}-1.jpg` : "/products/photos/image-coming-soon.svg");

  return {
    title,
    description,
    metaKeywords,
    canonicalUrl,
    slug,
    openGraph: {
      title,
      description,
      image,
      type: "product"
    },
    twitterCard: {
      card: "summary_large_image",
      title,
      description,
      image
    },
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Product",
      name,
      brand,
      sku: data.sku || data.specifications?.SKU || "",
      description,
      category: categoryName || data.subcategory || "Electronics",
      offers: {
        "@type": "Offer",
        priceCurrency: "INR",
        price: Number(data.price) || 0,
        availability: (Number(data.stock) || 0) > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock"
      }
    }
  };
}

function applySeoMetadata(data, categoryName = "") {
  if (!data.name) return data;
  if (!data.slug) data.slug = slugify(data.name);
  data.seoMetadata = buildSeoMetadata(data, categoryName);
  return data;
}

async function runAiValidation(data, Product, excludeId = null) {
  const issues = [];
  const warnings = [];
  const checks = [];

  const payload = {
    ...data,
    rating: data.rating ?? data.ratingsAverage ?? 0,
    ratingsAverage: data.ratingsAverage ?? data.rating ?? 0,
    keywords: data.keywords?.length ? data.keywords : (data.tags || []).slice(0, 5),
    purpose: data.purpose?.length ? data.purpose : ["General use"],
    warranty: data.warranty || "1 Year Manufacturer Warranty",
    deliveryTime: data.deliveryTime || "3-5 business days"
  };

  const addCheck = (name, passed, detail) => {
    checks.push({ name, passed, detail });
    if (!passed) issues.push(`${name}: ${detail}`);
  };

  if (!data.name?.trim()) addCheck("product name", false, "missing name");
  else addCheck("product name", true, "present");

  if (payload.sku?.trim()) {
    const skuFilter = { sku: payload.sku.trim() };
    if (excludeId) skuFilter._id = { $ne: excludeId };
    const dupSku = await Product.findOne(skuFilter).select("name sku").lean();
    addCheck("duplicate SKU", !dupSku, dupSku ? `SKU already used by "${dupSku.name}"` : "unique");
  } else {
    warnings.push("missing SKU — auto-generated on approval recommended");
    checks.push({ name: "SKU", passed: true, detail: "optional for seller upload" });
  }

  if (payload.name?.trim()) {
    const nameFilter = { name: new RegExp(`^${payload.name.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") };
    if (excludeId) nameFilter._id = { $ne: excludeId };
    const dupName = await Product.findOne(nameFilter).select("name").lean();
    addCheck("duplicate product", !dupName, dupName ? `duplicate of "${dupName.name}"` : "unique");
  }

  const specResult = validateSpecs(payload.subcategory, payload.specifications || {});
  addCheck(
    "specifications",
    specResult.valid,
    specResult.valid ? "required specs present" : `missing: ${specResult.missing.join(", ")}`
  );

  const metaIssues = validateMetadata(payload);
  metaIssues.forEach((m) => {
    if (/seoMetadata|keywords|purpose/.test(m)) warnings.push(m);
    else issues.push(m);
  });
  addCheck("metadata", metaIssues.filter((m) => !/seoMetadata|keywords|purpose/.test(m)).length === 0, metaIssues.length ? metaIssues.join("; ") : "ok");

  const priceIssues = validatePrice(payload);
  addCheck("pricing", priceIssues.length === 0, priceIssues[0] || "valid");
  if (payload.mrp != null && payload.price != null && Number(payload.mrp) < Number(payload.price)) {
    issues.push("MRP lower than selling price");
    checks.push({ name: "MRP vs price", passed: false, detail: "MRP must exceed price" });
  }

  const catName = typeof payload.category === "object" ? payload.category?.name : payload.category;
  if (catName && !/^electronics$/i.test(String(catName))) {
    addCheck("category", false, `category "${catName}" is not Electronics`);
  } else {
    addCheck("category", true, catName || "Electronics (default)");
  }

  if (!payload.subcategory) warnings.push("missing subcategory");
  if (!payload.images?.length && !payload.imageUrl) warnings.push("missing product images");

  const qualityScore = Math.max(0, Math.min(100, 100 - issues.length * 12 - warnings.length * 4));
  let approvalRecommendation = "approve";
  if (issues.length >= 3 || qualityScore < 45) approvalRecommendation = "reject";
  else if (issues.length >= 1 || warnings.length >= 3 || qualityScore < 70) approvalRecommendation = "review";

  return {
    qualityScore,
    validationReport: { issues, warnings, checks },
    approvalRecommendation,
    validatedAt: new Date()
  };
}

function prepareProductData(raw, options = {}) {
  const data = { ...raw };
  if (data.name) {
    data.slug = slugify(data.name);
    if (!data.imgKey) data.imgKey = data.slug;
  }
  if (data.brand) data.brand = String(data.brand).trim();
  if (data.price != null) data.price = Number(data.price);
  if (data.stock != null) data.stock = Number(data.stock);
  if (data.mrp != null) {
    data.mrp = Number(data.mrp);
    if (data.price && data.mrp > data.price) {
      data.discount = Math.round((1 - data.price / data.mrp) * 100);
    }
  }
  if (typeof data.highlights === "string") {
    data.highlights = data.highlights.split("\n").map((s) => s.trim()).filter(Boolean);
  }
  if (data.imgKey && (!data.images || !data.images.length)) {
    const ext = data.imageExt || ".jpg";
    data.images = [`/products/photos/${data.imgKey}${ext}`];
  }
  delete data.imageExt;

  if (options.applySeo !== false && data.name) {
    applySeoMetadata(data, options.categoryName || data.category);
  }

  return data;
}

module.exports = {
  prepareProductData,
  buildSeoMetadata,
  applySeoMetadata,
  runAiValidation
};
