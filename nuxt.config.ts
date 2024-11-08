// nuxt.config.ts
export default defineNuxtConfig({
  css: [
    'primevue/resources/themes/lara-light-blue/theme.css',
    'primevue/resources/primevue.css',
    'primeicons/primeicons.css'
  ],
  plugins: [
    '~/plugins/primevue.js'
  ],
  build: {
    transpile: ['primevue']
  },
  primevue: {
      components: {
        Toast: true,
        ConfirmDialog: true
      }
}
})
