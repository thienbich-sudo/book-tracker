import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 4000,
    strictPort: true,
    proxy: {
      '/ajax': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,
      },
      '/get': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,
      }
    }
  }
})
