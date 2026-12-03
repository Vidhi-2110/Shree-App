import axios from 'axios'

// The one axios instance. It adds the signed-in person's token to every request.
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

// Mock mode (the default): features answer from src/lib/mock and their own mock.js, with changes kept in memory.
// Real mode (VITE_USE_MOCK=false): the same functions call the backend through the axios instance.
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

const delay = (ms) => new Promise((r) => setTimeout(r, ms))

// Every feature's api.js goes through this: run mockFn in mock mode, otherwise realFn (an axios call) and unwrap .data.
export async function call(mockFn, realFn) {
  if (USE_MOCK) {
    await delay(300) // so loading states are visible while building the UI
    return structuredClone(await mockFn())
  }
  return (await realFn()).data
}

export default api
