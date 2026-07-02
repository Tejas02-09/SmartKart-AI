const axios = require('axios')

async function run(){
  try{
    const r = await axios.get('http://localhost:5000/products')
    console.log('Status', r.status)
    console.log('Data keys', Object.keys(r.data))
    console.log('Sample', Array.isArray(r.data) ? r.data[0] : (r.data.products ? r.data.products[0] : r.data.results && r.data.results[0]))
  }catch(e){
    console.error('Error', e.message)
    if(e.response) console.error('Resp data', e.response.data)
  }
}
run()
