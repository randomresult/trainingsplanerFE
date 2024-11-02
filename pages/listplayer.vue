<template>
  <div class="p-4">
    <h1 class="text-4xl font-bold mb-6">Tischtennisspieler</h1>

    <!-- PrimeVue Grid Container -->
    <div class="grid">
      <!-- Einzelne Card mit fester Breite -->
      <div v-for="player in players"
           :key="player.id"
           class="col-12 sm:col-6 lg:col-4 xl:col-3 p-2">
        <Card class="player-card">
          <!-- Bild-Container mit fester Höhe -->
          <template #header>
            <div class="player-image-container">
              <img
                  :src="`https://www.gravatar.com/avatar/${player.id}?d=mp`"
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
  </div>
</template>

<script>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import Card from 'primevue/card'
import Button from 'primevue/button'

export default {
  components: {
    Card,
    Button
  },

  setup() {
    const players = ref([])
    const router = useRouter()

    const navigateToPlayer = (documentId) => {
      router.push(`/player/${documentId}`)
    }

    onMounted(async () => {
      try {
        const response = await fetch('https://trainingsplaner-strapi.onrender.com/api/players')
        const result = await response.json()
        players.value = result.data
        console.log('Players:', result.data)
      } catch (error) {
        console.error('Error fetching players:', error)
      }
    })

    return {
      players,
      navigateToPlayer
    }
  }
}
</script>

<style scoped>
/* Card Styles */
.player-card {
  height: 100%;
  max-width: 100%;
  transition: transform 0.2s, box-shadow 0.2s;
}

.player-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
}

/* Image Container Styles */
.player-image-container {
  height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--surface-ground);
  overflow: hidden;
}

.player-image {
  width: 150px;
  height: 150px;
  object-fit: cover;
  border-radius: 50%;
}

/* Player Details Styles */
.player-name {
  font-size: 1.25rem;
  font-weight: 600;
  margin-bottom: 0.5rem;
}

.player-details {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.detail-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.card-footer {
  display: flex;
  justify-content: flex-end;
  padding-top: 1rem;
}

/* Ensure proper grid behavior */
:deep(.p-grid) {
  display: flex;
  flex-wrap: wrap;
  margin-right: -0.5rem;
  margin-left: -0.5rem;
}

/* Card internal spacing */
:deep(.p-card-body) {
  padding: 1.25rem;
}

:deep(.p-card-content) {
  padding: 0;
  margin-top: 1rem;
}
</style>