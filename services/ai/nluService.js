const ELECTRONICS_SUBCATEGORIES = [
  "Smartphones", "Laptops", "Tablets", "Smart Watches", "Earbuds", "Headphones",
  "Speakers", "Cameras", "Televisions", "Gaming Consoles", "Computer Accessories",
  "Storage Devices", "Networking Devices", "Monitors", "Accessories"
];

const SUBCATEGORY_TO_CATEGORY = {
  Smartphones: "Electronics", Laptops: "Electronics", Tablets: "Electronics",
  "Smart Watches": "Electronics", Earbuds: "Electronics", Headphones: "Electronics",
  Speakers: "Electronics", Cameras: "Electronics", Televisions: "Electronics",
  "Gaming Consoles": "Electronics", "Computer Accessories": "Electronics",
  "Storage Devices": "Electronics", "Networking Devices": "Electronics",
  Monitors: "Electronics", Accessories: "Electronics", Keyboards: "Electronics", Mouse: "Electronics",
  Printers: "Electronics",
  "Running Shoes": "Fashion", "Casual Shoes": "Fashion", Clothing: "Fashion",
  Backpacks: "Fashion", Handbags: "Fashion",
  "Home Appliances": "Home & Kitchen", "Kitchen Appliances": "Home & Kitchen", Kitchen: "Home & Kitchen",
  Skincare: "Beauty & Personal Care", "Hair Care": "Beauty & Personal Care",
  Makeup: "Beauty & Personal Care", "Personal Care": "Beauty & Personal Care",
  Sportswear: "Sports & Fitness", "Fitness Equipment": "Sports & Fitness",
  Staples: "Grocery", Snacks: "Grocery", Dairy: "Grocery", Beverages: "Grocery"
};

function categoryForSubcategory(subcategory) {
  return SUBCATEGORY_TO_CATEGORY[subcategory] || null;
}

/** Maps NLU intent subcategories to catalog DB subcategory values. */
const SUBCATEGORY_ALIASES = {
  "Computer Accessories": ["Computer Accessories", "Accessories", "Monitors"],
  "Networking Devices": ["Networking Devices"]
};

function resolveSubcategories(intentSub) {
  if (!intentSub) return null;
  return SUBCATEGORY_ALIASES[intentSub] || [intentSub];
}

function matchesSubcategory(productSub, intentSub) {
  if (!intentSub) return true;
  return resolveSubcategories(intentSub).includes(productSub);
}

const SUBCATEGORY_KEYWORDS = {
  Smartphones: ["smartphone", "smart phone", "mobile", "mobile phone", "iphone", "android phone", "5g phone", "phone", "camera phone"],
  Laptops: ["laptop", "notebook", "macbook", "ultrabook", "chromebook", "gaming laptop", "student laptop"],
  Tablets: ["tablet", "ipad", "tab "],
  "Smart Watches": ["smart watch", "smartwatch", "fitness band", "fitness tracker"],
  Headphones: ["headphone", "headphones", "over-ear", "over ear", "headset"],
  Earbuds: ["earbud", "earbuds", "ear bud", "tws", "airpods", "bluetooth earbuds", "wireless earbuds"],
  Speakers: ["speaker", "bluetooth speaker", "soundbar", "portable speaker"],
  Cameras: ["camera", "dslr", "mirrorless", "gopro", "action camera"],
  Televisions: ["tv", "television", "smart tv", "oled tv", "qled"],
  "Gaming Consoles": ["gaming console", "playstation", "ps5", "xbox", "nintendo switch", "console"],
  "Computer Accessories": ["monitor", "display screen", "gaming monitor", "keyboard", "mechanical keyboard", "mouse", "gaming mouse", "webcam", "docking station", "printer"],
  "Storage Devices": ["ssd", "hard drive", "storage", "pen drive", "usb drive", "external drive", "portable ssd"],
  "Networking Devices": ["router", "wifi router", "wi-fi router", "mesh router", "access point", "networking", "modem", "range extender"],
  "Running Shoes": ["running shoes", "running sneakers", "marathon shoes", "jogging shoes"],
  "Casual Shoes": ["casual shoes", "sneakers", "trainers", "everyday shoes"],
  Clothing: ["clothing", "shirt", "jeans", "hoodie", "t-shirt", "dress", "kurta", "jacket"],
  Backpacks: ["backpack", "backpacks", "daypack", "laptop bag"],
  Handbags: ["handbag", "handbags", "tote", "crossbody", "sling bag"],
  "Home Appliances": ["home decor", "air conditioner", "ac unit", "vacuum", "air purifier", "washing machine", "geyser"],
  "Kitchen Appliances": ["kitchen appliances", "air fryer", "mixer grinder", "pressure cooker", "induction", "toaster", "microwave"],
  Kitchen: ["cookware", "dinner set", "flask", "kitchen utensils", "storage containers"],
  Skincare: ["beauty products", "beauty product", "skincare", "face wash", "moisturizer", "sunscreen", "serum", "body wash"],
  "Hair Care": ["shampoo", "conditioner", "hair oil", "hair mask", "hair care"],
  Makeup: ["makeup", "foundation", "lipstick", "compact", "mascara"],
  "Personal Care": ["toothpaste", "razor", "deodorant", "soap", "personal care"],
  Sportswear: ["sportswear", "training tee", "gym wear", "running shorts", "sports clothing"],
  "Fitness Equipment": ["sports equipment", "dumbbell", "yoga mat", "resistance band", "badminton", "football", "fitness equipment"],
  Staples: ["dal", "atta", "rice", "oil", "staples", "groceries"],
  Snacks: ["snacks", "chips", "noodles", "cookies", "biscuits"],
  Dairy: ["milk", "dairy", "curd", "butter", "cheese"],
  Beverages: ["juice", "tea", "coffee", "beverage", "drinks"]
};

