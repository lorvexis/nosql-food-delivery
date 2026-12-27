import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../', import.meta.url))
dotenv.config({ path: root + '.env', quiet: true })
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    fs: { allow: [root] },
    proxy: { '/api': 'http://127.0.0.1:' + (process.env.PORT || 4100) },
  },
})
