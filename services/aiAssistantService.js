const { parseIntent } = require("./ai/nluService");
const { searchProducts, searchAlternatives } = require("./ai/productSearchService");
const { rankProducts } = require("./ai/productRanker");
const { generateReply } = require("./ai/responseGenerator");
const { logAiSession } = require("./ai/aiLogger");
const { formatPrice } = require("./ai/contextBuilder");
const { COMING_SOON } = require("../utils/verifiedImagePolicy");

const DEFAULT_SUGGESTIONS = [
  "Samsung phone under 25000",
  "iPhone under 70000",
  "Gaming laptop under 80000",
  "Programming laptop",
  "Sony headphones",
  "Bluetooth earbuds under 5000",
  "Smart watch under 10000",
  "DSLR camera",
  "TV under 50000",
  "Wi-Fi 6 router"
];

function summarizeProduct(p) {
  const img = p.imageVerified
    ? (p.productImages?.[0]?.url || p.images?.[0] || "")
    : COMING_SOON;
  return {
    id: String(p._id),
    name: p.name,
    brand: p.brand || "",
    model: p.model || "",
    subcategory: p.subcategory || "",
    price: p.price,
    priceLabel: formatPrice(p.price),
    category: p.category?.name || "",
    rating: p.ratingsAverage || 0,
    ratingCount: p.ratingsCount || 0,
    image: img,
    seller: p.seller?.shopName || p.seller?.name || "Marketplace seller",
    inStock: (p.stock ?? 0) > 0
  };
}

async function searchCatalog(intent, limit = 5) {
  const { products } = await searchProducts(intent, limit);
  const ranked = rankProducts(products, intent);
  return ranked.slice(0, limit);
}

async function chat(message, history = []) {
  const intent = parseIntent(message, history);

  if (intent.nonCatalog) {
    const reply = `I couldn't find an exact match for **"${message.trim()}"** in our catalog — that model doesn't appear to be in our 800-product inventory. I can suggest similar in-stock alternatives if you share your budget and priorities.`;
    logAiSession({
      query: message,
      intent,
      mongoFilter: null,
      products: [],
      prompt: reply,
      reply,
      mode: "no-catalog"
    });
    return {
      reply,
      products: [],
      mode: "no-catalog",
      intent: {
        subcategory: intent.subcategory,
        brand: intent.brand,
        maxPrice: intent.maxPrice,
        tags: intent.tags,
        useCase: intent.useCase
      },
      suggestions: DEFAULT_SUGGESTIONS
    };
  }

  if (intent.isGreeting) {
    const greeting = intent.clarification || { reply: "Welcome to SmartCart AI!", suggestions: [] };
    logAiSession({
      query: message,
      intent,
      mongoFilter: null,
      products: [],
      prompt: greeting.reply,
      reply: greeting.reply,
      mode: "greeting"
    });
    return {
      reply: greeting.reply,
      products: [],
      mode: "greeting",
      intent: {
        subcategory: null,
        brand: null,
        maxPrice: null,
        tags: [],
        useCase: null,
        vague: false
      },
      suggestions: greeting.suggestions || []
    };
  }

  if (intent.isOffTopic) {
    const offTopic = intent.clarification || { reply: "I'm SmartCart AI — your shopping assistant. What are you looking for?", suggestions: [] };
    logAiSession({
      query: message,
      intent,
      mongoFilter: null,
      products: [],
      prompt: offTopic.reply,
      reply: offTopic.reply,
      mode: "off_topic"
    });
    return {
      reply: offTopic.reply,
      products: [],
      mode: "off_topic",
      intent: {
        subcategory: null,
        brand: null,
        maxPrice: null,
        tags: [],
        useCase: null,
        vague: false
      },
      suggestions: offTopic.suggestions || []
    };
  }

  if (intent.vague) {
    const clarification = intent.clarification || { reply: "Could you share more details?", suggestions: DEFAULT_SUGGESTIONS };
    logAiSession({
      query: message,
      intent,
      mongoFilter: null,
      products: [],
      prompt: clarification.reply,
      reply: clarification.reply,
      mode: "clarification"
    });
    return {
      reply: clarification.reply,
      products: [],
      mode: "clarification",
      intent: {
        subcategory: intent.subcategory,
        brand: intent.brand,
        maxPrice: intent.maxPrice,
        tags: intent.tags,
        useCase: intent.useCase,
        vague: true
      },
      suggestions: clarification.suggestions || DEFAULT_SUGGESTIONS
    };
  }

  const { products: rawProducts, mongoFilter } = await searchProducts(intent, 8);
  let products = rankProducts(rawProducts, intent).slice(0, 5);
  let alternatives = [];

  if (intent.maxPrice != null) {
    products = products.filter((p) => p.price <= intent.maxPrice);
  }

  if (!products.length) {
    const altResult = await searchAlternatives(intent, 5);
    alternatives = rankProducts(altResult.products, intent).slice(0, 5);
    if (intent.maxPrice == null) {
      products = alternatives;
      alternatives = [];
    } else {
      alternatives = alternatives.filter((p) => p.price <= intent.maxPrice * 1.15);
    }
  } else if (intent.maxPrice != null) {
    const withinBudget = products.filter((p) => p.price <= intent.maxPrice);
    if (!withinBudget.length) {
      const altResult = await searchAlternatives(intent, 3);
      alternatives = rankProducts(altResult.products, intent)
        .filter((p) => p.price <= intent.maxPrice * 1.15)
        .slice(0, 3);
      products = [];
    } else {
      products = withinBudget;
    }
  }

  const { reply, mode, prompt } = await generateReply(message, intent, products, history, alternatives);
  const summaries = products.map(summarizeProduct);

  logAiSession({
    query: message,
    intent,
    mongoFilter,
    products,
    prompt,
    reply,
    mode
  });

  return {
    reply,
    products: summaries,
    mode,
    intent: {
      subcategory: intent.subcategory,
      brand: intent.brand,
      maxPrice: intent.maxPrice,
      tags: intent.tags,
      useCase: intent.useCase
    },
    suggestions: DEFAULT_SUGGESTIONS
  };
}

module.exports = { chat, parseIntent, searchCatalog };
