/**
 * Cart cleanup when products are deleted — API test
 * Run: node tests/cartStaleProductTest.js
 */
require('dotenv').config()
const axios = require('axios')
const mongoose = require('mongoose')
const Product = require('../models/product')
const Cart = require('../models/Cart')

const BASE = process.env.BASE || `http://localhost:${process.env.PORT || 5001}`

async function run() {
  const ts = Date.now()
  const email = `stale+${ts}@example.com`
  const password = 'password123'

  await axios.post(`${BASE}/users/register`, { name: 'Stale Cart Test', email, password })
  const login = await axios.post(`${BASE}/auth/login`, { email, password })
  const client = axios.create({ baseURL: BASE, headers: { Authorization: `Bearer ${login.data.token}` } })

  const products = await axios.get(`${BASE}/products?limit=5`)
  const list = products.data.products || products.data.results || []
  const target = list[0]
  if (!target) throw new Error('No products in DB')

  await client.post('/cart', { productId: target._id, quantity: 1 })
  let cart = await client.get('/cart')
  if (cart.data.cart.length !== 1) throw new Error('Expected 1 cart item')

  await mongoose.connect(process.env.MONGO_URI)
  await Product.findByIdAndDelete(target._id)
  mongoose.disconnect()

  cart = await client.get('/cart')
  if (cart.data.cart.length !== 0) throw new Error('Stale cart item should be removed on fetch')
  console.log('cartStaleProductTest PASSED')
}

run().catch(e => {
  console.error('cartStaleProductTest FAILED', e.response?.data || e.message)
  process.exit(1)
})
