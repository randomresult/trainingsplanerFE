// nuxt.config.ts
export default defineNuxtConfig({
  compatibilityDate: '2024-04-03',
  devtools: { enabled: true },
  modules: ['@primevue/nuxt-module'],
  css: [
    'primevue/resources/themes/lara-light-blue/theme.css',
    'primevue/resources/primevue.css',
    'primeicons/primeicons.css',
  ],
  primevue: {
    cssLayerOrder: 'reset,primevue',
    components: {
      include: ['Button', 'Card', 'Menu', 'Menubar']
    },
    options: {
      ripple: true,
    }
  }
})