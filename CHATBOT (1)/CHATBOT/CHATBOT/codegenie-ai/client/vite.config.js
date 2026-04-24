import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// viteSingleFile inlines all JS+CSS into index.html — required for VS Code Webviews. Only run in prod to avoid breaking JSX transformation in dev.
export default defineConfig(({ mode }) => ({
  plugins: [react(), mode === 'production' && viteSingleFile()].filter(Boolean),
  base: './',

  // ── Development proxy: forwards /api/* → http://localhost:3000 ──
  // This eliminates CORS issues and keeps API calls simple in dev.
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false,
      }
    }
  },

  build: {
    // Inline ALL assets — required for VS Code Webview single-file distribution
    assetsInlineLimit: 100_000_000,
    cssCodeSplit: false,
  },

  define: {
    // Expose backend URL; in dev the proxy handles /api so we use relative path
    'import.meta.env.VITE_API_URL': JSON.stringify(
      mode === 'production' ? 'http://localhost:3000/api' : '/api'
    )
  },

  optimizeDeps: {
    include: ['shared']
  },
  build: {
    commonjsOptions: {
      include: [/shared/, /node_modules/]
    }
  }
}))
