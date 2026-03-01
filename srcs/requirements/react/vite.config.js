import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    // Target modern evergreen browsers: Chrome 87+, Firefox 78+, Safari 14+, Edge 88+
    target: ['chrome87', 'firefox78', 'safari14', 'edge88'],
  },
})
