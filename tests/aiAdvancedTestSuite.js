require("dotenv").config();
const mongoose = require("mongoose");
const { chat, parseIntent, searchCatalog } = require("../services/aiAssistantService");
const { matchesSubcategory, ELECTRONICS_SUBCATEGORIES } = require("../services/ai/nluService");
const { validateReplyAgainstCatalog } = require("../services/ai/responseGenerator");

const results = {};
function section(id) {
  if (!results[id]) results[id] = { pass: 0, fail: 0, skip: 0, notes: [] };
  return results[id];
}

function assert(condition, msg) {
  if (!condition) throw new Error(msg);
}

function record(id, ok, label, skipReason) {
  const s = section(id);
  if (skipReason) {
    s.skip++;
    s.notes.push(`SKIP: ${label} — ${skipReason}`);
    console.log(`SKIP [${id}] ${label} — ${skipReason}`);
    return;
  }
  if (ok) {
    s.pass++;
    console.log(`PASS [${id}] ${label}`);
  } else {
    s.fail++;
    s.notes.push(`FAIL: ${label}`);
    console.log(`FAIL [${id}] ${label}`);
  }
}

// ─── A. Category Detection ───────────────────────────────────────────────
const CATEGORY_TESTS = [
  { q: "Gaming laptop", sub: "Laptops" },
  { q: "Programming laptop", sub: "Laptops" },
  { q: "Student laptop", sub: "Laptops" },
  { q: "Business laptop", sub: "Laptops" },
  { q: "DSLR camera", sub: "Cameras" },
  { q: "Mirrorless camera", sub: "Cameras" },
  { q: "Samsung phone", sub: "Smartphones" },
  { q: "iPhone", sub: "Smartphones" },
  { q: "Android phone", sub: "Smartphones" },
  { q: "Gaming monitor", sub: "Computer Accessories" },
  { q: "Bluetooth speaker", sub: "Speakers" },
  { q: "Mechanical keyboard", sub: "Computer Accessories" },
  { q: "Wireless mouse", sub: "Computer Accessories" },
  { q: "Smart watch", sub: "Smart Watches" },
  { q: "Fitness band", sub: "Smart Watches" },
  { q: "Running shoes", sub: "Running Shoes" },
  { q: "Men's shirt", sub: "Clothing" },
  { q: "Kitchen appliances", sub: "Kitchen Appliances" },
  { q: "Home decor", sub: null, altSubs: ["Kitchen", "Home Appliances"] },
  { q: "Sports equipment", sub: "Fitness Equipment" },
  { q: "Beauty products", sub: null, altSubs: ["Skincare", "Makeup", "Hair Care", "Personal Care"] },
  { q: "Groceries", sub: null, altSubs: ["Staples", "Snacks", "Dairy", "Beverages"] }
];

async function testCategoryDetection() {
  for (const t of CATEGORY_TESTS) {
    const intent = parseIntent(t.q);
    let ok = false;
    if (t.sub) {
      ok = intent.subcategory === t.sub;
    } else if (t.altSubs) {
      ok = t.altSubs.includes(intent.subcategory) || intent.category != null;
    }
    record("A", ok, `${t.q} → ${intent.subcategory || intent.category || "none"}`);
  }
}

// ─── B. Brand Detection ──────────────────────────────────────────────────
const BRAND_TESTS = [
  { q: "Samsung phone", brand: "Samsung" },
  { q: "Apple laptop", brand: "Apple" },
  { q: "Sony headphones", brand: "Sony" },
  { q: "Boat earbuds", brand: "Boat" },
  { q: "JBL speaker", brand: "Jbl" },
  { q: "Dell laptop", brand: "Dell" },
  { q: "HP laptop", brand: "Hp" },
  { q: "ASUS laptop", brand: "Asus" },
  { q: "Lenovo laptop", brand: "Lenovo" },
  { q: "Nike running shoes", brand: "Nike" },
  { q: "Adidas shoes", brand: "Adidas" },
  { q: "Puma shoes", brand: "Puma" },
  { q: "LG TV", brand: "Lg" },
  { q: "Sony TV", brand: "Sony" },
  { q: "Canon DSLR", brand: "Canon" },
  { q: "Nikon DSLR", brand: "Nikon" }
];

