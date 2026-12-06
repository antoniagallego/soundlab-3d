import { defineConfig } from 'vite'

export default defineConfig({
  base: '/soundlab-3d/',
  build: {
    chunkSizeWarningLimit: 620,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/three/')) return 'three'
          if (id.includes('/node_modules/chart.js/') || id.includes('/node_modules/@kurkle/')) return 'charts'
        },
      },
    },
  },
})

