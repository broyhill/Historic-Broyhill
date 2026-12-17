import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    rollupOptions: {
      output: {
        // Splits heavy vendors so the first page only loads what it needs.
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (/@dnd-kit/.test(id)) return 'dnd'
          if (/react-hook-form|@hookform|zod/.test(id)) return 'forms'
          if (/radix-ui|@radix-ui|@floating-ui/.test(id)) return 'radix'
          if (/@tanstack/.test(id)) return 'query'
          if (/react-dom|react-router|scheduler|\/react\//.test(id)) return 'react'
          if (/lucide-react/.test(id)) return 'icons'
        },
      },
    },
  },
})
