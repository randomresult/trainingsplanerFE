<template>
  <div>
    <ClientOnly>
      <div>
        <Toast />
        <MainMenu />
        <OfflineIndicator />
        <DataSyncProgress />
      </div>
    </ClientOnly>
    <NuxtPage />
  </div>
</template>

<script setup>
import { useAuthStore } from '~/stores/auth'
import { useOfflineStore } from '~/stores/offline'
import { useRoute } from 'vue-router'
import { computed, onMounted, ref } from 'vue'
import MainMenu from '~/components/mainmenu.vue'
import OfflineIndicator from '~/components/common/OfflineIndicator.vue'
import DataSyncProgress from '~/components/common/DataSyncProgress.vue'

const route = useRoute()
const authStore = useAuthStore()
const offlineStore = useOfflineStore()

// Initialisiere Auth-Status beim Laden
onMounted(() => {
  if (process.client) {
    authStore.initializeFromStorage()
    // Initialize offline functionality
    offlineStore.updateOnlineStatus()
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