import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        lang: 'es',
        name: 'Pokédex',
        short_name: 'Pokédex',
        description: 'Los 1025 Pokémon en 3D, cada uno en su mundo',
        theme_color: '#b80010',
        background_color: '#05080f',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'pwa-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Solo el programa se guarda al instalar. Los datos, los modelos y las imagenes se guardan a
        // medida que se ven: todo junto pesa mas de 40 MB.
        globPatterns: ['**/*.{js,css,html,svg}'],
        // three copia su propio decodificador en assets; el que se usa es el de /draco
        // La realidad aumentada solo la baja quien toca "Ver en tu casa": ver la regla de abajo
        globIgnores: [
          'draco/**',
          'assets/draco*',
          'models/**',
          'data/**',
          'voices/**',
          'cries/**',
          'assets/{ArSheet,arSession,arFile,arSize}-*',
        ],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin && /^\/assets\/(ArSheet|arSession|arFile|arSize)-/.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'dex-ar',
              expiration: { maxEntries: 12, purgeOnQuotaError: true },
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/data/'),
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'dex-data',
              // Una ficha por especie, los tres libros de modelos y los indices: unos 1031
              expiration: { maxEntries: 1100, purgeOnQuotaError: true },
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            urlPattern: ({ url, sameOrigin }) =>
              (sameOrigin && /^\/(models|draco)\//.test(url.pathname)) ||
              url.href.startsWith('https://cdn.jsdelivr.net/gh/Pokemon-3D-api/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'dex-models',
              expiration: {
                // De 80 a 180 KB cada uno, segun la carpeta: unos 30 MB con todo lleno
                maxEntries: 250,
                maxAgeSeconds: 60 * 60 * 24 * 60,
                purgeOnQuotaError: true,
              },
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            // Solo respuestas con CORS: el holograma lee la misma imagen como textura, y una guardada
            // sin CORS haria fallar ese pedido.
            urlPattern: /^https:\/\/raw\.githubusercontent\.com\/PokeAPI\/sprites\/.*/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'dex-pictures',
              expiration: {
                // Con las formas son unas 1300 grandes, mas las chicas de los botones, de 1 KB
                maxEntries: 1800,
                maxAgeSeconds: 60 * 60 * 24 * 30,
                purgeOnQuotaError: true,
              },
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin && /^\/(voices|cries)\//.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'dex-voices',
              // Unos 50 KB cada voz y 10 cada grito
              expiration: {
                maxEntries: 800,
                maxAgeSeconds: 60 * 60 * 24 * 60,
                purgeOnQuotaError: true,
              },
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'dex-fonts', cacheableResponse: { statuses: [0, 200] } },
          },
        ],
      },
    }),
  ],
})
