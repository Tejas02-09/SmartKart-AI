const axios = require('axios')
;(async ()=>{
  const base = process.env.BASE || 'http://localhost:5001'
  try{
    const ts = Date.now()
    const email = `debug+${ts}@example.com`
    const password = 'password123'
    console.log('Registering', email)
    const reg = await axios.post(base + '/users/register', { name: 'Debug Test', email, password })
    console.log('Register status', reg.status, reg.data)
    const login = await axios.post(base + '/auth/login', { email, password })
    console.log('Login status', login.status, login.data)
  }catch(e){
    if(e.response) console.error('API error', e.response.status, e.response.data)
    else console.error('Error', e.message)
  }
})()
