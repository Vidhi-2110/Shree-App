import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
})

api.interceptors.request.use((config) => {
  try {
    const token = JSON.parse(localStorage.getItem('auth'))?.token
    if (token) config.headers.Authorization = `Bearer ${token}`
  } catch { /* ignore */ }
  return config
})

export default api
