// nuxt.config.ts
export default defineNuxtConfig({
  css: [
    'primevue/resources/themes/bootstrap4-dark-blue/theme.css',
    'primevue/resources/primevue.css',
    'primeicons/primeicons.css',
    '@/assets/styles/tablet-optimized.css',
    '@/assets/styles/colors.css',
    '@/assets/styles/inputs.css'
  ],
  plugins: [
    '~/plugins/primevue.ts'
  ],
  build: {
    transpile: ['primevue']
  }
})
