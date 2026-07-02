const fs = require("fs");
const path = require("path");

const LOG_DIR = path.join(__dirname, "..", "..", "logs");
const LOG_FILE = path.join(LOG_DIR, "ai-sessions.jsonl");

function safeSerialize(obj) {
  try {
    return JSON.stringify(obj, (_, v) => {
      if (v && typeof v === "object" && v._id) return String(v._id);
      return v;
    });
  } catch {
    return JSON.stringify({ error: "serialization_failed" });
  }
}

function logAiSession({ query, intent, mongoFilter, products, prompt, reply, mode }) {
  const entry = {
    ts: new Date().toISOString(),
    query,
    intent: intent ? {
      subcategory: intent.subcategory,
      brand: intent.brand,
      maxPrice: intent.maxPrice,
      useCase: intent.useCase,
      tags: intent.tags,
      vague: intent.vague
    } : null,
    mongoFilter,
    productCount: Array.isArray(products) ? products.length : 0,
    productIds: (products || []).slice(0, 5).map((p) => String(p._id || p.id)),
    promptLength: prompt ? String(prompt).length : 0,
    replyPreview: reply ? String(reply).slice(0, 200) : "",
    mode
  };

  console.log("[AI Session]", safeSerialize(entry));

  try {
    if (!fs.existsSync(LOG_DIR)) fs.mkdirSync(LOG_DIR, { recursive: true });
    fs.appendFileSync(LOG_FILE, `${safeSerialize(entry)}\n`, "utf8");
  } catch (err) {
    console.warn("[AI Logger] Could not append to ai-sessions.jsonl:", err.message);
  }

  return entry;
}

module.exports = { logAiSession, LOG_FILE };
