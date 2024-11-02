import Aura from '@primevue/themes/aura';

export default defineNuxtConfig({
  compatibilityDate: '2024-04-03',
  devtools: { enabled: true },
  modules: [
    '@primevue/nuxt-module'
  ],
  primevue: {
    options: {
      ripple: true,
    },
    components: {
      include: ['Card', 'Button', 'DataView']  // DataView hinzugefügt
    },
    theme: {
      name: "aura",
    }
  }
})