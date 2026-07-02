require("dotenv").config();
const { chat, parseIntent, searchCatalog } = require("../services/aiAssistantService");
const { ELECTRONICS_SUBCATEGORIES, matchesSubcategory } = require("../services/ai/nluService");
const mongoose = require("mongoose");

const QUERIES = [
  { q: "Bluetooth earbuds under 5000", sub: "Earbuds", max: 5000 },
  { q: "Samsung phone under 25000", sub: "Smartphones", brand: "Samsung", max: 25000 },
  { q: "iPhone under 70000", sub: "Smartphones", brand: "Apple", max: 70000 },
  { q: "Gaming laptop under 80000", sub: "Laptops", max: 80000 },
  { q: "Bluetooth earbuds", sub: "Earbuds" },
  { q: "Sony headphones", sub: "Headphones", brand: "Sony" },
  { q: "Asus gaming laptop", sub: "Laptops", brand: "Asus" },
  { q: "Wi-Fi 6 router", sub: "Networking Devices", optional: true },
  { q: "Smart watch under 10000", sub: "Smart Watches", max: 10000 },
  { q: "DSLR camera", sub: "Cameras" },
  { q: "Mechanical keyboard", sub: "Computer Accessories" },
  { q: "Programming laptop", sub: "Laptops" },
  { q: "Office laptop", sub: "Laptops" },
  { q: "TV under 50000", sub: "Televisions", max: 50000 }
];

function assert(condition, msg) {
  if (!condition) throw new Error(msg);
}

async function testConversationMemory() {
  const history = [{ role: "user", content: "I need Sony headphones" }];
  const intent = parseIntent("Under 15000", history);
  assert(intent.subcategory === "Headphones", `memory subcategory expected Headphones, got ${intent.subcategory}`);
  assert(intent.brand === "Sony", `memory brand expected Sony, got ${intent.brand}`);
  assert(intent.maxPrice === 15000, `memory budget expected 15000, got ${intent.maxPrice}`);
  const products = await searchCatalog(intent, 5);
  assert(products.length > 0, "memory search returned no products");
  assert(products.every((p) => p.subcategory === "Headphones"), "memory search wrong subcategory");
  assert(products.every((p) => /sony/i.test(p.brand)), "memory search wrong brand");
  assert(products.every((p) => ELECTRONICS_SUBCATEGORIES.includes(p.subcategory)), "non-electronics product returned");
  console.log("PASS conversation memory: Sony headphones + budget");
}

async function testChatUniqueness() {
  const result = await chat("Gaming laptop under 80000", []);
  assert(result.reply && result.reply.length > 40, "chat reply too short");
  assert(result.products.length > 0, "chat returned no products");

  const names = result.products.slice(0, 3).map((p) => p.name);
  for (const name of names) {
    assert(result.reply.includes(name) || result.reply.includes(name.split(" ")[0]), `reply missing product ${name}`);
  }

  const paragraphs = result.reply.split(/\*\*[^*]+\*\*/).filter((s) => s.trim().length > 20);
  if (paragraphs.length >= 2) {
    assert(paragraphs[0].trim() !== paragraphs[1].trim(), "chat reply paragraphs are identical");
  }

  const productSnippets = names.map((name) => {
    const idx = result.reply.indexOf(name);
    return idx >= 0 ? result.reply.slice(idx, idx + 120) : "";
  }).filter(Boolean);
  const uniqueSnippets = new Set(productSnippets);
  assert(uniqueSnippets.size === productSnippets.length, "chat reply reuses same product paragraph");

  console.log("PASS chat() response uniqueness");
}

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  let pass = 0;

  for (const t of QUERIES) {
    const intent = parseIntent(t.q);
    const products = await searchCatalog(intent, 5);
    const okSub = !t.sub || products.every((p) => matchesSubcategory(p.subcategory, t.sub));
    const okBrand = !t.brand || products.every((p) => new RegExp(t.brand, "i").test(p.brand));
    const okPrice = !t.max || products.every((p) => p.price <= t.max);
    const okIntent = !t.sub || intent.subcategory === t.sub;
    const ok = t.optional
      ? okIntent && (products.length === 0 || (okSub && okBrand && okPrice))
      : products.length > 0 && okSub && okBrand && okPrice;
    const label = t.optional && products.length === 0 ? "SKIP (no catalog coverage)" : (ok ? "PASS" : "FAIL");
    console.log(label, t.q, "->", products.length, "items", intent.subcategory, intent.brand);
    if (ok) pass++;
  }

  await testConversationMemory();
  pass++;
  await testChatUniqueness();
  pass++;

  console.log(`\nAI search: ${pass}/${QUERIES.length + 2} passed`);
  await mongoose.disconnect();
  process.exit(pass === QUERIES.length + 2 ? 0 : 1);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
