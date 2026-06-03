import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    proxy: {
      '/api': 'http://localhost:4000',
      '/orchestrator': {
        target: 'http://localhost:4005',
        ws: true
      }
    }
  },
  build: {
    outDir: '../frontend/dist',
  }
})
