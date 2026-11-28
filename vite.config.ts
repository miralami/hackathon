import { defineConfig } from 'vite'

// base './' supaya hasil build bisa di-zip ke itch.io / dibuka dari folder statis.
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
  },
})
