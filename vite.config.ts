import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 打包产物用相对路径，Electron 以 file:// 加载 dist/index.html
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    port: 5273,
    strictPort: true
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'chrome128'
  }
})
