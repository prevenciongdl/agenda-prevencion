import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// El sitio se publica en https://prevenciongdl.github.io/agenda-prevencion/
export default defineConfig({
  base: '/agenda-prevencion/',
  plugins: [react()],
  test: {
    include: ['src/**/*.test.{js,ts,tsx}'],
    environment: 'jsdom',
    setupFiles: 'src/pruebas/preparar.ts',
    // Las pruebas nunca usan las claves del .env
    env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_PUBLISHABLE_KEY: '' },
  },
})
