/**
 * Category-specific specification schemas for product validation.
 * Each subcategory defines required spec keys that must be present on seed/insert.
 */

const SPEC_SCHEMAS = {
  "Smartphones": {
    "required": [
      "Display",
      "Processor",
      "RAM",
      "Storage",
      "Camera",
      "Battery",
      "OS"
    ],
    "optional": [
      "Connectivity",
      "Weight",
      "Water Resistance",
      "Charging"
    ]
  },
  "Laptops": {
    "required": [
      "Display",
      "Processor",
      "RAM",
      "Storage",
      "Graphics",
      "Battery",
      "OS"
    ],
    "optional": [
      "Weight",
      "Ports",
      "Keyboard",
      "Webcam"
    ]
  },
  "Tablets": {
    "required": [
      "Display",
      "Processor",
      "RAM",
      "Storage",
      "Battery",
      "OS"
    ],
    "optional": [
      "Camera",
      "Connectivity",
      "Stylus Support"
    ]
  },
  "Smart Watches": {
    "required": [
      "Display",
      "Battery",
      "Sensors",
      "Connectivity",
      "Water Resistance"
    ],
    "optional": [
      "GPS",
      "Storage",
      "Compatibility"
    ]
  },
  "Headphones": {
    "required": [
      "Driver",
      "Connectivity",
      "Battery",
      "Noise Cancellation",
      "Weight"
    ],
    "optional": [
      "Codec",
      "Microphone",
      "Foldable"
    ]
  },
  "Earbuds": {
    "required": [
      "Driver",
      "Connectivity",
      "Battery",
      "Noise Cancellation",
      "Water Resistance"
    ],
    "optional": [
      "Codec",
      "Microphone",
      "Case Battery"
    ]
  },
  "Speakers": {
    "required": [
      "Output",
      "Connectivity",
      "Battery",
      "Water Resistance"
    ],
    "optional": [
      "Driver Size",
      "Weight",
      "Voice Assistant"
    ]
  },
  "Cameras": {
    "required": [
      "Sensor",
      "Resolution",
      "Lens Mount",
      "ISO Range",
      "Video"
    ],
    "optional": [
      "Display",
      "Battery",
      "Weight"
    ]
  },
  "Televisions": {
    "required": [
      "Screen Size",
      "Resolution",
      "Panel Type",
      "HDR",
      "Smart Platform"
    ],
    "optional": [
      "Refresh Rate",
      "Ports",
      "Audio"
    ]
  },
  "TVs": {
    "required": [
      "Screen Size",
      "Resolution",
      "Panel Type",
      "HDR",
      "Smart Platform"
    ],
    "optional": [
      "Refresh Rate",
      "Ports",
      "Audio"
    ]
  },
  "Monitors": {
    "required": [
      "Screen Size",
      "Resolution",
      "Panel Type",
      "Refresh Rate",
      "Response Time"
    ],
    "optional": [
      "HDR",
      "Ports",
      "Adjustability"
    ]
  },
  "Gaming Consoles": {
    "required": [
      "Processor",
      "Storage",
      "Resolution",
      "Media"
    ],
    "optional": [
      "Ray Tracing",
      "Backward Compatibility",
      "Controller"
    ]
  },
  "Keyboards": {
    "required": [
      "Switch Type",
      "Layout",
      "Connectivity",
      "Backlight"
    ],
    "optional": [
      "Battery",
      "Weight",
      "Hot-swappable"
    ]
  },
  "Mouse": {
    "required": [
      "Sensor",
      "Connectivity",
      "Battery",
      "Weight"
    ],
    "optional": [
      "Buttons",
      "Polling Rate",
      "DPI"
    ]
  },
  "Storage Devices": {
    "required": [
      "Capacity",
      "Interface",
      "Read Speed",
      "Write Speed"
    ],
    "optional": [
      "Form Factor",
      "Endurance",
      "Encryption"
    ]
  },
  "Storage": {
    "required": [
      "Capacity",
      "Interface",
      "Read Speed",
      "Write Speed"
    ],
    "optional": [
      "Form Factor",
      "Endurance",
      "Encryption"
    ]
  },
  "Printers": {
    "required": [
      "Print Technology",
      "Resolution",
      "Connectivity",
      "Paper Size"
    ],
    "optional": [
      "Speed",
      "Duplex",
      "Ink/Toner"
    ]
  },
  "Running Shoes": {
    "required": [
      "Upper",
      "Midsole",
      "Outsole",
      "Weight",
      "Drop"
    ],
    "optional": [
      "Cushioning",
      "Support",
      "Terrain"
    ]
  },
  "Casual Shoes": {
    "required": [
      "Upper",
      "Sole",
      "Closure",
      "Weight"
    ],
    "optional": [
      "Cushioning",
      "Material",
      "Style"
    ]
  },
  "Clothing": {
    "required": [
      "Material",
      "Fit",
      "Care",
      "Sizes"
    ],
    "optional": [
      "Season",
      "Pattern",
      "Origin"
    ]
  },
  "Backpacks": {
    "required": [
      "Capacity",
      "Material",
      "Compartments",
      "Weight"
    ],
    "optional": [
      "Laptop Sleeve",
      "Water Resistance",
      "Straps"
    ]
  },
  "Handbags": {
    "required": [
      "Material",
      "Dimensions",
      "Closure",
      "Strap"
    ],
    "optional": [
      "Compartments",
      "Lining",
      "Hardware"
    ]
  },
  "Home Appliances": {
    "required": [
      "Power",
      "Capacity",
      "Material",
      "Warranty"
    ],
    "optional": [
      "Dimensions",
      "Noise Level",
      "Energy Rating"
    ]
  },
  "Kitchen Appliances": {
    "required": [
      "Power",
      "Capacity",
      "Material",
      "Safety"
    ],
    "optional": [
      "Dimensions",
      "Controls",
      "Accessories"
    ]
  },
  "Kitchen": {
    "required": [
      "Material",
      "Capacity",
      "Heat Resistance",
      "Care"
    ],
    "optional": [
      "Dimensions",
      "Set Contents",
      "Dishwasher Safe"
    ]
  },
  "Accessories": {
    "required": [
      "Connectivity",
      "Compatibility",
      "Material",
      "Weight"
    ],
    "optional": [
      "Battery",
      "Warranty",
      "Color"
    ]
  },
  "Skincare": {
    "required": [
      "Volume",
      "Skin Type",
      "Type",
      "Key Ingredient"
    ],
    "optional": [
      "SPF",
      "Texture"
    ]
  },
  "Hair Care": {
    "required": [
      "Volume",
      "Hair Type",
      "Type",
      "Key Ingredient"
    ],
    "optional": [
      "Sulphate Free"
    ]
  },
  "Makeup": {
    "required": [
      "Volume",
      "Finish",
      "Coverage",
      "Skin Type"
    ],
    "optional": [
      "SPF",
      "Shade"
    ]
  },
  "Personal Care": {
    "required": [
      "Weight",
      "Type",
      "Key Benefit"
    ],
    "optional": [
      "Volume"
    ]
  },
  "Sportswear": {
    "required": [
      "Material",
      "Fit",
      "Care",
      "Sizes"
    ],
    "optional": [
      "Weight"
    ]
  },
  "Fitness Equipment": {
    "required": [
      "Material",
      "Weight",
      "Use"
    ],
    "optional": [
      "Dimensions"
    ]
  },
  "Staples": {
    "required": [
      "Weight",
      "Type",
      "Origin",
      "Shelf Life"
    ],
    "optional": [
      "Protein"
    ]
  },
  "Snacks": {
    "required": [
      "Weight",
      "Type",
      "Flavour",
      "Vegetarian"
    ],
    "optional": [
      "Texture"
    ]
  },
  "Dairy": {
    "required": [
      "Volume",
      "Type",
      "Fat Content",
      "Storage"
    ],
    "optional": [
      "Packaging"
    ]
  },
  "Beverages": {
    "required": [
      "Volume",
      "Type",
      "Flavour",
      "Packaging"
    ],
    "optional": [
      "Preservative"
    ]
  }
};

