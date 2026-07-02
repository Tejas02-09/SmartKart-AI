/**
 * End-to-end API test for SMARTCART core features.
 * Run: node tests/e2e.js
 */
require('dotenv').config()
const axios = require('axios')

const BASE = process.env.BASE || `http://localhost:${process.env.PORT || 5001}`
const sleep = ms => new Promise(r => setTimeout(r, ms))

async function run() {
  console.log('E2E test started —', BASE)

  for (let i = 0; i < 20; i++) {
    try { await axios.get(`${BASE}/health`); break } catch { process.stdout.write('.'); await sleep(500) }
  }

  try {
    const ts = Date.now()
    const email = `test+${ts}@example.com`
    const password = 'password123'

    console.log('\nRegistering', email)
    const reg = await axios.post(`${BASE}/users/register`, { name: 'E2E Test', email, password })
    console.log('Register:', reg.status)

    const login = await axios.post(`${BASE}/auth/login`, { email, password })
    const token = login.data.token
    console.log('Token received, length:', token?.length)

    const client = axios.create({ baseURL: BASE, headers: { Authorization: `Bearer ${token}` } })

    const profile = await client.get('/auth/profile')
    console.log('Profile ok:', profile.data.user.email)

    const products = await axios.get(`${BASE}/products?limit=50`)
    const list = products.data.products || products.data.results || []
    console.log('Products count:', list.length)

    const first = list.find(p => p.stock > 0) || list[0]
    if (!first) { console.warn('No products — run node scripts/seedProducts.js'); return }

    await client.post('/cart', { productId: first._id, quantity: 1 })
    const cart = await client.get('/cart')
    console.log('Cart items:', cart.data.cart.length)

    console.log('\nE2E PASSED')
  } catch (e) {
    console.error('E2E failed', e.response?.data || e.message)
    process.exit(1)
  }
}

run()