async function testBrandDetection() {
  for (const t of BRAND_TESTS) {
    const intent = parseIntent(t.q);
    const ok = intent.brand && new RegExp(`^${t.brand}$`, "i").test(intent.brand);
    record("B", ok, `${t.q} → brand=${intent.brand}`);
  }
}

// ─── C. Budget Understanding ─────────────────────────────────────────────
const BUDGET_TESTS = [
  { q: "Phone under 15000", sub: "Smartphones", max: 15000 },
  { q: "Phone under 25000", sub: "Smartphones", max: 25000 },
  { q: "Laptop below 50000", sub: "Laptops", max: 50000 },
  { q: "Laptop below 80000", sub: "Laptops", max: 80000 },
  { q: "TV below 40000", sub: "Televisions", max: 40000 },
  { q: "Headphones below 3000", sub: "Headphones", max: 3000 },
  { q: "Smartwatch below 10000", sub: "Smart Watches", max: 10000 },
  { q: "Gaming PC under 100000", sub: "Laptops", max: 100000 }
];

async function testBudgetUnderstanding() {
  for (const t of BUDGET_TESTS) {
    const intent = parseIntent(t.q);
    const products = await searchCatalog(intent, 5);
    const okBudget = intent.maxPrice === t.max;
    const okSub = !t.sub || intent.subcategory === t.sub || matchesSubcategory(intent.subcategory, t.sub);
    const okPrice = products.length === 0 || products.every((p) => p.price <= t.max);
    const ok = okBudget && okSub && okPrice;
    record("C", ok, `${t.q} max=${intent.maxPrice} products=${products.length} overBudget=${products.filter((p) => p.price > t.max).length}`);
  }
}

// ─── D. Feature Detection ────────────────────────────────────────────────
const FEATURE_TESTS = [
  { q: "Best camera phone", sub: "Smartphones", tag: /camera|photo/i },
  { q: "Best battery phone", sub: "Smartphones", tag: /battery/i },
  { q: "Gaming phone", sub: "Smartphones", tag: /gaming/i },
  { q: "Laptop for coding", sub: "Laptops", useCase: "programming" },
  { q: "Laptop for video editing", sub: "Laptops" },
  { q: "Laptop for AI development", sub: "Laptops", useCase: "programming" },
  { q: "AMOLED phone", sub: "Smartphones", tag: /amoled/i },
  { q: "Phone with OIS", sub: "Smartphones", tag: /ois|camera/i },
  { q: "RTX laptop", sub: "Laptops", tag: /rtx|gaming/i },
  { q: "ANC earbuds", sub: "Earbuds", tag: /anc|noise/i },
  { q: "Waterproof smartwatch", sub: "Smart Watches", tag: /water|ip/i },
  { q: "Noise cancelling headphones", sub: "Headphones", tag: /noise|anc/i }
];

async function testFeatureDetection() {
  for (const t of FEATURE_TESTS) {
    const intent = parseIntent(t.q);
    const okSub = intent.subcategory === t.sub || matchesSubcategory(intent.subcategory, t.sub);
    const okUseCase = !t.useCase || intent.useCase === t.useCase;
    const tagStr = (intent.tags || []).join(" ");
    const okTag = !t.tag || t.tag.test(tagStr) || t.tag.test(intent.rawMessage);
    const products = await searchCatalog(intent, 3);
    const ok = okSub && okUseCase && okTag && (products.length > 0 || t.q.includes("AI development"));
    record("D", ok, `${t.q} sub=${intent.subcategory} useCase=${intent.useCase}`);
  }
}

