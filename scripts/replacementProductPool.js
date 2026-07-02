/**
 * Alternate branded products with known Wikipedia images (same subcategory swaps).
 */
function p(brand, model, subcategory, category, price, wikiTitle, extras = {}) {
  return {
    brand,
    model,
    subcategory,
    category,
    price,
    stock: extras.stock || 40,
    wikiTitle,
    tagline: extras.tagline || `${brand} ${model} — premium ${subcategory.toLowerCase()} with verified SmartCart listing.`,
    tags: extras.tags || [brand.toLowerCase(), model.toLowerCase().split(/\s+/)[0], subcategory.toLowerCase()],
    specs: extras.specs || { Brand: brand, Model: model, Category: subcategory },
    features: extras.features || [`Genuine ${brand} product`, "SmartCart verified listing", "Secure retail packaging"]
  };
}

module.exports = [
  // Smartphones
  p("Apple", "iPhone 13", "Smartphones", "Electronics", 49999, "IPhone 13"),
  p("Apple", "iPhone 12", "Smartphones", "Electronics", 39999, "IPhone 12"),
  p("Samsung", "Galaxy S23", "Smartphones", "Electronics", 64999, "Samsung Galaxy S23"),
  p("Samsung", "Galaxy A54", "Smartphones", "Electronics", 35999, "Samsung Galaxy A54 5G"),
  p("Google", "Pixel 7", "Smartphones", "Electronics", 44999, "Pixel 7"),
  p("Google", "Pixel 6a", "Smartphones", "Electronics", 27999, "Pixel 6a"),
  p("OnePlus", "Nord CE 3", "Smartphones", "Electronics", 24999, "OnePlus Nord CE 3"),
  p("OnePlus", "Nord 3", "Smartphones", "Electronics", 32999, "OnePlus Nord 3"),
  p("Xiaomi", "Redmi Note 13 Pro", "Smartphones", "Electronics", 23999, "Redmi Note 13 Pro"),
  p("Xiaomi", "13T Pro", "Smartphones", "Electronics", 39999, "Xiaomi 13T Pro"),
  p("Nothing", "Phone (1)", "Smartphones", "Electronics", 29999, "Nothing Phone (1)"),
  p("Motorola", "Edge 40", "Smartphones", "Electronics", 24999, "Motorola Edge 40"),
  p("Motorola", "Moto G84", "Smartphones", "Electronics", 17999, "Moto G84"),
  p("Oppo", "Reno 11", "Smartphones", "Electronics", 31999, "Oppo Reno 11"),
  p("Vivo", "V29", "Smartphones", "Electronics", 33999, "Vivo V29"),
  p("Realme", "11 Pro Plus", "Smartphones", "Electronics", 27999, "Realme 11 Pro+ 5G"),
  p("Realme", "GT Neo 5", "Smartphones", "Electronics", 32999, "Realme GT Neo 5"),
  p("Huawei", "P60 Pro", "Smartphones", "Electronics", 89999, "Huawei P60 Pro"),

  // Laptops
  p("ASUS", "ROG Zephyrus G14", "Laptops", "Electronics", 134999, "ROG Zephyrus G14"),
  p("ASUS", "VivoBook 15", "Laptops", "Electronics", 44999, "Asus VivoBook"),
  p("Lenovo", "IdeaPad Slim 5", "Laptops", "Electronics", 54999, "Lenovo IdeaPad"),
  p("Lenovo", "Legion Slim 5", "Laptops", "Electronics", 119999, "Lenovo Legion"),
  p("MSI", "Modern 14", "Laptops", "Electronics", 52999, "MSI Modern 14"),
  p("MSI", "Creator Z16", "Laptops", "Electronics", 189999, "MSI Creator Z16"),
  p("HP", "Envy x360", "Laptops", "Electronics", 89999, "HP Envy x360"),
  p("Acer", "Swift 3", "Laptops", "Electronics", 59999, "Acer Swift"),

  // Tablets
  p("Lenovo", "Tab M10 Plus", "Tablets", "Electronics", 19999, "Lenovo Tab M10"),
  p("Samsung", "Galaxy Tab A9", "Tablets", "Electronics", 14999, "Samsung Galaxy Tab A9"),
  p("Apple", "iPad 10th generation", "Tablets", "Electronics", 39999, "IPad (10th generation)"),
  p("Apple", "iPad Pro 12.9", "Tablets", "Electronics", 99999, "IPad Pro (6th generation)"),
  p("Microsoft", "Surface Go 3", "Tablets", "Electronics", 49999, "Surface Go 3"),

  // Smart Watches
  p("Apple", "Apple Watch Ultra 2", "Smart Watches", "Electronics", 89999, "Apple Watch Ultra 2"),
  p("Samsung", "Galaxy Watch 5", "Smart Watches", "Electronics", 24999, "Samsung Galaxy Watch 5"),
  p("Garmin", "Forerunner 55", "Smart Watches", "Electronics", 19999, "Garmin Forerunner 55"),
  p("Fitbit", "Versa 4", "Smart Watches", "Electronics", 19999, "Fitbit Versa 4"),
  p("Amazfit", "Bip 5", "Smart Watches", "Electronics", 8999, "Amazfit Bip 5"),

  // Headphones
  p("Bose", "QuietComfort Earbuds", "Headphones", "Electronics", 24999, "Bose QuietComfort Earbuds II"),
  p("Sennheiser", "Momentum 4 Wireless", "Headphones", "Electronics", 34999, "Sennheiser Momentum 4 Wireless"),
  p("JBL", "Tour One M2", "Headphones", "Electronics", 29999, "JBL Tour One M2"),
  p("Skullcandy", "Crusher Evo", "Headphones", "Electronics", 9999, "Skullcandy Crusher Evo"),

  // Earbuds
  p("Sony", "LinkBuds S", "Earbuds", "Electronics", 12999, "Sony LinkBuds S"),
  p("Bose", "QuietComfort Earbuds II", "Earbuds", "Electronics", 24999, "Bose QuietComfort Earbuds II"),
  p("JBL", "Tune Flex", "Earbuds", "Electronics", 4999, "JBL Tune Flex"),
  p("Samsung", "Galaxy Buds FE", "Earbuds", "Electronics", 6999, "Samsung Galaxy Buds FE"),
  p("Apple", "AirPods 3", "Earbuds", "Electronics", 17999, "AirPods (3rd generation)"),

  // Speakers
  p("JBL", "Charge 5", "Speakers", "Electronics", 14999, "JBL Charge 5"),
  p("Ultimate Ears", "Wonderboom 3", "Speakers", "Electronics", 9999, "Ultimate Ears Wonderboom"),
  p("Sony", "SRS-XB23", "Speakers", "Electronics", 8999, "Sony SRS-XB23"),

  // Cameras
  p("Canon", "EOS R10", "Cameras", "Electronics", 74999, "Canon EOS R10"),
  p("Nikon", "Z50", "Cameras", "Electronics", 64999, "Nikon Z50"),
  p("Sony", "ZV-E10", "Cameras", "Electronics", 59999, "Sony ZV-E10"),
  p("Fujifilm", "X-S20", "Cameras", "Electronics", 99999, "Fujifilm X-S20"),
  p("Panasonic", "Lumix G100", "Cameras", "Electronics", 54999, "Panasonic Lumix G100"),

  // Televisions
  p("LG", "OLED C2", "Televisions", "Electronics", 119999, "LG OLED C2"),
  p("Samsung", "QLED Q60C", "Televisions", "Electronics", 54999, "Samsung QLED Q60C"),
  p("Sony", "Bravia X90L", "Televisions", "Electronics", 89999, "Sony BRAVIA X90L"),

  // Gaming Consoles
  p("Valve", "Steam Deck", "Gaming Consoles", "Electronics", 52999, "Steam Deck"),
  p("Sony", "PlayStation 4", "Gaming Consoles", "Electronics", 29999, "PlayStation 4"),

  // Monitors
  p("LG", "UltraGear 27GN950", "Monitors", "Electronics", 54999, "LG UltraGear 27GN950"),
  p("Samsung", "Odyssey G5", "Monitors", "Electronics", 24999, "Samsung Odyssey G5"),
  p("Dell", "S2721DGF", "Monitors", "Electronics", 39999, "Dell S2721DGF"),
  p("ASUS", "ProArt PA278QV", "Monitors", "Electronics", 34999, "Asus ProArt Display PA278QV"),
  p("BenQ", "MOBIUZ EX2510", "Monitors", "Electronics", 19999, "BenQ MOBIUZ EX2510"),

  // Keyboards
  p("Logitech", "G Pro X Keyboard", "Keyboards", "Electronics", 12999, "Logitech G Pro X"),
  p("Corsair", "K95 RGB Platinum", "Keyboards", "Electronics", 17999, "Corsair K95 RGB Platinum"),
  p("HyperX", "Alloy Origins", "Keyboards", "Electronics", 9999, "HyperX Alloy Origins"),

  // Mouse
  p("Logitech", "G Pro X Superlight", "Mouse", "Electronics", 11999, "Logitech G Pro X Superlight"),
  p("Razer", "Viper V2 Pro", "Mouse", "Electronics", 12999, "Razer Viper V2 Pro"),
  p("SteelSeries", "Rival 600", "Mouse", "Electronics", 6999, "SteelSeries Rival 600"),

  // Storage
  p("Samsung", "T7 Portable SSD", "Storage Devices", "Electronics", 8999, "Samsung Portable SSD T7"),
  p("Kingston", "DataTraveler Kyson", "Storage Devices", "Electronics", 1499, "Kingston DataTraveler"),
  p("SanDisk", "Extreme Portable SSD", "Storage Devices", "Electronics", 7999, "SanDisk Extreme Portable SSD"),

  // Printers
  p("HP", "DeskJet 2755e", "Printers", "Electronics", 7999, "HP DeskJet 2755e"),
  p("Canon", "PIXMA TS6420", "Printers", "Electronics", 9999, "Canon PIXMA TS6420"),

  // Running Shoes
  p("Nike", "Pegasus 40", "Running Shoes", "Fashion", 10999, "Nike Air Zoom Pegasus 40"),
  p("Adidas", "Adizero Boston 12", "Running Shoes", "Fashion", 12999, "Adidas Adizero Boston 12"),
  p("ASICS", "Gel-Nimbus 25", "Running Shoes", "Fashion", 13999, "ASICS Gel-Nimbus 25"),
  p("New Balance", "FuelCell Rebel v3", "Running Shoes", "Fashion", 11999, "New Balance FuelCell Rebel v3"),
  p("Saucony", "Endorphin Speed 3", "Running Shoes", "Fashion", 14999, "Saucony Endorphin Speed 3"),

  // Casual Shoes
  p("Nike", "Court Vision Low", "Casual Shoes", "Fashion", 4999, "Nike Court Vision Low"),
  p("Adidas", "Grand Court", "Casual Shoes", "Fashion", 4499, "Adidas Grand Court"),
  p("Puma", "RS-X", "Casual Shoes", "Fashion", 7999, "Puma RS-X"),

  // Clothing
  p("Nike", "Sportswear Club Fleece", "Clothing", "Fashion", 3999, "Nike Sportswear"),
  p("Adidas", "Tiro 23 Training Pants", "Clothing", "Fashion", 3499, "Adidas Tiro"),
  p("Levi's", "511 Slim Fit Jeans", "Clothing", "Fashion", 3999, "Levi's 511"),
  p("Uniqlo", "Ultra Light Down Jacket", "Clothing", "Fashion", 4999, "Uniqlo Ultra Light Down"),

  // Backpacks
  p("Nike", "Brasilia Training Backpack", "Backpacks", "Fashion", 3499, "Nike Brasilia"),
  p("Adidas", "Classic 3-Stripes Backpack", "Backpacks", "Fashion", 2999, "Adidas Classic Backpack"),
  p("Patagonia", "Refugio Daypack", "Backpacks", "Fashion", 8999, "Patagonia Refugio"),

  // Handbags
  p("Michael Kors", "Jet Set Crossbody", "Handbags", "Fashion", 12999, "Michael Kors Jet Set"),
  p("Coach", "Willow Tote", "Handbags", "Fashion", 24999, "Coach Willow"),
  p("Kate Spade", "Cameron Street Tote", "Handbags", "Fashion", 19999, "Kate Spade Cameron Street"),

  // Home Appliances
  p("Dyson", "Pure Cool Link", "Home Appliances", "Home & Kitchen", 34999, "Dyson Pure Cool Link"),
  p("Philips", "3000 Series Air Purifier", "Home Appliances", "Home & Kitchen", 14999, "Philips air purifier"),
  p("LG", "Dual Inverter AC", "Home Appliances", "Home & Kitchen", 42999, "LG air conditioner"),
  p("Samsung", "Digital Inverter AC", "Home Appliances", "Home & Kitchen", 39999, "Samsung air conditioner"),

  // Kitchen Appliances
  p("Philips", "Daily Collection Toaster", "Kitchen Appliances", "Home & Kitchen", 2499, "Pop-up toaster"),
  p("Prestige", "Popular Plus Pressure Cooker", "Kitchen Appliances", "Home & Kitchen", 1999, "Pressure cooker"),
  p("Borosil", "Glass Storage Containers", "Kitchen Appliances", "Home & Kitchen", 1499, "Borosilicate glass"),
  p("Morphy Richards", "Pronto Super Toaster", "Kitchen Appliances", "Home & Kitchen", 2999, "Pop-up toaster"),

  // Extra Smartphones (fill to 30)
  p("Apple", "iPhone 15 Pro", "Smartphones", "Electronics", 134900, "IPhone 15 Pro"),
  p("Samsung", "Galaxy S24 Ultra", "Smartphones", "Electronics", 129999, "Samsung Galaxy S24 Ultra"),

  // Extra Laptops (fill to 25)
  p("Apple", "MacBook Pro 16 M3 Max", "Laptops", "Electronics", 299900, "MacBook Pro (16-inch, M3 Max)"),
  p("Dell", "XPS 15 9530", "Laptops", "Electronics", 189999, "Dell XPS 15"),
  p("HP", "Spectre x360 14", "Laptops", "Electronics", 149999, "HP Spectre x360"),
  p("Acer", "Predator Helios 16", "Laptops", "Electronics", 169999, "Acer Predator Helios 16"),
  p("Apple", "MacBook Air M2", "Laptops", "Electronics", 99900, "MacBook Air (M2)"),
  p("Microsoft", "Surface Laptop 5", "Laptops", "Electronics", 119999, "Surface Laptop 5"),
  p("Razer", "Blade 15", "Laptops", "Electronics", 249999, "Razer Blade 15"),

  // Extra Smart Watches (fill to 15)
  p("Apple", "Apple Watch SE (2nd gen)", "Smart Watches", "Electronics", 29999, "Apple Watch SE (2nd generation)"),
  p("Samsung", "Galaxy Watch 6 Classic", "Smart Watches", "Electronics", 39999, "Samsung Galaxy Watch 6 Classic"),

  // Extra Running Shoes
  p("Hoka", "Clifton 9", "Running Shoes", "Fashion", 14999, "Hoka Clifton 9"),
  p("Mizuno", "Wave Rider 27", "Running Shoes", "Fashion", 11999, "Mizuno Wave Rider 27"),

  // Extra Casual Shoes
  p("Reebok", "Classic Leather", "Casual Shoes", "Fashion", 5999, "Reebok Classic Leather"),
  p("New Balance", "574 Core", "Casual Shoes", "Fashion", 7999, "New Balance 574"),
  p("Crocs", "Classic Clog", "Casual Shoes", "Fashion", 3499, "Crocs Classic Clog"),
  p("Timberland", "Premium 6-Inch Boot", "Casual Shoes", "Fashion", 18999, "Timberland boot"),
  p("Dr. Martens", "1460 Smooth", "Casual Shoes", "Fashion", 16999, "Dr. Martens 1460"),
  p("Birkenstock", "Arizona Sandal", "Casual Shoes", "Fashion", 8999, "Birkenstock Arizona"),

  // Extra Clothing
  p("Gap", "Logo Hoodie", "Clothing", "Fashion", 3999, "Gap hoodie"),
  p("Calvin Klein", "Cotton Stretch Boxer Brief", "Clothing", "Fashion", 2499, "Calvin Klein underwear"),
  p("North Face", "Denali Fleece Jacket", "Clothing", "Fashion", 12999, "The North Face Denali"),
  p("Patagonia", "Better Sweater Fleece", "Clothing", "Fashion", 10999, "Patagonia Better Sweater"),
  p("Champion", "Reverse Weave Hoodie", "Clothing", "Fashion", 4999, "Champion Reverse Weave"),
  p("Puma", "Essentials Logo Tee", "Clothing", "Fashion", 1999, "Puma T-shirt"),

  // Extra Backpack
  p("Osprey", "Daylite Plus", "Backpacks", "Fashion", 6999, "Osprey Daylite Plus")
];
