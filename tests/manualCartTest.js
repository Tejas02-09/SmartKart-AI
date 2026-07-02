const axios = require('axios')
;(async ()=>{
  const base = process.env.BASE || 'http://localhost:5001'
  try{
    const ts = Date.now()
    const email = `cart+${ts}@example.com`
    const password = 'password123'
    console.log('Registering', email)
    await axios.post(base + '/users/register', { name: 'Cart Test', email, password })
    const login = await axios.post(base + '/auth/login', { email, password })
    const token = login.data.token
    console.log('Logged in, token len', token.length)
    const client = axios.create({ baseURL: base, headers: { Authorization: `Bearer ${token}` } })
    const products = await axios.get(base + '/products')
    const list = products.data.results || products.data
    const p = list.find(x=> x.stock>0) || list[0]
    console.log('Adding to cart product', p.name, p._id)
    await client.post('/cart', { productId: p._id, quantity: 1 })
    const cart = await client.get('/cart')
    console.log('Cart items', cart.data.cart.length)
  }catch(e){ if(e.response) console.error('API error', e.response.status, e.response.data); else console.error(e.message) }
})()