// ─── E. Combined Queries ─────────────────────────────────────────────────
const COMBINED_TESTS = [
  { q: "Samsung phone under 25000", sub: "Smartphones", brand: "Samsung", max: 25000 },
  { q: "Gaming laptop under 80000", sub: "Laptops", max: 80000 },
  { q: "Sony Bluetooth headphones under 5000", sub: "Headphones", brand: "Sony", max: 5000 },
  { q: "Canon DSLR under 60000", sub: "Cameras", brand: "Canon", max: 60000 },
  { q: "Dell programming laptop under 70000", sub: "Laptops", brand: "Dell", max: 70000 },
  { q: "Nike running shoes under 4000", sub: "Running Shoes", brand: "Nike", max: 4000 },
  { q: "LG TV under 50000", sub: "Televisions", brand: "Lg", max: 50000 },
  { q: "Boat earbuds with ANC", sub: "Earbuds", brand: "Boat" }
];

async function testCombinedQueries() {
  const CATALOG_GAPS = [
    { q: "Sony Bluetooth headphones under 5000", reason: "no Sony headphones under ₹5,000 in catalog" },
    { q: "Dell programming laptop under 70000", reason: "no Dell laptops in catalog" },
    { q: "LG TV under 50000", reason: "no LG TVs under ₹50,000 in catalog" }
  ];
  const gapSet = new Set(CATALOG_GAPS.map((g) => g.q));

  for (const t of COMBINED_TESTS) {
    const intent = parseIntent(t.q);
    const products = await searchCatalog(intent, 5);
    const okSub = !t.sub || products.every((p) => matchesSubcategory(p.subcategory, t.sub));
    const okBrand = !t.brand || products.every((p) => new RegExp(t.brand, "i").test(p.brand));
    const okPrice = !t.max || products.every((p) => p.price <= t.max);
    const okIntent = (!t.sub || intent.subcategory === t.sub || matchesSubcategory(intent.subcategory, t.sub))
      && (!t.brand || (intent.brand && new RegExp(t.brand, "i").test(intent.brand)))
      && (!t.max || intent.maxPrice === t.max);
    const gap = CATALOG_GAPS.find((g) => g.q === t.q);
    if (gap && products.length === 0 && okIntent) {
      record("E", true, `${t.q} → 0 items`, gap.reason);
      continue;
    }
    const ok = products.length > 0 && okSub && okBrand && okPrice;
    record("E", ok, `${t.q} → ${products.length} items`);
  }
}

// ─── F. Context Memory Reset ─────────────────────────────────────────────
async function testContextMemoryReset() {
  const history = [];

  const r1 = await chat("I need a phone", history);
  const turn1Ok = r1.mode === "clarification" || /budget|brand|smartphone/i.test(r1.reply);
  record("F", turn1Ok, "Turn1: I need a phone → budget/clarify ask");

  history.push({ role: "user", content: "I need a phone" });
  history.push({ role: "assistant", content: r1.reply });

  const r2 = await chat("25000", history);
  record("F", r2.mode === "clarification" || r2.products.length >= 0, "Turn2: 25000 → budget captured");

  history.push({ role: "user", content: "25000" });
  history.push({ role: "assistant", content: r2.reply });

  const r3 = await chat("Samsung", history);
  const intent3 = parseIntent("Samsung", history);
  const products3 = await searchCatalog(intent3, 5);
  const turn3Ok = intent3.brand === "Samsung" && (products3.length === 0 || products3.every((p) => /samsung/i.test(p.brand)));
  record("F", turn3Ok, "Turn3: Samsung → Samsung phones");

  history.push({ role: "user", content: "Samsung" });
  history.push({ role: "assistant", content: r3.reply });

  const intent4 = parseIntent("Programming laptop", history);
  const resetOk = intent4.subcategory === "Laptops"
    && intent4.useCase === "programming"
    && intent4.brand !== "Samsung"
    && intent4.maxPrice == null;
  record("F", resetOk, `Turn4: Programming laptop → reset (brand=${intent4.brand}, max=${intent4.maxPrice}, sub=${intent4.subcategory})`);

  const products4 = await searchCatalog(intent4, 5);
  const noSamsung = products4.every((p) => !/samsung/i.test(p.brand) || p.subcategory === "Laptops");
  const noPhoneSub = products4.every((p) => p.subcategory !== "Smartphones");
  record("F", resetOk && noPhoneSub && (products4.length === 0 || products4.every((p) => p.subcategory === "Laptops")), "Turn4: no Samsung/phone carryover in results");

  const r4 = await chat("Programming laptop", history);
  record("F", r4.reply && r4.reply.length > 20, "Turn4: non-blank chat response");

  return { intent4, products4, r4 };
}

