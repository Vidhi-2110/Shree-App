import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // Mock mode answers from sample data with no sign-in check: never ship it.
  if (command === 'build' && env.VITE_USE_MOCK === 'true') {
    throw new Error('VITE_USE_MOCK=true is for building screens only. Set it to false (or leave it out) for a build.')
  }
  return {
    plugins: [react(), tailwindcss()],
    // "@/..." means "src/..." everywhere, so imports never need "../../../".
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    build: { chunkSizeWarningLimit: 1200 }, // one bundle of about 1.1 MB is fine for an internal admin tool
    // In development the admin API is reached through this server, so the session cookie stays on one address.
    server: {
      proxy: {
        '/admin/v1': {
          target: env.VITE_PROXY_TARGET || 'http://127.0.0.1:8001',
          changeOrigin: true, // the staging server answers by host name
          secure: true,
        },
      },
    },
  }
})
