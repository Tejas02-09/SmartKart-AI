import axios from 'axios'

const instance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || 'http://localhost:5001',
  timeout: 30000
})

instance.interceptors.request.use((config) => {
  const token = localStorage.getItem('smartcart_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export default instance