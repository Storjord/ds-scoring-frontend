import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// xfwd sends X-Forwarded-* headers, as nginx does on Omegon (#4), so the backend
// builds the Google redirect URI on this origin.
const backend = { target: 'http://localhost:8080', xfwd: true }

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // The backend sends logins back to this port, so don't fall back to another.
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': backend,
      '/oauth2': backend,
      '/login/oauth2': backend,
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
  },
})