const PRICE_RANGES = {
  "Smartphones": {
    "min": 5000,
    "max": 250000
  },
  "Laptops": {
    "min": 25000,
    "max": 500000
  },
  "Tablets": {
    "min": 8000,
    "max": 200000
  },
  "Smart Watches": {
    "min": 1500,
    "max": 100000
  },
  "Headphones": {
    "min": 500,
    "max": 80000
  },
  "Earbuds": {
    "min": 500,
    "max": 50000
  },
  "Speakers": {
    "min": 500,
    "max": 100000
  },
  "Cameras": {
    "min": 15000,
    "max": 500000
  },
  "Televisions": {
    "min": 10000,
    "max": 500000
  },
  "TVs": {
    "min": 10000,
    "max": 500000
  },
  "Monitors": {
    "min": 5000,
    "max": 200000
  },
  "Gaming Consoles": {
    "min": 20000,
    "max": 100000
  },
  "Keyboards": {
    "min": 500,
    "max": 50000
  },
  "Mouse": {
    "min": 300,
    "max": 30000
  },
  "Storage Devices": {
    "min": 500,
    "max": 50000
  },
  "Storage": {
    "min": 500,
    "max": 50000
  },
  "Printers": {
    "min": 3000,
    "max": 100000
  },
  "Running Shoes": {
    "min": 1500,
    "max": 30000
  },
  "Casual Shoes": {
    "min": 1000,
    "max": 25000
  },
  "Clothing": {
    "min": 300,
    "max": 50000
  },
  "Backpacks": {
    "min": 500,
    "max": 20000
  },
  "Handbags": {
    "min": 1000,
    "max": 100000
  },
  "Home Appliances": {
    "min": 1000,
    "max": 150000
  },
  "Kitchen Appliances": {
    "min": 500,
    "max": 50000
  },
  "Kitchen": {
    "min": 200,
    "max": 30000
  },
  "Accessories": {
    "min": 300,
    "max": 50000
  },
  "default": {
    "min": 100,
    "max": 500000
  },
  "Skincare": {
    "min": 50,
    "max": 10000
  },
  "Hair Care": {
    "min": 50,
    "max": 5000
  },
  "Makeup": {
    "min": 100,
    "max": 10000
  },
  "Personal Care": {
    "min": 50,
    "max": 5000
  },
  "Sportswear": {
    "min": 300,
    "max": 30000
  },
  "Fitness Equipment": {
    "min": 300,
    "max": 50000
  },
  "Staples": {
    "min": 50,
    "max": 5000
  },
  "Snacks": {
    "min": 15,
    "max": 3000
  },
  "Dairy": {
    "min": 30,
    "max": 2000
  },
  "Beverages": {
    "min": 30,
    "max": 3000
  }
};

function getSchema(subcategory) {
  return SPEC_SCHEMAS[subcategory] || null;
}

function getPriceRange(subcategory) {
  return PRICE_RANGES[subcategory] || PRICE_RANGES.default;
}

function validateSpecs(subcategory, specifications = {}) {
  const schema = getSchema(subcategory);
  if (!schema) {
    return { valid: true, missing: [], warnings: [`No schema for subcategory: ${subcategory}`] };
  }
  const specs = specifications || {};
  const missing = schema.required.filter((key) => {
    const val = specs[key];
    return val == null || String(val).trim() === "";
  });
  return {
    valid: missing.length === 0,
    missing,
    required: schema.required,
    optional: schema.optional
  };
}

function flattenSpecs(specifications = {}) {
  const parts = [];
  for (const [k, v] of Object.entries(specifications || {})) {
    if (v != null && String(v).trim()) parts.push(`${k}: ${v}`);
  }
  return parts.join(" | ");
}

module.exports = {
  SPEC_SCHEMAS,
  PRICE_RANGES,
  getSchema,
  getPriceRange,
  validateSpecs,
  flattenSpecs
};