const NON_ELECTRONICS_PATTERN = /\b(grocery|groceries|food|snacks|milk|dal|atta)\b/i;

const BRAND_KEYWORDS = [
  "apple", "samsung", "sony", "canon", "nikon", "lg", "hp", "dell", "lenovo",
  "asus", "acer", "msi", "razer", "logitech", "bose", "jbl", "google", "oneplus", "xiaomi", "realme",
  "vivo", "oppo", "nothing", "garmin", "fitbit", "tcl", "panasonic", "microsoft", "nintendo",
  "tp-link", "netgear", "d-link", "ubiquiti", "valve", "sandisk", "kingston", "corsair", "hyperx",
  "nike", "adidas", "puma", "levi", "dove", "philips", "prestige", "maggi", "amul", "tata", "boat"
];

const VAGUE_LAPTOP_TERMS = /\b(laptop|notebook|macbook)\b/i;
const VAGUE_PHONE_TERMS = /\b(phone|smartphone|mobile)\b/i;
const STOP_WORDS = new Set([
  "show", "find", "need", "want", "looking", "recommend", "suggest", "best", "good", "some", "please",
  "help", "with", "the", "for", "and", "prefer", "like", "would", "could", "give", "me", "any", "get"
]);

const USE_CASE_TAGS = {
  gaming: ["gaming", "gaming laptop", "rtx", "esports", "fps", "rog", "legion"],
  programming: ["programming", "developer", "coding", "compile", "ide", "software development"],
  office: ["office", "business", "corporate", "productivity", "work"],
  student: ["student", "college", "school", "study", "budget laptop"]
};

function parseAmount(raw, suffix) {
  let n = Number(String(raw).replace(/,/g, ""));
  if (!Number.isFinite(n)) return null;
  const s = (suffix || "").toLowerCase();
  if (s === "k") n *= 1000;
  if (s === "l" || s === "lac" || s === "lakh") n *= 100000;
  return Math.round(n);
}

function titleCaseBrand(brand) {
  if (!brand) return null;
  const lower = brand.toLowerCase();
  if (lower === "levi") return "Levi's";
  if (lower === "h&m") return "H&M";
  return brand.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

function extractBudget(text) {
  const patterns = [
    /(?:under|below|max(?:imum)?|upto|up to|within|less than)\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)\s*(k|l|lac|lakh)?/i,
    /budget\s*(?:of|is|:)?\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)\s*(k|l|lac|lakh)?/i,
    /(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)\s*(k|l|lac|lakh)?\s*(?:budget|max|under|below)/i,
    /([\d,]+(?:\.\d+)?)\s*(k|l|lac|lakh)\s*(?:budget|under|max|range)/i
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m) return parseAmount(m[1], m[2]);
  }
  return null;
}

