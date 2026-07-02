require('dotenv').config()
const mongoose = require('mongoose')
const Product = require('../models/product')
const Category = require('../models/Category')

async function run() {
  await mongoose.connect(process.env.MONGO_URI)
  const total = await Product.countDocuments()
  const catCount = await Category.countDocuments()
  const agg = await Product.aggregate([
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $sort: { count: -1 } }
  ])
  const cats = await Category.find().lean()
  const catMap = Object.fromEntries(cats.map(c => [c._id.toString(), c.name]))

  console.log('Total products:', total)
  console.log('Total categories:', catCount)
  console.log('\nProducts per category:')
  for (const a of agg) {
    console.log(`  ${catMap[a._id?.toString()] || 'UNCATEGORIZED'}: ${a.count}`)
  }
  mongoose.disconnect()
}

run().catch(e => { console.error(e); process.exit(1) })
