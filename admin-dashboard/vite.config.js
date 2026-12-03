import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // "@/..." means "src/..." everywhere, so imports never need "../../../".
  build: { chunkSizeWarningLimit: 1200 }, // one bundle of about 1.1 MB is fine for an internal admin tool
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
})
