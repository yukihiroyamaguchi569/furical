import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  // Relative, so the page works both at the root of a domain and under /furical/.
  base: './',
  plugins: [vue()],
})
