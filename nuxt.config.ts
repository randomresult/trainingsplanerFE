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
    '~/plugins/primevue.ts'
  ],
  build: {
    transpile: ['primevue']
  },
  modules: [
    '@pinia/nuxt',
  ],
  primevue: {
    components: {
      include: ['*']
    },
    directives: {
      include: ['Tooltip']
    }
  },
  // Middleware wird in Nuxt 3 automatisch aus dem middleware-Verzeichnis geladen
})
