<template>
  <div>
    <Toast />
    <div v-if="authStore.isAuthenticated">
      <mainmenu />
    </div>
    <NuxtPage />
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { useAuthStore } from '~/stores/auth'
import Mainmenu from '~/components/mainmenu.vue'

const authStore = useAuthStore()

onMounted(async () => {
  await authStore.initAuth()
})
</script>