const mongoose = require('mongoose')
const Product = require('../models/product')
require('dotenv').config()
const MONGO = process.env.MONGO_URI || "mongodb+srv://tejasyadav2626:tejas2003@clone.utguods.mongodb.net/?appName=clone"

async function run(){
  await mongoose.connect(MONGO)
  const c = await Product.countDocuments()
  console.log('Product count:', c)
  const first = await Product.findOne()
  console.log('Sample:', first)
  mongoose.disconnect()
}
run()
