<template>
  <div>
    <ClientOnly>
      <div>
        <Toast />
        <MainMenu />
      </div>
    </ClientOnly>
    <NuxtPage />
  </div>
</template>

<script setup>
import { useAuthStore } from '~/stores/auth'
import { useRoute } from 'vue-router'
import { computed, onMounted, ref } from 'vue'
import MainMenu from '~/components/mainmenu.vue'

const route = useRoute()
const authStore = useAuthStore()

// Initialisiere Auth-Status beim Laden
onMounted(() => {
  if (process.client) {
    authStore.initializeFromStorage()
  }
})
</script>

<style>
html {
  font-family: 'Inter', sans-serif;
}

body {
  margin: 0;
  background: var(--surface-ground);
  color: var(--text-color);
}
</style>