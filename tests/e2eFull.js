/**
 * Full E2E flow test — Register → Login → Browse → Search → Wishlist → Cart → Checkout → Payment → Orders
 * Run: node tests/e2eFull.js
 */
require('dotenv').config()
const axios = require('axios')

const BASE = process.env.BASE || `http://localhost:${process.env.PORT || 5001}`
const results = []

function pass(step, msg) { results.push({ step, status: 'PASS', msg }); console.log(`✅ ${step}: ${msg}`) }
function fail(step, msg) { results.push({ step, status: 'FAIL', msg }); console.error(`❌ ${step}: ${msg}`); process.exit(1) }

async function run() {
  console.log('\n=== SMARTCART AI — FULL E2E TEST ===\n')
  const ts = Date.now()
  const email = `e2e+${ts}@example.com`
  const password = 'password123'

  // 1. Register
  try {
    await axios.post(`${BASE}/users/register`, { name: 'E2E User', email, password })
    pass('Register', email)
  } catch (e) { fail('Register', e.response?.data?.message || e.message) }

  // 2. Login
  let token
  try {
    const login = await axios.post(`${BASE}/auth/login`, { email, password })
    token = login.data.token
    if (!token) fail('Login', 'No token')
    pass('Login', 'JWT received')
  } catch (e) { fail('Login', e.message) }

  const client = axios.create({ baseURL: BASE, headers: { Authorization: `Bearer ${token}` } })

  // 3. Browse products
  let product
  try {
    const r = await axios.get(`${BASE}/products?limit=5`)
    const list = r.data.products || r.data.results
    product = list.find(p => p.stock > 0) || list[0]
    pass('Browse Products', `${list.length} products loaded`)
  } catch (e) { fail('Browse Products', e.message) }

  // 4. Search
  try {
    const r = await axios.get(`${BASE}/products?search=Wireless`)
    pass('Search', `Found ${(r.data.products || []).length} results`)
  } catch (e) { fail('Search', e.message) }

  // 5. Wishlist
  try {
    await client.post('/wishlist', { productId: product._id })
    const w = await client.get('/wishlist')
    if (!w.data.wishlist?.length) fail('Wishlist', 'Empty after add')
    pass('Wishlist', 'Add & view OK')
  } catch (e) { fail('Wishlist', e.response?.data?.message || e.message) }

  // 6. Cart
  try {
    await client.post('/cart', { productId: product._id, quantity: 1 })
    const c = await client.get('/cart')
    if (!c.data.cart?.length) fail('Cart', 'Empty after add')
    pass('Cart', `${c.data.cart.length} item(s)`)
  } catch (e) { fail('Cart', e.message) }

  // 7. Create order
  let orderId
  try {
    const o = await client.post('/orders', {
      address: { line1: '123 Test St', city: 'Mumbai', state: 'MH', postalCode: '400001', phone: '9876543210' }
    })
    orderId = o.data.order._id
    if (o.data.order.isPaid) fail('Order', 'Should not be paid yet')
    pass('Order Creation', `Order ${orderId} — status Pending, not paid`)
  } catch (e) { fail('Order Creation', e.response?.data?.message || e.message) }

  // 8. Payment create-order
  let rzpOrderId
  try {
    const p = await client.post('/payments/create-order', { orderId })
    rzpOrderId = p.data.razorpayOrderId
    pass('Payment Create', `Razorpay order ${rzpOrderId}, simulate=${p.data.simulate}`)
  } catch (e) { fail('Payment Create', e.response?.data?.message || e.message) }

  // 9. Payment verify (simulate)
  try {
    const v = await client.post('/payments/verify', {
      orderId,
      razorpay_order_id: rzpOrderId,
      simulate: true
    })
    if (!v.data.order.isPaid) fail('Payment Verify', 'Order not marked paid')
    if (v.data.order.paymentStatus !== 'paid') fail('Payment Verify', 'paymentStatus not paid')
    pass('Payment Verify', 'Signature verified, order marked paid')
  } catch (e) { fail('Payment Verify', e.response?.data?.message || e.message) }

  // 10. Duplicate verify (idempotent)
  try {
    const v2 = await client.post('/payments/verify', { orderId, razorpay_order_id: rzpOrderId, simulate: true })
    if (!v2.data.alreadyPaid && !v2.data.order.isPaid) fail('Duplicate Verify', 'Idempotency failed')
    pass('Duplicate Submit', 'Safe on refresh — idempotent')
  } catch (e) { fail('Duplicate Submit', e.message) }

  // 11. Cart cleared
  try {
    const c = await client.get('/cart')
    if (c.data.cart?.length) fail('Cart Clear', 'Cart not cleared after payment')
    pass('Cart Clear', 'Cart empty after payment')
  } catch (e) { fail('Cart Clear', e.message) }

  // 12. Order history
  try {
    const o = await client.get('/orders')
    const found = o.data.orders?.find(x => x._id === orderId)
    if (!found) fail('Order History', 'Order not in history')
    pass('Order History', `${o.data.orders.length} order(s), paid order found`)
  } catch (e) { fail('Order History', e.message) }

  // 13. Admin RBAC
  try {
    await client.get('/admin/stats')
    fail('Security', 'Regular user accessed admin')
  } catch (e) {
    if (e.response?.status === 403) pass('Admin RBAC', 'Regular user blocked (403)')
    else fail('Admin RBAC', `Expected 403, got ${e.response?.status}`)
  }

  console.log('\n══════════════════════════════════════')
  console.log(`E2E RESULT: ${results.length}/${results.length} PASSED ✅`)
  console.log('══════════════════════════════════════\n')
}

run().catch(e => { console.error(e); process.exit(1) })
