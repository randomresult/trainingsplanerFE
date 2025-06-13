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
    workbox: {
      navigateFallback: '/offline',
      globPatterns: ['**/*.{js,css,html,png,svg,ico}'],
      runtimeCaching: [
        {
          urlPattern: /^https:\/\/trainingsplaner-strapi\.onrender\.com\/api\/.*/i,
          handler: 'CacheFirst',
          options: {
            cacheName: 'api-cache',
            expiration: {
              maxEntries: 50,
              maxAgeSeconds: 60 * 60 * 24 * 7 // 1 week
            },
            cacheableResponse: {
              statuses: [0, 200]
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