require('dotenv').config()
const mongoose = require('mongoose')
const Product = require('../models/product')

async function run() {
  await mongoose.connect(process.env.MONGO_URI)
  const sample = await Product.find({}, 'name brand imgKey images').limit(5).lean()
  console.log('sample', JSON.stringify(sample, null, 2))
  const agg = await Product.aggregate([
    { $group: { _id: '$imgKey', c: { $sum: 1 } } },
    { $sort: { c: -1 } }
  ])
  console.log('top imgKeys', agg.slice(0, 20))
  const generic = ['smartphone', 'earbuds', 'laptop', 'sneakers', 'book', 'kettle', 'tshirt', 'dumbbell', 'headphones']
  const oldCount = await Product.countDocuments({ imgKey: { $in: generic } })
  console.log('products with old generic imgKey', oldCount)
  await mongoose.disconnect()
}

run().catch(e => { console.error(e); process.exit(1) })
