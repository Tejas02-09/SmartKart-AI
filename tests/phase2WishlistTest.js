/**
 * Phase 2 — Wishlist verification
 * Run: node tests/phase2WishlistTest.js
 */
require('dotenv').config()
const axios = require('axios')

const BASE = process.env.BASE || `http://localhost:${process.env.PORT || 5001}`

function pass(msg) { console.log(`✅ PASS — ${msg}`) }
function fail(msg) { console.error(`❌ FAIL — ${msg}`); process.exit(1) }

async function run() {
  console.log('\n=== PHASE 2: WISHLIST TEST ===\n')

  const ts = Date.now()
  const email = `wishlist+${ts}@example.com`
  const password = 'password123'

  // Register & login
  await axios.post(`${BASE}/users/register`, { name: 'Wishlist User', email, password })
  const login = await axios.post(`${BASE}/auth/login`, { email, password })
  const client = axios.create({ baseURL: BASE, headers: { Authorization: `Bearer ${login.data.token}` } })
  pass('User registered and logged in')

  // Unauthenticated access blocked
  try {
    await axios.get(`${BASE}/wishlist`)
    fail('Unauthenticated wishlist access should be blocked')
  } catch (e) {
    if (e.response?.status === 401) pass('Unauthenticated access blocked (401)')
    else fail(`Expected 401, got ${e.response?.status}`)
  }

  // Get product
  const products = await axios.get(`${BASE}/products?limit=5`)
  const list = products.data.products || products.data.results
  const product = list.find(p => p.stock > 0) || list[0]
  if (!product) fail('No products available')

  // Add to wishlist
  const added = await client.post(`${BASE}/wishlist`, { productId: product._id })
  if (!added.data.wishlist?.length) fail('Add to wishlist returned empty')
  pass(`Added "${product.name}" to wishlist`)

  // Duplicate add blocked
  try {
    await client.post(`${BASE}/wishlist`, { productId: product._id })
    fail('Duplicate wishlist add should fail')
  } catch (e) {
    if (e.response?.status === 400) pass('Duplicate add blocked (400)')
    else fail(`Expected 400 for duplicate, got ${e.response?.status}`)
  }

  // View wishlist
  const view = await client.get(`${BASE}/wishlist`)
  if (view.data.wishlist.length !== 1) fail('Wishlist should have 1 item')
  pass('View wishlist works')

  // Move to cart
  await client.post(`${BASE}/wishlist/${product._id}/move-to-cart`)
  const afterMove = await client.get(`${BASE}/wishlist`)
  const cart = await client.get(`${BASE}/cart`)
  if (afterMove.data.wishlist.length !== 0) fail('Wishlist should be empty after move')
  if (!cart.data.cart?.length) fail('Cart should have item after move')
  pass('Move to cart works')

  // Re-add and remove
  await client.post(`${BASE}/wishlist`, { productId: product._id })
  await client.delete(`${BASE}/wishlist/${product._id}`)
  const afterRemove = await client.get(`${BASE}/wishlist`)
  if (afterRemove.data.wishlist.length !== 0) fail('Remove from wishlist failed')
  pass('Remove from wishlist works')

  // Phase 1 regression — admin still works
  try {
    const adminLogin = await axios.post(`${BASE}/auth/login`, {
      email: 'admin@smartcart.com',
      password: 'admin123'
    })
    const admin = axios.create({
      baseURL: BASE,
      headers: { Authorization: `Bearer ${adminLogin.data.token}` }
    })
    await admin.get(`${BASE}/admin/stats`)
    pass('Phase 1 admin panel still works')
  } catch {
    fail('Phase 1 regression failed')
  }

  // Core cart still works
  await client.post(`${BASE}/cart`, { productId: product._id, quantity: 1 })
  pass('Existing cart still works')

  console.log('\n══════════════════════════════════════')
  console.log('PHASE 2: WISHLIST — ALL TESTS PASSED ✅')
  console.log('══════════════════════════════════════\n')
}

run().catch(e => {
  console.error('Test crashed:', e.response?.data || e.message)
  process.exit(1)
})
