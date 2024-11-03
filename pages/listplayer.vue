<template>
  <div class="container mx-auto p-4">
    <h1 class="text-4xl font-bold mb-6">Tischtennisspieler</h1>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <Card v-for="player in players"
            :key="player.documentId"
            class="player-card">
        <template #header>
          <div class="player-image-container">
            <img
                :src="`https://www.gravatar.com/avatar/${player.documentId}?d=mp`"
                :alt="player.firstname"
                class="player-image"
            />
          </div>
        </template>

        <template #title>
          <div class="player-name">
            {{ player.firstname || '' }} {{ player.Name || 'Name nicht verfügbar' }}
          </div>
        </template>

        <template #content>
          <div class="player-details">
            <span v-if="player.ttrating" class="detail-item">
              <i class="pi pi-chart-line"></i>
              TTR: {{ player.ttrating }}
            </span>
            <span v-if="player.playinghand" class="detail-item">
              <i class="pi pi-table"></i>
              Spielhand: {{ player.playinghand }}
            </span>
          </div>
        </template>

        <template #footer>
          <div class="card-footer">
            <Button
                icon="pi pi-arrow-right"
                label="Details"
                link
                @click="navigateToPlayer(player.documentId)"
            />
          </div>
        </template>
      </Card>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import Card from 'primevue/card'
import Button from 'primevue/button'

const players = ref([])
const router = useRouter()

const navigateToPlayer = (documentId) => {
  router.push(`/player/${documentId}`)
}

onMounted(async () => {
  try {
    const response = await fetch('https://trainingsplaner-strapi.onrender.com/api/players?populate=*')
    const result = await response.json()
    players.value = result.data
  } catch (error) {
    console.error('Error fetching players:', error)
  }
})
</script>

<style scoped>
.player-card {
  @apply h-full;
}

.player-image-container {
  @apply h-48 flex items-center justify-center bg-gray-100;
}

.player-image {
  @apply w-32 h-32 object-cover rounded-full;
}

.player-name {
  @apply text-xl font-semibold mb-2;
}

.player-details {
  @apply space-y-2;
}

.detail-item {
  @apply flex items-center gap-2;
}

.card-footer {
  @apply flex justify-end mt-4;
}

/* PrimeVue Card Overrides */
:deep(.p-card) {
  height: 100%;
}

:deep(.p-card-body) {
  height: 100%;
  display: flex;
  flex-direction: column;
}

:deep(.p-card-content) {
  flex-grow: 1;
  padding: 0;
}
</style>