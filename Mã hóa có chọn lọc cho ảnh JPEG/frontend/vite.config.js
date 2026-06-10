import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    open: true,        // Tự động mở browser khi chạy
    port: 5173,
  }
})