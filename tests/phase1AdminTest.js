/**
 * Phase 1 — Admin Panel verification
 * Run: node tests/phase1AdminTest.js
 * Prerequisites: backend running, admin seeded (node scripts/seedAdmin.js)
 */
require('dotenv').config()
const axios = require('axios')

const BASE = process.env.BASE || `http://localhost:${process.env.PORT || 5001}`
const ADMIN_EMAIL = 'admin@smartcart.com'
const ADMIN_PASS = 'admin123'

function pass(msg) { console.log(`✅ PASS — ${msg}`) }
function fail(msg) { console.error(`❌ FAIL — ${msg}`); process.exit(1) }

async function run() {
  console.log('\n=== PHASE 1: ADMIN PANEL TEST ===\n')

  // 1. Admin login
  let adminToken
  try {
    const login = await axios.post(`${BASE}/auth/login`, { email: ADMIN_EMAIL, password: ADMIN_PASS })
    adminToken = login.data.token
    if (login.data.user?.role !== 'admin') fail('Admin login did not return admin role')
    pass('Admin login successful')
  } catch (e) {
    fail(`Admin login failed — run: node scripts/seedAdmin.js (${e.response?.data?.message || e.message})`)
  }

  const admin = axios.create({ baseURL: BASE, headers: { Authorization: `Bearer ${adminToken}` } })

  // 2. Dashboard stats
  try {
    const stats = await admin.get('/admin/stats')
    const s = stats.data.stats
    if (typeof s.totalProducts !== 'number') fail('Stats missing totalProducts')
    if (typeof s.totalUsers !== 'number') fail('Stats missing totalUsers')
    if (typeof s.totalOrders !== 'number') fail('Stats missing totalOrders')
    if (typeof s.totalRevenue !== 'number') fail('Stats missing totalRevenue')
    pass(`Dashboard stats: ${s.totalProducts} products, ${s.totalUsers} users, ${s.totalOrders} orders, ₹${s.totalRevenue} revenue`)
  } catch (e) {
    fail(`Dashboard stats failed: ${e.response?.data?.message || e.message}`)
  }

  // 3. RBAC — regular user cannot access admin
  const ts = Date.now()
  const userEmail = `phase1user+${ts}@example.com`
  await axios.post(`${BASE}/users/register`, { name: 'Phase1 User', email: userEmail, password: 'password123' })
  const userLogin = await axios.post(`${BASE}/auth/login`, { email: userEmail, password: 'password123' })
  const userClient = axios.create({ baseURL: BASE, headers: { Authorization: `Bearer ${userLogin.data.token}` } })

  try {
    await userClient.get('/admin/stats')
    fail('Regular user should NOT access /admin/stats')
  } catch (e) {
    if (e.response?.status === 403) pass('RBAC: regular user blocked from admin routes (403)')
    else fail(`Expected 403 for regular user, got ${e.response?.status}`)
  }

  // 4. Admin product CRUD
  let productId
  try {
    const created = await admin.post('/products', {
      name: `Test Product ${ts}`,
      price: 999,
      stock: 25,
      description: 'Phase 1 test product',
      category: 'Electronics',
      images: ['https://placehold.co/600x400?text=Test']
    })
    productId = created.data.product._id
    pass('Admin added product')

    await admin.put(`/products/${productId}`, { stock: 5 })
    pass('Admin updated product stock')

    await admin.delete(`/products/${productId}`)
    pass('Admin deleted product')
  } catch (e) {
    fail(`Product CRUD failed: ${e.response?.data?.message || e.message}`)
  }

  // 5. Admin user management
  try {
    const users = await admin.get('/admin/users')
    if (!users.data.users?.length) fail('No users returned')
    pass(`User list: ${users.data.users.length} users`)

    const search = await admin.get(`/admin/users?search=${encodeURIComponent('Phase1')}`)
    if (!search.data.users.some(u => u.email === userEmail)) fail('User search failed')
    pass('User search works')
  } catch (e) {
    fail(`User management failed: ${e.response?.data?.message || e.message}`)
  }

  // 6. Existing features still work
  try {
    const products = await axios.get(`${BASE}/products?limit=5`)
    const list = products.data.products || products.data.results
    if (!list?.length) fail('Public products endpoint broken')
    pass('Existing /products endpoint still works')

    await userClient.post('/cart', { productId: list[0]._id, quantity: 1 })
    const cart = await userClient.get('/cart')
    if (!cart.data.cart?.length) fail('Cart broken')
    pass('Existing cart functionality still works')
  } catch (e) {
    fail(`Regression test failed: ${e.response?.data?.message || e.message}`)
  }

  console.log('\n══════════════════════════════════════')
  console.log('PHASE 1: ADMIN PANEL — ALL TESTS PASSED ✅')
  console.log('══════════════════════════════════════\n')
}

run().catch(e => { console.error(e); process.exit(1) })
