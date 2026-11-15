import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    dedupe: ['react', 'react-dom'],
  },
  server: {
    port: "5666",
    proxy: {
      '/api': {
        target: 'http://localhost:5657',
        changeOrigin: true,
      },
    }
  },
})
