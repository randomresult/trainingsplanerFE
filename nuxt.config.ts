// nuxt.config.ts
export default defineNuxtConfig({
  css: [
    'primevue/resources/themes/bootstrap4-dark-blue/theme.css',
    'primevue/resources/primevue.css',
    'primeicons/primeicons.css'
  ],
  plugins: [
    '~/plugins/primevue.ts'
  ],
  build: {
    transpile: ['primevue']
  }
})
