const { buildProductContext, buildMatchReason, pickFeatures, formatPrice } = require("./contextBuilder");

const OPENERS = [
  "Based on your request, here are curated picks from our 150-product catalog:",
  "I searched SmartCart and found these strong matches:",
  "Here is what fits your shopping intent right now:",
  "These catalog items align best with what you asked for:"
];

const PRODUCT_INTROS = [
  "Top recommendation",
  "Also worth considering",
  "Another solid option",
  "Budget-friendly pick",
  "Premium alternative"
];

function validateReplyAgainstCatalog(replyText, products) {
  if (!replyText || !products?.length) return false;
  const mentioned = products.some((p) => {
    const name = String(p.name || "");
    if (!name) return false;
    if (replyText.includes(name)) return true;
    const firstWord = name.split(/\s+/)[0];
    return firstWord.length >= 4 && replyText.includes(firstWord);
  });
  return mentioned;
}

function buildBudgetFollowUp(intent) {
  if (intent.maxPrice != null || !intent.subcategory) return "";
  return "\n\nShare your budget if you want me to narrow these picks further.";
}

async function callGemini(message, products, history, intent, contextText) {
  if (!products?.length || !contextText) return { text: null, prompt: null };

  const key = process.env.GEMINI_API_KEY;
  if (!key) return { text: null, prompt: contextText };

  const historyText = (history || [])
    .slice(-6)
    .map((h) => `${h.role === "user" ? "Customer" : "Assistant"}: ${h.content}`)
    .join("\n");

  const prompt = `You are SmartCart AI, an Indian e-commerce shopping assistant.

STRICT RULES:
1. ONLY recommend products from the catalog context below. Never invent products, prices, or specs.
2. If the catalog context is empty, say you cannot recommend anything — do NOT guess.
3. Write a UNIQUE paragraph for EACH product — never reuse the same sentence structure twice.
4. For every product mention include: exact name from context, price in ₹, rating, one feature highlight, and why it fits the customer.
5. Keep total reply under 180 words unless fewer than 3 products.
6. If alternatives are listed, mention they are slightly above budget.
7. Do not use generic filler like "great choice" for every item.
8. Every product name you mention MUST appear verbatim in the catalog context block.

Customer message: ${message}
Intent: subcategory=${intent.subcategory || "any"}, brand=${intent.brand || "any"}, maxBudget=${intent.maxPrice || "none"}, useCase=${intent.useCase || "general"}

Conversation history:
${historyText || "(none)"}

${contextText}

Write the assistant reply:`;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.55, maxOutputTokens: 512 }
      })
    });
    if (!res.ok) return { text: null, prompt };
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
    return { text, prompt };
  } catch {
    return { text: null, prompt };
  }
}

function buildProductParagraph(product, intent, index, isAlternative) {
  const label = PRODUCT_INTROS[Math.min(index, PRODUCT_INTROS.length - 1)];
  const features = pickFeatures(product);
  const featureLine = features[0] || "See full specs on the product page";
  const rating = product.ratingsAverage ? `${product.ratingsAverage.toFixed(1)}★` : "well-rated";
  const reason = buildMatchReason(product, intent, index);
  const altNote = isAlternative ? " (slightly above your stated budget)" : "";
  return `**${label} — ${product.name}**${altNote}: ${formatPrice(product.price)}, ${rating}. ${featureLine}. ${reason}.`;
}

function generateRuleBasedReply(message, intent, products, alternatives) {
  if (intent.vague && intent.clarification) {
    return { reply: intent.clarification.reply, mode: "clarification" };
  }

  if (!products.length && !alternatives?.length) {
    const budget = intent.maxPrice ? ` under ${formatPrice(intent.maxPrice)}` : "";
    const sub = intent.subcategory ? ` in ${intent.subcategory}` : "";
    const brand = intent.brand ? ` from ${intent.brand}` : "";
    return {
      reply: `I couldn't find exact matches${sub}${brand}${budget} in our catalog. Try adjusting your budget or browse categories on the Products page.`,
      mode: "smart"
    };
  }

  const opener = OPENERS[Math.abs(hashString(message)) % OPENERS.length];
  const lines = [opener, ""];

  products.forEach((p, i) => {
    lines.push(buildProductParagraph(p, intent, i, false));
  });

  if (!products.length && alternatives?.length) {
    lines.push("", "No exact budget matches — here are close alternatives within ~15% of your budget:");
    alternatives.forEach((p, i) => {
      lines.push(buildProductParagraph(p, intent, i, true));
    });
  } else if (products.length && alternatives?.length) {
    lines.push("", "If you can stretch the budget slightly, also consider:");
    alternatives.slice(0, 2).forEach((p, i) => {
      lines.push(buildProductParagraph(p, intent, i + products.length, true));
    });
  }

  if (products.length) {
    lines.push("", "Tap a product card below to compare specs or add to cart.");
    lines.push(buildBudgetFollowUp(intent));
  }

  return { reply: lines.join("\n").trim(), mode: "smart" };
}

function hashString(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}

async function generateReply(message, intent, products, history, alternatives = []) {
  const catalogProducts = products.length ? products : alternatives;

  if (intent.vague && intent.clarification && !catalogProducts.length) {
    return {
      reply: intent.clarification.reply,
      mode: "clarification",
      prompt: null
    };
  }

  if (!catalogProducts.length) {
    const budget = intent.maxPrice ? ` under ${formatPrice(intent.maxPrice)}` : "";
    const sub = intent.subcategory ? ` in ${intent.subcategory}` : "";
    const brand = intent.brand ? ` from ${intent.brand}` : "";
    return {
      reply: `I searched our electronics catalog but found no matches${sub}${brand}${budget}. Try adjusting your budget or browse categories on the Products page.`,
      mode: "no-catalog",
      prompt: null
    };
  }

  const contextText = buildProductContext(catalogProducts, intent);

  let geminiResult = { text: null, prompt: contextText };
  try {
    geminiResult = await callGemini(message, catalogProducts, history, intent, contextText);
  } catch (e) {
    console.warn("Gemini fallback:", e.message);
  }
  geminiResult = geminiResult || { text: null, prompt: contextText };

  if (geminiResult.text && validateReplyAgainstCatalog(geminiResult.text, catalogProducts)) {
    const followUp = buildBudgetFollowUp(intent);
    return {
      reply: geminiResult.text + followUp,
      mode: "gemini",
      prompt: geminiResult.prompt
    };
  }

  const fallback = generateRuleBasedReply(message, intent, products, alternatives);
  return { reply: fallback.reply, mode: fallback.mode, prompt: contextText };
}

module.exports = {
  generateReply,
  callGemini,
  generateRuleBasedReply,
  buildProductParagraph,
  validateReplyAgainstCatalog,
  buildBudgetFollowUp
};