function extractBareBudgetNumber(text, history = []) {
  const trimmed = String(text || "").trim();
  if (!/^(?:₹|rs\.?|inr)?\s*[\d,]{4,7}\s*$/i.test(trimmed)) return null;
  const num = parseAmount(trimmed.replace(/^(?:₹|rs\.?|inr)\s*/i, "").replace(/,/g, ""), null);
  if (num == null || num < 1000) return null;
  const context = (history || [])
    .filter((h) => h && (h.role === "user" || h.role === "assistant"))
    .slice(-6)
    .map((h) => h.content)
    .join(" ")
    .toLowerCase();
  if (/\b(budget|phone|smartphone|laptop|tv|headphones|under|₹|rs)\b/i.test(context)) return num;
  return null;
}

function keywordMatches(lower, keyword) {
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b${escaped}\\b`, "i").test(lower);
}

function detectNonCatalogProduct(text) {
  const lower = String(text || "").toLowerCase();
  if (/iphone\s*(1[7-9]|[2-9]\d)\b/i.test(lower)) return true;
  if (/iphone\s*\d{2}\s*ultra\b/i.test(lower)) return true;
  if (/macbook\s*m(4|5|6|7|8|9)\b/i.test(lower)) return true;
  if (/galaxy\s*s(3[5-9]|[4-9]\d)\b/i.test(lower)) return true;
  if (/rtx\s*9090\b/i.test(lower)) return true;
  if (/alienware\s+rtx\s*\d{4}\b/i.test(lower) && !/rtx\s*(40[56789]|50\d{2})\b/i.test(lower)) return true;
  return false;
}

function detectSubcategory(text, lower) {
  if (/\bgaming pc\b|\bgaming computer\b/i.test(text)) {
    return { subcategory: "Laptops", tags: ["gaming pc", "gaming"], useCase: "gaming" };
  }
  if (/\bgaming laptop\b/i.test(text)) return { subcategory: "Laptops", tags: ["gaming laptop", "gaming"], useCase: "gaming" };
  if (/\bprogramming laptop\b|\bcoding laptop\b|\bdeveloper laptop\b/i.test(text)) {
    return { subcategory: "Laptops", tags: ["programming", "developer", "coding", "laptop"], useCase: "programming" };
  }
  if (/\bstudent laptop\b|\blaptop for (?:college|students|studying)\b/i.test(text)) {
    return { subcategory: "Laptops", tags: ["student", "student laptop", "budget"], useCase: "student" };
  }
  if (/\boffice laptop\b|\bbusiness laptop\b|\bwork laptop\b/i.test(text)) {
    return { subcategory: "Laptops", tags: ["office", "business", "productivity", "laptop"], useCase: "office" };
  }
  if (/\bcamera phone\b|\bphone with (?:good|best|great) camera\b/i.test(text)) {
    return { subcategory: "Smartphones", tags: ["camera phone", "photography", "camera"], useCase: "camera" };
  }
  if (/\bdslr\b/i.test(text)) return { subcategory: "Cameras", tags: ["dslr"] };
  if (/\bnoise cancel(?:l)?ing headphones\b|\banc headphones\b/i.test(text)) {
    return { subcategory: "Headphones", tags: ["noise cancelling", "anc", "headphones"] };
  }
  if (/\bheadphones?\b|\bover-ear\b|\bover ear\b/i.test(lower)) {
    return { subcategory: "Headphones", tags: ["headphones"] };
  }
  if (/\bbluetooth earbuds\b/i.test(text)) return { subcategory: "Earbuds", tags: ["bluetooth earbuds"] };
  if (/\bboat\b.*\bearbuds?\b|\bearbuds?\b.*\bboat\b/i.test(text)) {
    return { subcategory: "Earbuds", brand: "Boat", tags: ["boat", "earbuds"] };
  }
  if (/\bsony headphones\b/i.test(text)) return { subcategory: "Headphones", brand: "Sony", tags: ["sony", "headphones"] };
  if (/\bsamsung\b.*\bphone\b/i.test(text) || /\bsamsung phone\b/i.test(text)) {
    return { subcategory: "Smartphones", brand: "Samsung", tags: ["samsung", "smartphone"] };
  }
  if (/\biphone\b/i.test(text)) return { subcategory: "Smartphones", brand: "Apple", tags: ["iphone", "apple"] };
  if (/\bwi-?fi\s*\d*\s*router\b|\bwifi router\b|\brouter under\b|\bmesh router\b/i.test(text)) {
    return { subcategory: "Networking Devices", tags: ["router", "wifi", "wi-fi", "networking"] };
  }

  for (const [sub, words] of Object.entries(SUBCATEGORY_KEYWORDS)) {
    const hit = words.find((w) => keywordMatches(lower, w));
    if (hit) return { subcategory: sub, tags: [hit] };
  }
  return { subcategory: null, tags: [] };
}

function detectBrand(lower) {
  for (const brand of BRAND_KEYWORDS) {
    if (lower.includes(brand)) return titleCaseBrand(brand);
  }
  return null;
}

function detectUseCaseTags(lower) {
  const tags = [];
  if (/\bgaming\b|\brtx\b|\besports\b/i.test(lower)) tags.push(...USE_CASE_TAGS.gaming);
  if (/\bprogramming\b|\bcoding\b|\bdeveloper\b|\bsoftware dev|\bai development\b|\bmachine learning\b/i.test(lower)) {
    tags.push(...USE_CASE_TAGS.programming);
  }
  if (/\boffice\b|\bbusiness\b|\bwork\b|\bproductivity\b/i.test(lower)) tags.push(...USE_CASE_TAGS.office);
  if (/\bstudent\b|\bcollege\b|\bschool\b|\bstudying\b/i.test(lower)) tags.push(...USE_CASE_TAGS.student);
  return [...new Set(tags)];
}

function buildBaseIntent(message) {
  const text = String(message || "").trim();
  const lower = text.toLowerCase();
  const intent = {
    rawMessage: text,
    keywords: text,
    sort: "rating",
    maxPrice: null,
    minPrice: null,
    category: null,
    subcategory: null,
    brand: null,
    tags: [],
    gender: null,
    useCase: null,
    vague: false,
    clarification: null,
    nonCatalog: false
  };

  intent.nonCatalog = detectNonCatalogProduct(text);
  intent.maxPrice = extractBudget(text);
  if (/\b(cheapest|lowest price|affordable|cheap|budget-friendly)\b/i.test(text)) intent.sort = "cheap";
  if (/\b(best rated|top rated|highest rated|popular|trending)\b/i.test(text)) intent.sort = "rating";

  const sub = detectSubcategory(text, lower);
  intent.subcategory = sub.subcategory;
  if (sub.brand) intent.brand = sub.brand;
  if (sub.useCase) intent.useCase = sub.useCase;
  intent.tags.push(...(sub.tags || []));

  if (!intent.brand) intent.brand = detectBrand(lower);

  const useCaseTags = detectUseCaseTags(lower);
  intent.tags.push(...useCaseTags);
  if (useCaseTags.some((t) => USE_CASE_TAGS.gaming.includes(t))) intent.useCase = intent.useCase || "gaming";
  if (useCaseTags.some((t) => USE_CASE_TAGS.programming.includes(t)) || /\bai development\b|\bmachine learning\b/i.test(lower)) {
    intent.useCase = intent.useCase || "programming";
  }
  if (useCaseTags.some((t) => USE_CASE_TAGS.office.includes(t))) intent.useCase = intent.useCase || "office";
  if (useCaseTags.some((t) => USE_CASE_TAGS.student.includes(t))) intent.useCase = intent.useCase || "student";

  const tagCandidates = lower
    .replace(/(?:under|below|max|budget|upto|up to|within|less than)\s*(?:₹|rs\.?|inr)?\s*[\d,]+(?:\.\d+)?\s*(?:k|l|lac|lakh)?/gi, "")
    .split(/[^a-z0-9+]+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  intent.tags.push(...tagCandidates);
  intent.tags = [...new Set(intent.tags)].slice(0, 12);

  if (intent.subcategory) {
    intent.category = categoryForSubcategory(intent.subcategory) || intent.category;
  }

  return intent;
}

function getPriorDominantSubcategory(priorUser) {
  for (let i = priorUser.length - 1; i >= 0; i--) {
    const prev = buildBaseIntent(priorUser[i]);
    if (prev.subcategory) return prev.subcategory;
  }
  return null;
}

function mergeConversationMemory(intent, history = []) {
  if (!Array.isArray(history) || !history.length) return intent;

  const priorUser = history.filter((h) => h.role === "user").map((h) => h.content).slice(-4);
  const currentBase = buildBaseIntent(intent.rawMessage);
  const priorSub = getPriorDominantSubcategory(priorUser);
  const topicSwitch = currentBase.subcategory && priorSub && currentBase.subcategory !== priorSub;

  if (topicSwitch) {
    intent.subcategory = currentBase.subcategory;
    intent.category = currentBase.category;
    intent.brand = currentBase.brand;
    intent.maxPrice = currentBase.maxPrice;
    intent.useCase = currentBase.useCase;
    intent.tags = [...(currentBase.tags || [])];
    intent.keywords = intent.rawMessage;
    if (intent.subcategory && !intent.category) {
      intent.category = categoryForSubcategory(intent.subcategory);
    }
    return intent;
  }

  for (const msg of priorUser) {
    const prev = buildBaseIntent(msg);
    if (!intent.subcategory && prev.subcategory) intent.subcategory = prev.subcategory;
    if (!intent.brand && prev.brand) intent.brand = prev.brand;
    if (intent.maxPrice == null && prev.maxPrice != null) intent.maxPrice = prev.maxPrice;
    if (!intent.useCase && prev.useCase) intent.useCase = prev.useCase;
    intent.tags.push(...(prev.tags || []));
    if (!intent.category && prev.category) intent.category = prev.category;
  }

  const combined = priorUser.join(" ").toLowerCase();
  if (!intent.subcategory) {
    const fromHistory = detectSubcategory(combined, combined);
    if (fromHistory.subcategory) {
      intent.subcategory = fromHistory.subcategory;
      intent.tags.push(...(fromHistory.tags || []));
      if (fromHistory.brand && !intent.brand) intent.brand = fromHistory.brand;
    }
  }

  if (!intent.brand) {
    const brandFromHistory = detectBrand(combined);
    if (brandFromHistory) intent.brand = brandFromHistory;
  }

  if (intent.maxPrice == null) {
    const bareBudget = extractBareBudgetNumber(intent.rawMessage, history);
    if (bareBudget != null) {
      intent.maxPrice = bareBudget;
    } else {
      for (const msg of [...priorUser].reverse()) {
        const budget = extractBudget(msg) ?? extractBareBudgetNumber(msg, history.slice(0, -1));
        if (budget != null) {
          intent.maxPrice = budget;
          break;
        }
      }
    }
  }

  if (intent.subcategory && !intent.category) {
    intent.category = categoryForSubcategory(intent.subcategory);
  }

  intent.tags = [...new Set(intent.tags)].slice(0, 12);
  intent.keywords = [intent.rawMessage, ...priorUser.slice(-2)].filter(Boolean).join(" ");
  return intent;
}

function isGreeting(text) {
  const t = String(text || "").trim().toLowerCase().replace(/[!?.]+$/g, "");
  if (!t) return false;
  return /^(hi|hello|hey|hiya|howdy|namaste|sup|yo|good morning|good afternoon|good evening)$/.test(t);
}

function hasShoppingIntent(text, lower) {
  const l = lower || String(text || "").toLowerCase();
  if (extractBudget(text)) return true;
  if (detectBrand(l)) return true;
  if (detectSubcategory(text, l).subcategory) return true;
  if (/\b(shop|buy|purchase|price|product|under|budget|need|want|looking for|recommend|suggest|show me|find me|cart|order|deliver|compare|cheapest|affordable)\b/i.test(l)) {
    return true;
  }
  return false;
}

function isKeyboardSmash(text) {
  const t = String(text || "").trim().toLowerCase().replace(/[!?.]+$/g, "");
  if (!/^[a-z0-9]{2,30}$/.test(t)) return false;
  if (/^(asdf|qwerty|zxcv|hjkl|blah|foo|bar|test|random|nonsense|abc|xyz|lol|lmao|wtf|omg|brb|idk|hmm|ok|okay|yes|no|maybe|sure|nope)$/i.test(t)) {
    return true;
  }
  if (/^[bcdfghjklmnpqrstvwxyz]{4,}$/i.test(t)) return true;
  return false;
}

function isOffTopic(text) {
  const raw = String(text || "").trim();
  if (!raw) return true;
  if (isGreeting(raw)) return false;

  const lower = raw.toLowerCase().replace(/[!?.]+$/g, "");
  if (hasShoppingIntent(raw, lower)) return false;

  if (/^(thanks?|thank you|thx|ty|you're welcome|welcome|bye|goodbye|see you|cya|later|good night)$/i.test(lower)) {
    return true;
  }
  if (/^(who are you|what are you|what can you do|how do you work|what is this|help me|help)$/i.test(lower)) {
    return true;
  }
  if (/\b(autopay|auto pay|auto-pay|off my autopay|cancel subscription|stop charging|remove card|billing|refund my|chargeback|forgot password|login problem|delete account)\b/i.test(lower)) {
    return true;
  }
  if (/\b(weather|news|politics|homework|write (?:a )?code|python script|tell me a joke|poem about)\b/i.test(lower)) {
    return true;
  }
  if (isKeyboardSmash(raw)) return true;

  const words = lower.split(/\s+/).filter(Boolean);
  if (words.length <= 5 && !/\d|₹|rs\b/i.test(lower) && !hasShoppingIntent(raw, lower)) {
    if (/^(why|how|when|where|what|who)\b/i.test(lower) && !/\b(under|price|buy|shop)\b/i.test(lower)) {
      return true;
    }
  }

  return false;
}

function buildOffTopicReply(message) {
  const lower = String(message || "").toLowerCase();
  if (/\b(autopay|auto pay|auto-pay|billing|subscription|stop charging|remove card|chargeback)\b/i.test(lower)) {
    return {
      reply: "I'm **SmartCart AI**, your shopping assistant — I help you find products in our marketplace catalog.\n\nFor **payments, autopay, or billing**, please go to **Account → Orders** or contact support from the Help section. I can't change account or payment settings from chat.\n\nWhat would you like to shop for today?",
      suggestions: []
    };
  }
  if (/^(thanks?|thank you|thx|ty)$/i.test(lower.replace(/[!?.]+$/g, ""))) {
    return {
      reply: "You're welcome! If you need help finding anything in our catalog, just tell me what you're looking for.",
      suggestions: []
    };
  }
  if (/^(bye|goodbye|see you|cya|later|good night)$/i.test(lower.replace(/[!?.]+$/g, ""))) {
    return {
      reply: "Goodbye! Come back anytime you want to shop. Happy browsing!",
      suggestions: []
    };
  }
  if (/^(who are you|what are you|what can you do|help)$/i.test(lower.replace(/[!?.]+$/g, ""))) {
    return {
      reply: "I'm **SmartCart AI**, your marketplace shopping assistant. I search our **800-product catalog** across electronics, fashion, home & kitchen, beauty, sports, and grocery.\n\nTell me what you need — e.g. \"programming laptop under ₹60,000\" or \"Nike running shoes\" — and I'll show real in-stock options with prices.",
      suggestions: []
    };
  }
  return {
    reply: "I'm **SmartCart AI**, your shopping assistant. I help you find products across our marketplace — not general questions or account billing.\n\nWhat are you looking for today? For example: laptops, phones, groceries, or fashion.",
    suggestions: []
  };
}

function buildGreetingReply() {
  return {
    reply: "Welcome to **SmartCart AI**!\n\nI'm your SmartCart AI shopping assistant. I can help you shop across electronics, fashion, home & kitchen, beauty, sports, and grocery — with 800 real products in our catalog.\n\nWhat are you looking for today? For example: \"gaming laptop under ₹80,000\", \"Nike running shoes\", \"Philips air fryer\", or \"Tata toor dal\".",
    suggestions: []
  };
}

function isVague(intent) {
  if (intent.isGreeting || intent.isOffTopic || intent.nonCatalog) return false;
  const lower = String(intent.rawMessage || "").toLowerCase();
  const onlyGenericLaptop = VAGUE_LAPTOP_TERMS.test(lower)
    && !/\bgaming\b|\boffice\b|\bprogramming\b|\bbusiness\b|\bstudent\b|\brtx\b|\bmacbook\b/i.test(lower);
  const onlyGenericPhone = VAGUE_PHONE_TERMS.test(lower)
    && !/\bcamera\b|\bphotography\b|\bsamsung\b|\biphone\b|\boneplus\b|\bbudget\b/i.test(lower);

  if (onlyGenericLaptop && !intent.useCase && !intent.maxPrice) {
    return true;
  }
  if (onlyGenericPhone && !intent.brand && !intent.maxPrice) {
    return true;
  }
  if (intent.subcategory && intent.useCase && intent.maxPrice == null && !intent.brand) {
    const statedUseCase = /\b(gaming|programming|coding|developer|office|business|student)\b/i.test(lower);
    if (!statedUseCase) {
      const shortReply = lower.split(/\s+/).length <= 4;
      if (shortReply && !/\bno budget\b|\bany budget\b|\bbest\b|\btop\b/i.test(lower)) {
        return true;
      }
    }
  }
  if (!intent.subcategory && !intent.brand && intent.tags.length <= 2 && !intent.maxPrice) {
    return true;
  }
  return false;
}

function buildClarification(intent) {
  const lower = String(intent.rawMessage || "").toLowerCase();
  if (NON_ELECTRONICS_PATTERN.test(lower) && !intent.subcategory) {
    return {
      reply: "I can help with **grocery staples, snacks, dairy, and beverages** from our catalog. What items are you looking for — dal, atta, snacks, or beverages?",
      suggestions: ["Tata toor dal", "Maggi noodles pack", "Amul milk", "Fortune sunflower oil"]
    };
  }
  if (VAGUE_LAPTOP_TERMS.test(lower)) {
    return {
      reply: "Happy to recommend a laptop. What will you mainly use it for — **gaming**, **programming/development**, **student/college work**, or **office productivity**? Share your **budget** too so I can search our catalog accurately.",
      suggestions: ["Gaming laptop under 80000", "Programming laptop under 60000", "Student laptop under 45000", "Office laptop under 60000"]
    };
  }
  if (VAGUE_PHONE_TERMS.test(lower)) {
    return {
      reply: "I can help you find the right smartphone. Do you need a **camera-focused phone**, a **budget 5G device**, or a specific brand? What **budget** are you working with?",
      suggestions: ["Phone with best camera", "Samsung phone under 25000", "iPhone under 70000", "Budget 5G phone under 15000"]
    };
  }
  if (intent.subcategory && intent.useCase && intent.maxPrice == null) {
    return {
      reply: `Got it — you're looking for a **${intent.useCase}** option in **${intent.subcategory}**. What's your budget range (e.g. under ₹50,000)? I'll pull matching products from our catalog.`,
      suggestions: [
        `${intent.useCase.charAt(0).toUpperCase() + intent.useCase.slice(1)} ${intent.subcategory.toLowerCase()} under 50000`,
        `${intent.useCase.charAt(0).toUpperCase() + intent.useCase.slice(1)} ${intent.subcategory.toLowerCase()} under 80000`,
        "Show best rated options",
        "No budget limit"
      ]
    };
  }
  return {
    reply: "Could you share product type, brand preference, and budget — so I can search our 800-product catalog accurately?",
    suggestions: ["Programming laptop under 60000", "Nike running shoes", "Philips air fryer", "Dove shampoo"]
  };
}