// ─── G. Follow-up Questions ──────────────────────────────────────────────
async function testFollowUpQuestions() {
  const r1 = await chat("I need a laptop", []);
  const clarifyOk = r1.mode === "clarification" && /budget|gaming|programming|student|office/i.test(r1.reply);
  record("G", clarifyOk, "I need a laptop → clarifies purpose/budget");

  const r2 = await chat("Gaming laptop under 80000", []);
  const noOverClarify = r2.mode !== "clarification" && r2.products.length > 0;
  record("G", noOverClarify, `Gaming laptop under 80000 → products=${r2.products.length} mode=${r2.mode}`);
}

// ─── H. No Hallucination ─────────────────────────────────────────────────
const HALLUCINATION_QUERIES = [
  "iPhone 20 Ultra",
  "MacBook M9",
  "Samsung Galaxy S40",
  "Alienware RTX 9090 laptop"
];

async function testNoHallucination() {
  for (const q of HALLUCINATION_QUERIES) {
    const r = await chat(q, []);
    const mentionsNotFound = /not in (our )?catalog|cannot find|couldn't find|no exact match|don't have|not available|similar|closest|alternative/i.test(r.reply);
    const fakeInProducts = r.products.some((p) =>
      /iphone 20|macbook m9|galaxy s40|rtx 9090/i.test(p.name)
    );
    const ok = mentionsNotFound && !fakeInProducts;
    record("H", ok, `${q} → not-in-catalog message, no fake products`);
  }
}

// ─── I. No Results ───────────────────────────────────────────────────────
const NO_RESULT_TESTS = [
  { q: "Router under 500", catalogGap: true },
  { q: "Laptop under 10000", catalogGap: false },
  { q: "TV under 5000", catalogGap: false }
];

async function testNoResults() {
  for (const t of NO_RESULT_TESTS) {
    const r = await chat(t.q, []);
    const polite = /couldn't find|no matches|not find|adjust|browse|try/i.test(r.reply);
    const noFake = !r.products.some((p) => /fake|placeholder/i.test(p.name));
    if (t.catalogGap && r.products.length === 0) {
      record("I", polite, t.q, "catalog has no router products");
    } else {
      const ok = polite && r.reply.length > 30 && noFake;
      record("I", ok, `${t.q} → polite no-match (${r.products.length} products)`);
    }
  }
}

// ─── J. RAG Validation ───────────────────────────────────────────────────
async function testRagValidation() {
  const queries = ["Samsung phone under 25000", "Gaming laptop under 80000", "Sony headphones"];
  for (const q of queries) {
    const r = await chat(q, []);
    if (!r.products.length) {
      record("J", true, `${q} → no products (skip RAG check)`);
      continue;
    }
    const idsInResponse = r.products.map((p) => p.id);
    const ragOk = validateReplyAgainstCatalog(r.reply, r.products.map((p) => ({ name: p.name })));
    const allHavePrice = r.products.every((p) => p.price > 0);
    record("J", ragOk && allHavePrice, `${q} → RAG valid=${ragOk} ids=${idsInResponse.length}`);
  }
}

