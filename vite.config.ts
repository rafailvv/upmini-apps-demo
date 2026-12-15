import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      // Zod 4.6.7 quotes the directive in prose. Rollup interprets even quoted
      // examples as annotations. Remove this once those comments change upstream.
      name: 'zod-pure-comment-examples',
      apply: 'build',
      transform: {
        filter: { id: /\/node_modules\/zod\/v4\/core\/(?:util|regexes)\.js$/ },
        handler(code) {
          const updated = code.replace(
            /^(\/\/ Wrapped in a | \* esbuild will not drop a )`@__PURE__`/gm,
            '$1`pure hint`',
          )
          if (updated !== code) return { code: updated, map: null }
        },
      },
    },
    {
      name: 'handle-html5-routing',
      configurePreviewServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (!req.url) return next()
          // If request starts with /miniapp/, strip the prefix so assets are served correctly
          if (req.url.startsWith('/miniapp/')) {
            // e.g., /miniapp/assets/... -> /assets/...
            req.url = req.url.replace(/^\/miniapp/, '')
          }
          if (!req.url.includes('.') && !req.url.includes('/assets/')) {
            req.url = '/index.html'
          }
          next()
        })
      }
    }
  ],
  base: '/', // Используем абсолютные пути
  server: {
    host: true,
    port: 4173,
    strictPort: true,
    cors: true,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
      'X-Frame-Options': 'SAMEORIGIN',
      'Content-Security-Policy': "frame-ancestors 'self' https://web.telegram.org"
    }
  },
  preview: {
    host: true,
    port: 4173,
    strictPort: true,
    cors: true,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
      'X-Frame-Options': 'SAMEORIGIN',
      'Content-Security-Policy': "frame-ancestors 'self' https://web.telegram.org"
    },
    allowedHosts: [
      'localhost',
      '127.0.0.1',
      'test.upmini.app',
      'muskrat-harmless-ideally.ngrok-free.app',
      '.ngrok-free.app', // Разрешаем все поддомены ngrok
      '.ngrok.io', // Альтернативный домен ngrok
      'web.telegram.org', // Telegram WebApp
      't.me' // Telegram
    ]
  },
  build: {
    // Настройки для правильной обработки ассетов
    assetsDir: 'assets',
    rollupOptions: {
      output: {
        assetFileNames: 'assets/[name]-[hash][extname]',
        chunkFileNames: 'assets/[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js'
      }
    },
    // Оптимизации для мобильных устройств
    target: 'es2015'
  }
})
