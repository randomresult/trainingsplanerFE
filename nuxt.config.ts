// nuxt.config.ts
export default defineNuxtConfig({
  css: [
    'primevue/resources/themes/lara-dark-blue/theme.css',
    'primevue/resources/primevue.css',
    'primeicons/primeicons.css',
    '@/assets/styles/theme.css',
    '@/assets/styles/primevue.css',
    '@/assets/styles/layout.css'
  ],

  plugins: [
    '~/plugins/primevue.js'
  ],

  build: {
    transpile: ['primevue']
  },

  modules: [
    '@pinia/nuxt',
    '@vite-pwa/nuxt'
  ],

  pwa: {
    registerType: 'autoUpdate',
    injectRegister: 'auto',
    workbox: {
      navigateFallback: '/offline',
      navigateFallbackDenylist: [/^\/api\//, /^\/_nuxt\/.*\.(?:js|css)$/, /^\/favicon\.ico$/],
      precacheEntries: [
        { url: '/', revision: '1' },
        { url: '/offline', revision: '1' },
        { url: '/player-dashboard', revision: '1' },
        { url: '/player-exercises', revision: '1' },
        { url: '/player-trainings', revision: '1' },
        { url: '/player-login', revision: '1' },
        { url: '/login', revision: '1' }
      ],
      globPatterns: ['**/*.{js,css,html,png,svg,ico,woff,woff2}'],
      globIgnores: ['**/node_modules/**/*'],
      skipWaiting: true,
      clientsClaim: true,
      cleanupOutdatedCaches: true,
      additionalManifestEntries: [
        { url: '/_nuxt/entry.css', revision: null },
        { url: '/_nuxt/entry.js', revision: null }
      ],
      runtimeCaching: [
        {
          urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
          handler: 'CacheFirst',
          options: {
            cacheName: 'google-fonts-cache',
            expiration: {
              maxEntries: 10,
              maxAgeSeconds: 60 * 60 * 24 * 365 // 1 year
            }
          }
        },
        {
          urlPattern: /^https:\/\/trainingsplaner-strapi\.onrender\.com\/api\/.*/i,
          handler: 'NetworkFirst',
          options: {
            cacheName: 'api-cache',
            networkTimeoutSeconds: 5,
            expiration: {
              maxEntries: 100,
              maxAgeSeconds: 60 * 60 * 24 * 7 // 1 week
            },
            cacheableResponse: {
              statuses: [0, 200]
            }
          }
        },
        {
          urlPattern: /^\/_nuxt\/.*/,
          handler: 'CacheFirst',
          options: {
            cacheName: 'nuxt-assets',
            expiration: {
              maxEntries: 100,
              maxAgeSeconds: 60 * 60 * 24 * 365 // 1 year
            }
          }
        },
        {
          urlPattern: ({ request }) => request.mode === 'navigate' && !request.url.includes('/api/'),
          handler: 'CacheFirst',
          options: {
            cacheName: 'pages',
            networkTimeoutSeconds: 3,
            expiration: {
              maxEntries: 50,
              maxAgeSeconds: 60 * 60 * 24 * 7 // 1 week
            }
          }
        }
      ]
    },
    manifest: {
      name: 'Trainingsplaner - Tischtennis App',
      short_name: 'Trainingsplaner',
      description: 'Offline-fähige Tischtennis Trainingsplaner App für Spieler und Trainer',
      theme_color: '#1976d2',
      background_color: '#ffffff',
      display: 'standalone',
      orientation: 'portrait-primary',
      scope: '/',
      start_url: '/',
      categories: ['sports', 'productivity'],
      icons: [
        {
          src: 'favicon.ico',
          sizes: '64x64 32x32 24x24 16x16',
          type: 'image/x-icon'
        },
        {
          src: 'favicon.ico',
          sizes: '192x192',
          type: 'image/png',
          purpose: 'any maskable'
        },
        {
          src: 'favicon.ico', 
          sizes: '512x512',
          type: 'image/png',
          purpose: 'any maskable'
        }
      ]
    }
  },

  // Middleware wird in Nuxt 3 automatisch aus dem middleware-Verzeichnis geladen
  primevue: {
    components: {
      include: ['*']
    },
    directives: ['Tooltip']
  },

  compatibilityDate: '2025-05-05'
})