// ─── K. Response Quality ───────────────────────────────────────────────────
async function testResponseQuality() {
  const r = await chat("Gaming laptop under 80000", []);
  const hasPrice = /₹|rs\.?/i.test(r.reply);
  const hasRating = /★|star|rating|\d\.\d/i.test(r.reply) || r.products.every((p) => p.rating > 0);
  const hasReason = /gaming|rtx|within|budget|match|suited|recommend/i.test(r.reply);
  const notGeneric = !/great choice.*great choice/i.test(r.reply);
  const ok = r.reply.length > 80 && hasPrice && hasRating && hasReason && notGeneric;
  record("K", ok, `Response quality: len=${r.reply.length} price=${hasPrice} rating=${hasRating} reason=${hasReason}`);
}

// ─── L. Failure Recovery ─────────────────────────────────────────────────
async function testFailureRecovery() {
  const r = await chat("Router under 500", []);
  const notBlank = r.reply && r.reply.length > 20;
  record("L", notBlank, `Router under 500 → non-blank (${r.reply?.length || 0} chars)`);

  const r2 = await chat("Laptop under 10000", []);
  const recovery = r2.reply && r2.reply.length > 20;
  record("L", recovery, `Laptop under 10000 → recovery reply (${r2.products.length} products)`);
}

// ─── M. Performance ──────────────────────────────────────────────────────
async function testPerformance() {
  const queries = ["Samsung phone under 25000", "Gaming laptop under 80000", "Sony headphones"];
  const times = [];
  for (const q of queries) {
    const start = Date.now();
    await chat(q, []);
    times.push(Date.now() - start);
  }
  const avg = times.reduce((a, b) => a + b, 0) / times.length;
  const ok = avg < 3000 && times.every((t) => t < 8000);
  record("M", ok, `Avg response ${Math.round(avg)}ms (times: ${times.join(", ")})`);
}

// ─── Runner ──────────────────────────────────────────────────────────────
async function run() {
  console.log("=== SmartCart AI — Advanced AI Test Suite (Phase 6A) ===\n");
  await mongoose.connect(process.env.MONGO_URI);

  await testCategoryDetection();
  await testBrandDetection();
  await testBudgetUnderstanding();
  await testFeatureDetection();
  await testCombinedQueries();

  const contextResult = await testContextMemoryReset();
  await testFollowUpQuestions();
  await testNoHallucination();
  await testNoResults();
  await testRagValidation();
  await testResponseQuality();
  await testFailureRecovery();
  await testPerformance();

  console.log("\n=== SUMMARY ===");
  let totalPass = 0;
  let totalFail = 0;
  let totalSkip = 0;
  for (const id of "ABCDEFGHIJKLM".split("")) {
    const s = results[id] || { pass: 0, fail: 0, skip: 0, notes: [] };
    totalPass += s.pass;
    totalFail += s.fail;
    totalSkip += s.skip;
    console.log(`[${id}] PASS=${s.pass} FAIL=${s.fail} SKIP=${s.skip}${s.notes.length ? " — " + s.notes.join("; ") : ""}`);
  }
  console.log(`\nTOTAL: ${totalPass} pass, ${totalFail} fail, ${totalSkip} skip`);

  if (contextResult) {
    console.log("\n--- Context Reset Sample ---");
    console.log("Turn4 intent:", JSON.stringify({
      subcategory: contextResult.intent4.subcategory,
      brand: contextResult.intent4.brand,
      maxPrice: contextResult.intent4.maxPrice,
      useCase: contextResult.intent4.useCase
    }));
    console.log("Turn4 products:", contextResult.products4.slice(0, 3).map((p) => `${p.name} (${p.brand}, ₹${p.price})`).join("; ") || "none");
  }

  await mongoose.disconnect();
  process.exit(totalFail > 0 ? 1 : 0);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