function parseIntent(message, history = []) {
  if (isGreeting(message)) {
    const greeting = buildGreetingReply();
    return {
      rawMessage: String(message || "").trim(),
      keywords: message,
      sort: "rating",
      maxPrice: null,
      minPrice: null,
      category: null,
      subcategory: null,
      brand: null,
      tags: [],
      gender: null,
      useCase: null,
      vague: false,
      isGreeting: true,
      clarification: greeting
    };
  }
  if (isOffTopic(message)) {
    const offTopic = buildOffTopicReply(message);
    return {
      rawMessage: String(message || "").trim(),
      keywords: message,
      sort: "rating",
      maxPrice: null,
      minPrice: null,
      category: null,
      subcategory: null,
      brand: null,
      tags: [],
      gender: null,
      useCase: null,
      vague: false,
      isOffTopic: true,
      clarification: offTopic
    };
  }
  const intent = buildBaseIntent(message);
  mergeConversationMemory(intent, history);
  intent.vague = isVague(intent);
  if (intent.vague) intent.clarification = buildClarification(intent);
  return intent;
}

module.exports = {
  parseIntent,
  isGreeting,
  buildGreetingReply,
  isOffTopic,
  buildOffTopicReply,
  isVague,
  buildClarification,
  mergeConversationMemory,
  SUBCATEGORY_KEYWORDS,
  SUBCATEGORY_ALIASES,
  resolveSubcategories,
  matchesSubcategory,
  BRAND_KEYWORDS,
  ELECTRONICS_SUBCATEGORIES,
  SUBCATEGORY_TO_CATEGORY,
  categoryForSubcategory
};
