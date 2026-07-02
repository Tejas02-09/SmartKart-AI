require("dotenv").config();
const axios = require("axios");
const mongoose = require("mongoose");
const Product = require("../models/product");
const { compareProducts } = require("../services/ai/productRanker");
const BASE = process.env.BASE || `http://localhost:${process.env.PORT || 5001}`;
const DIMENSIONS = ["Display", "Processor", "Camera", "Battery", "Gaming", "Photography", "Value"];
function fail(msg) { console.log("\nSTEP 5: FAIL —", msg); process.exit(1); }
function pass(msg) { console.log("\nSTEP 5: PASS —", msg); }
async function waitForServer() {
  for (let i = 0; i < 20; i++) {
    try { await axios.get(`${BASE}/health`); return true; } catch { await new Promise(r => setTimeout(r, 500)); }
  }
  return false;
}
async function run() {
  console.log("Product Comparison Test —", BASE);
  if (!(await waitForServer())) fail("Backend not running on /health");
  const list = await axios.get(`${BASE}/products?limit=10`);
  const products = list.data.products || list.data.results || [];
  if (products.length < 2) fail("Need at least 2 catalog products");
  const phones = products.filter(p => p.subcategory === "Smartphones");
  const pair = phones.length >= 2 ? phones.slice(0, 2) : products.slice(0, 2);
  const ids = pair.map(p => p._id);
  const res = await axios.post(`${BASE}/ai/compare`, { productIds: ids });
  const data = res.data;
  if (!data.summary || !data.recommendation?.productId) fail("Missing summary or recommendation");
  if (!Array.isArray(data.matrix) || data.matrix.length !== DIMENSIONS.length) fail("Matrix dimension count mismatch");
  for (const dim of DIMENSIONS) {
    const row = data.matrix.find(r => r.dimension === dim);
    if (!row || !row.winner || !row.evidence) fail(`Missing matrix row for ${dim}`);
  }
  if (data.source !== "mongodb_specs_only") fail("Comparison must use MongoDB specs only");
  if (process.env.MONGO_URI) {
    await mongoose.connect(process.env.MONGO_URI);
    const docs = await Product.find({ _id: { $in: ids } }).lean();
    if (!compareProducts(docs).recommendation?.productName) fail("Local compareProducts failed");
    await mongoose.disconnect();
  }
  pass(`Compared ${pair.map(p => p.name).join(" vs ")} — recommendation: ${data.recommendation.productName}`);
  process.exit(0);
}
run().catch(e => fail(e.response?.data?.message || e.message));
