import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src')
    }
  },
  // 防止 Vite 把 Tauri 相关的环境变量屏蔽
  clearScreen: false,
  server: {
    port: 5173,
    strictPort: true,
    // Tauri 需要监听所有地址
    host: true,
    watch: {
      // 忽略 Rust 编译目录，避免 EBUSY 错误
      ignored: ['**/src-tauri/**']
    }
  }
})
