import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // open: true removed — causes hangs in IDE terminals
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'recharts', 'xlsx', 'zustand', 'lucide-react'],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-recharts': ['recharts'],
          'vendor-xlsx': ['xlsx'],
          'vendor-zustand': ['zustand'],
        },
      },
    },
  },
})
