/**
 * Semantic search intent tests — Phase 2.
 * Run: node tests/semanticSearchTest.js
 */
require("dotenv").config();
const mongoose = require("mongoose");
const { searchByIntent, buildIndexFromApprovedCatalog } = require("../services/productKnowledgeIndex");

const CASES = [
  {
    q: "Programming laptop",
    check: (products, intent) => {
      const okSub = products.every((p) => p.subcategory === "Laptops");
      const okPurpose = products.some((p) =>
        (p.purpose || []).some((x) => /programming/i.test(x)) ||
        (p.tags || []).some((t) => /programming|developer|coding|macbook|thinkpad/i.test(t))
      );
      return products.length > 0 && okSub && (okPurpose || intent.useCase === "programming");
    },
    label: "programming laptops"
  },
  {
    q: "Phone with best camera",
    check: (products, intent) => {
      const okSub = products.every((p) => p.subcategory === "Smartphones");
      const okCamera = products.some((p) =>
        (p.tags || []).some((t) => /camera|photography/i.test(t)) ||
        (p.purpose || []).some((x) => /photography/i.test(x)) ||
        JSON.stringify(p.specifications || {}).toLowerCase().includes("camera")
      );
      return products.length > 0 && okSub && okCamera && intent.useCase === "camera";
    },
    label: "camera-focused phones"
  },
  {
    q: "Gaming laptop under 80000",
    check: (products, intent) => {
      const okSub = products.every((p) => p.subcategory === "Laptops");
      const okPrice = products.every((p) => p.price <= 80000);
      const okGaming = products.some((p) =>
        (p.purpose || []).some((x) => /gaming/i.test(x)) ||
        (p.tags || []).some((t) => /gaming|rtx|rog|legion/i.test(t))
      );
      return products.length > 0 && okSub && okPrice && okGaming && intent.maxPrice === 80000;
    },
    label: "gaming laptops under budget"
  },
  {
    q: "Student laptop under 45000",
    check: (products, intent) => {
      const okSub = products.every((p) => p.subcategory === "Laptops");
      const okPrice = products.every((p) => p.price <= 45000);
      return products.length > 0 && okSub && okPrice && intent.useCase === "student";
    },
    label: "student laptops under budget"
  },
  {
    q: "Bluetooth earbuds under 5000",
    check: (products, intent) => {
      const okSub = products.every((p) => p.subcategory === "Earbuds");
      const okPrice = products.every((p) => p.price <= 5000);
      return products.length > 0 && okSub && okPrice && intent.maxPrice === 5000;
    },
    label: "budget earbuds"
  }
];

function assert(condition, msg) {
  if (!condition) throw new Error(msg);
}

async function run() {
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI required");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  const indexResult = await buildIndexFromApprovedCatalog();
  console.log("Index:", indexResult.upserted + "/" + indexResult.total, "products indexed\n");

  let passed = 0;

  for (const t of CASES) {
    const { products, intent, strategy } = await searchByIntent(t.q, { limit: 10 });
    const ok = t.check(products, intent);
    console.log(ok ? "PASS" : "FAIL", ":", t.q, "->", products.length, "results", t.label, strategy);
    console.log("  intent:", {
      subcategory: intent.subcategory,
      category: intent.category,
      useCase: intent.useCase,
      maxPrice: intent.maxPrice,
      sort: intent.sort
    });
    console.log("  top 3:");
    products.slice(0, 3).forEach((p, i) => {
      console.log("   ", i + 1 + ".", p.brand, p.name, "-", p.price, p.subcategory);
    });
    console.log("");
    if (ok) passed++;
    else assert(false, "Query failed: " + t.q);
  }

  console.log("Semantic search:", passed + "/" + CASES.length, "passed");
  await mongoose.disconnect();
  process.exit(passed === CASES.length ? 0 : 1);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
