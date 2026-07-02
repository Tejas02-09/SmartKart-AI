/**
 * Replace regional/obscure brands with globally well-known brands.
 * Run: node scripts/applyFamousBrands.js
 */
const fs = require('fs')
const path = require('path')

const file = path.join(__dirname, 'productCatalog.js')
let text = fs.readFileSync(file, 'utf8')

const swaps = [
  // Electronics — famous global brands only
  ["item('boAt', 'Rockerz 551 ANC Headphones'", "item('Beats', 'Studio Pro Headphones'"],
  ["item('boAt', 'Airdopes 141 TWS'", "item('Beats', 'Fit Pro Earbuds'"],
  ["item('boAt', 'Stone 350 Pro Speaker'", "item('Bose', 'SoundLink Flex Speaker'"],
  ["item('Noise', 'ColorFit Pro 5 Smartwatch'", "item('Garmin', 'Forerunner 55 GPS Watch'"],
  ["item('Noise', 'Buds VS104 Pro TWS'", "item('Bose', 'QuietComfort Earbuds II'"],
  ["item('Ambrane', '20000mAh Power Bank'", "item('Anker', 'PowerCore 20000mAh Power Bank'"],
  ["item('Fire-Boltt', 'Ninja Call Pro Smartwatch'", "item('Garmin', 'Venu 3 Smartwatch'"],
  ["item('pTron', 'Tangent Duo TWS Earbuds'", "item('Google', 'Pixel Buds Pro'"],
  ["item('Zebronics', 'Zeb-Transformer Keyboard'", "item('Razer', 'BlackWidow V4 Keyboard'"],

  // Fashion — global icons
  ["item('Allen Solly', 'Slim Fit Formal Shirt'", "item('Tommy Hilfiger', 'Slim Fit Formal Shirt'"],
  ["item('Allen Solly', 'Chinos Trousers'", "item('Tommy Hilfiger', 'Chinos Trousers'"],
  ["item('Allen Solly', 'Solid Polo T-Shirt'", "item('Tommy Hilfiger', 'Classic Polo T-Shirt'"],
  ["item('Peter England', 'Slim Fit Blazer'", "item('Calvin Klein', 'Slim Fit Blazer'"],
  ["item('Peter England', 'Formal Trousers'", "item('Calvin Klein', 'Formal Trousers'"],
  ["item('Peter England', 'Casual Check Shirt'", "item('Calvin Klein', 'Casual Check Shirt'"],
  ["item('FabIndia', 'Block Print Cotton Kurta'", "item('Lacoste', 'Classic Polo Shirt'"],
  ["item('FabIndia', 'Organic Cotton Saree'", "item('Lacoste', 'Cotton Crew Neck Sweater'"],
  ["item('FabIndia', 'Khadi Cotton Stole'", "item('Lacoste', 'Wool Scarf'"],
  ["item('BIBA', 'Floral Print Kurti'", "item('Michael Kors', 'Floral Print Dress'"],
  ["item('BIBA', 'Anarkali Kurta Set'", "item('Michael Kors', 'Evening Gown'"],
  ["item('BIBA', 'Printed Palazzo Pants'", "item('Michael Kors', 'Wide Leg Trousers'"],
  ["item('Wildcraft', 'Hiking Backpack 45L'", "item('The North Face', 'Borealis Backpack 28L'"],
  ["item('Wildcraft', 'Packable Rain Jacket'", "item('The North Face', 'Resolve 2 Rain Jacket'"],
  ["item('Woodland', 'Outdoor Leather Boots'", "item('Timberland', 'Premium 6-Inch Boots'"],
  ["item('Woodland', 'Cargo Trousers'", "item('Timberland', 'Cargo Trousers'"],
  ["item('US Polo Assn.', 'Classic Polo T-Shirt'", "item('Ralph Lauren', 'Classic Polo T-Shirt'"],
  ["item('US Polo Assn.', 'Genuine Leather Belt'", "item('Ralph Lauren', 'Genuine Leather Belt'"],
  ["item('US Polo Assn.', 'Bi-Fold Leather Wallet'", "item('Ralph Lauren', 'Bi-Fold Leather Wallet'"],
  ["item('Van Heusen', 'Slim Fit Formal Shirt'", "item('Brooks Brothers', 'Slim Fit Dress Shirt'"],
  ["item('Van Heusen', 'Formal Blazer'", "item('Brooks Brothers', 'Single Breasted Blazer'"],
  ["item('Van Heusen', 'Silk Tie'", "item('Brooks Brothers', 'Silk Tie'"],
  ["item('Bata', 'Comfit Casual Sandals'", "item('Crocs', 'Classic Clog Sandals'"],
  ["item('Bata', 'School Formal Shoes'", "item('Clarks', 'Formal Leather Oxford Shoes'"],

  // Home
  ["item('Lifestyle Solutions', 'Ceramic Coffee Mug Set'", "item('Corelle', 'Livingware Coffee Mug Set'"],
  ["item('Pigeon', 'Favourite Induction Base Cooker'", "item('Hawkins', 'Contura Pressure Cooker 3L'"],
  ["item('Pigeon', 'Amaze Plus Electric Kettle'", "item('Hawkins', 'Stainless Steel Kettle 1.5L'"],
  ["item('Pigeon', 'Inox Stainless Steel Cookware Set'", "item('Hawkins', 'Tri-Ply Cookware Set'"],

  // Sports — Nike, Adidas, Wilson, Spalding, etc.
  ["item('Nivia', 'Storm Football Size 5'", "item('Wilson', 'NCAA Official Football Size 5'"],
  ["item('Nivia', 'Cricket Tennis Ball (Pack of 6)'", "item('Wilson', 'Championship Tennis Balls (Pack of 3)'"],
  ["item('Nivia', 'G-2020 Badminton Shoes'", "item('Wilson', 'Rush Pro Ace Tennis Shoes'"],
  ["item('Cosco', 'Hi-Grip Tennis Ball (Pack of 3)'", "item('Spalding', 'NBA Official Basketball'"],
  ["item('Cosco', 'Volleyball Size 4'", "item('Spalding', 'Volleyball Size 5'"],
  ["item('Cosco', 'Jump Rope with Counter'", "item('Spalding', 'Speed Jump Rope'"],
  ["item('Boldfit', 'Resistance Bands Set (5)'", "item('Nike', 'Resistance Bands Set'"],
  ["item('Boldfit', 'Wrist Wraps for Gym'", "item('Nike', 'Pro Wrist Wraps'"],
  ["item('Boldfit', 'Gym Gloves with Wrist Support'", "item('Nike', 'Ultimate Training Gloves'"],
  ["item('Strauss', 'Adjustable Dumbbells 5kg Pair'", "item('Adidas', 'Adjustable Dumbbells 5kg Pair'"],
  ["item('Strauss', 'Anti-Burst Gym Ball 65cm'", "item('Adidas', 'Anti-Burst Gym Ball 65cm'"],
  ["item('Strauss', 'Foam Roller 45cm'", "item('Adidas', 'Foam Roller 45cm'"],
  ["item('Vector X', 'Cricket Bat English Willow'", "item('New Balance', 'Cricket Bat English Willow'"],
  ["item('Vector X', 'Football Size 5'", "item('New Balance', '442 Team Football Size 5'"],
  ["item('Kore', 'PVC Dumbbells 10kg Pair'", "item('Bowflex', 'SelectTech Dumbbells 10kg'"],
  ["item('Kore', 'Treadmill Motorized 2HP'", "item('Bowflex', 'Treadmill Series 7'"],
  ["item('Fitkit', 'Resistance Tube Set'", "item('TRX', 'Home2 System Suspension Trainer'"],
  ["item('Fitkit', 'Skipping Rope Steel Wire'", "item('TRX', 'Speed Jump Rope'"],
  ["item('Fitkit', 'Sweat Belt for Gym'", "item('TRX', 'Core Training Belt'"],
  ["item('Lifelong', 'Exercise Cycle LL2702'", "item('NordicTrack', 'Commercial Exercise Bike'"],
  ["item('Lifelong', 'Push-Up Bars (Pair)'", "item('NordicTrack', 'Push-Up Bars (Pair)'"],
  ["item('Lifelong', 'Hand Grip Strengthener'", "item('NordicTrack', 'Hand Grip Strengthener'"],

  // Books & Stationery — global names
  ["item('Navneet', 'Youva Sketch Pen (Pack of 12)'", "item('Moleskine', 'Classic Notebook A5'"],
  ["item('Navneet', 'Spiral Long Book A4 (Pack of 12)'", "item('Moleskine', 'Spiral Notebook A4 (Pack of 3)'"],
  ["item('Navneet', 'Drawing Sheet A4 (Pack of 100)'", "item('Moleskine', 'Sketch Pad A4'"],
  ["item('Bharati', 'Indian Economy — Ramesh Singh'", "item('Pearson', 'Indian Economy — Ramesh Singh'"],
  ["item('Bharati', 'Modern India — Bipin Chandra'", "item('Pearson', 'Modern India — Bipin Chandra'"],
  ["item('Arihant', 'Quantitative Aptitude — RS Aggarwal'", "item('Barron\\'s', 'SAT Math Workbook'"],
  ["item('Arihant', 'General Knowledge 2025'", "item('Barron\\'s', 'AP World History Guide'"],
  ["item('Arihant', 'Reasoning Ability Workbook'", "item('Barron\\'s', 'GRE Reasoning Workbook'"],
  ["item('Doms', 'Dust-Free Eraser (Pack of 20)'", "item('Crayola', 'Dust-Free Eraser (Pack of 20)'"],
  ["item('Doms', 'Colour Pencil Full Size (24 Shades)'", "item('Crayola', 'Colored Pencils 24 Pack'"],
  ["item('Classmate', 'Premium Notebook A4 (Pack of 6)'", "item('Staedtler', 'Premium Notebook A4 (Pack of 6)'"],
  ["item('Classmate', 'Drawing Book A4 (Pack of 4)'", "item('Staedtler', 'Drawing Book A4 (Pack of 4)'"],
  ["item('Classmate', 'Pulse Gel Pen (Pack of 10)'", "item('Staedtler', 'Triplus Fineliner Pen Set'"],
  ["item('Camlin', 'Mechanical Pencil 0.7mm (Pack of 5)'", "item('Staedtler', 'Mars Micro Mechanical Pencil'"],
  ["item('Camlin', 'Oil Pastel Colors (50 Shades)'", "item('Staedtler', 'Oil Pastel Colors (36 Shades)'"],
  ["item('Camlin', 'Whiteboard Marker Set (4 Colors)'", "item('Staedtler', 'Lumocolor Whiteboard Markers'"],
  ["item('Kokuyo Camlin', 'Desk Organizer Wooden'", "item('Staples', 'Desk Organizer Bamboo'"],
  ["item('Citizen', 'CT-666N Desktop Calculator'", "item('Texas Instruments', 'BA II Plus Calculator'"],
  ["item('Luxor', 'Whiteboard 3x2 Feet'", "item('Expo', 'Dry Erase Whiteboard 3x2 Feet'"],
  ["item('Luxor', 'Marker Pen Set (12 Colors)'", "item('Expo', 'Dry Erase Marker Set (12 Colors)'"],
  ["item('Reynolds', 'Trimax Roller Pen (Pack of 10)'", "item('Bic', 'Cristal Ball Pen (Pack of 10)'"]
]

let count = 0
for (const [from, to] of swaps) {
  if (text.includes(from)) {
    text = text.replace(from, to)
    count++
  } else {
    console.warn('Not found:', from.slice(0, 60))
  }
}

fs.writeFileSync(file, text)
console.log(`Applied ${count} famous-brand swaps`)
