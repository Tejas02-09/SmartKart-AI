const mongoose = require('mongoose')
const User = require('../models/User')
require('dotenv').config()

async function run(){
  await mongoose.connect(process.env.MONGO_URI || 'mongodb+srv://tejasyadav2626:tejas2003@clone.utguods.mongodb.net/?appName=clone')
  const user = await User.findOne({ email: { $regex: '^test\+' } }).sort({ createdAt: -1 })
  if(!user){ console.log('No test user found'); process.exit(1) }
  user.role = 'admin'
  await user.save()
  console.log('Promoted', user.email, 'to admin')
  process.exit(0)
}

run().catch(e=>{ console.error(e); process.exit(1) })
