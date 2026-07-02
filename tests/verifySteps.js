/**
 * SMARTCART Step-by-Step Verification Script
 * Run: node tests/verifySteps.js
 * Requires backend running on PORT from .env (default 5001)
 */
require('dotenv').config()
const axios = require('axios')

const BASE = process.env.BASE || `http://localhost:${process.env.PORT || 5001}`
const results = []

function pass(step, msg) {
  results.push({ step, status: 'PASS', msg })
  console.log(`\n✅ STEP ${step}: PASS — ${msg}`)
}

function fail(step, msg) {
  results.push({ step, status: 'FAIL', msg })
  console.log(`\n❌ STEP ${step}: FAIL — ${msg}`)
  process.exit(1)
}

const sleep = ms => new Promise(r => setTimeout(r, ms))

async function waitForServer() {
  for (let i = 0; i < 20; i++) {
    try {
      await axios.get(`${BASE}/health`)
      return true
    } catch {
      process.stdout.write('.')
      await sleep(500)
    }
  }
  return false
}

async function run() {
  console.log('SMARTCART Verification —', BASE)

  // STEP 1: Backend works
  const up = await waitForServer()
  if (!up) fail(1, 'Backend not responding on /health')
  pass(1, 'Backend server is running')

  // STEP 2: MongoDB connection
  const health = await axios.get(`${BASE}/health`)
  if (health.data.db !== 'connected') fail(2, `MongoDB status: ${health.data.db}`)
  pass(2, 'MongoDB connected')

  const ts = Date.now()
  const email = `verify+${ts}@example.com`
  const password = 'password123'

  // STEP 3: Registration
  try {
    const reg = await axios.post(`${BASE}/users/register`, { name: 'Verify User', email, password })
    if (reg.status !== 201) fail(3, `Unexpected status ${reg.status}`)
    pass(3, `User registered: ${email}`)
  } catch (e) {
    fail(3, e.response?.data?.message || e.message)
  }

  // STEP 4: Login
  let token
  try {
    const login = await axios.post(`${BASE}/auth/login`, { email, password })
    token = login.data.token
    if (!token) fail(4, 'No token returned')
    pass(4, 'Login successful, token received')
  } catch (e) {
    fail(4, e.response?.data?.message || e.message)
  }

  const client = axios.create({ baseURL: BASE, headers: { Authorization: `Bearer ${token}` } })

  // STEP 5: JWT works (protected profile route)
  try {
    const profile = await axios.get(`${BASE}/products`) // public — sanity
    const prof = await client.get('/auth/profile')
    if (prof.data.user.email !== email) fail(5, 'Profile email mismatch')
    pass(5, 'JWT auth verified via /auth/profile')
  } catch (e) {
    fail(5, e.response?.data?.message || e.message)
  }

  // STEP 6: Products load
  try {
    const products = await axios.get(`${BASE}/products?limit=50`)
    const list = products.data.products || products.data.results || []
    if (list.length < 40) fail(6, `Expected 40 products, found ${list.length}. Run: node scripts/seedProducts.js`)
    pass(6, `${list.length} products loaded`)
  } catch (e) {
    fail(6, e.response?.data?.message || e.message)
  }

  // STEP 7: Product details
  try {
    const all = await axios.get(`${BASE}/products?limit=1`)
    const list = all.data.products || all.data.results || []
    const id = list[0]._id
    const detail = await axios.get(`${BASE}/products/${id}`)
    if (!detail.data.product?.name) fail(7, 'Product detail missing name')
    pass(7, `Product detail loaded: ${detail.data.product.name}`)
  } catch (e) {
    fail(7, e.response?.data?.message || e.message)
  }

  // STEP 8: Cart functionality
  try {
    const all = await axios.get(`${BASE}/products?limit=50`)
    const list = all.data.products || all.data.results || []
    const product = list.find(p => p.stock > 0) || list[0]

    await client.post('/cart', { productId: product._id, quantity: 2 })
    const cart = await client.get('/cart')
    if (!cart.data.cart?.length) fail(8, 'Cart is empty after add')

    await client.put(`/cart/update/${product._id}`, { quantity: 3 })
    const updated = await client.get('/cart')
    const qty = updated.data.cart[0].quantity
    if (qty !== 3) fail(8, `Quantity update failed, got ${qty}`)

    await client.delete(`/cart/${product._id}`)
    const empty = await client.get('/cart')
    if (empty.data.cart.length !== 0) fail(8, 'Remove from cart failed')

    pass(8, 'Add, update quantity, remove — all working')
  } catch (e) {
    fail(8, e.response?.data?.message || e.message)
  }

  // STEP 9: UI polish (frontend build check)
  console.log('\n📋 STEP 9: UI — verify manually in browser at http://localhost:5173')
  console.log('   Check: Navbar, Hero, Product Cards, Search, Category Filter, Spinner, Toasts, Mobile layout')

  console.log('\n══════════════════════════════════════')
  console.log('Backend Steps 1–8: ALL PASS')
  console.log('Start frontend: cd frontend && npm run dev')
  console.log('══════════════════════════════════════\n')
}

run().catch(e => {
  console.error('Verification crashed:', e.message)
  process.exit(1)
})
