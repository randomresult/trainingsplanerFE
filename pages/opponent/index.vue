<template>
  <div class="page-container">
    <h1 class="page-title">Gegner</h1>

    <div class="player-grid">
      <Card v-for="opponent in opponents"
            :key="opponent.documentId"
            class="player-card">
        <template #header>
          <div class="player-image-container">
            <img
                :src="getPlayerImage(opponent)"
                :alt="opponent.Name"
                class="player-image"
            />
          </div>
        </template>

        <template #title>
          <div class="player-name">
            {{ opponent.Name || 'Name nicht verfügbar' }}
          </div>
        </template>

        <template #content>
          <div class="player-details">
            <span>Spielhand: {{ opponent.Playhand}}</span>
            <span>Playstyle: {{ opponent.Playstyle}}</span>
            <span>Aktualisiert am:<br>{{ opponent.updatedAt}}</span>
          </div>
        </template>

        <template #footer>
          <div class="card-footer">
            <Button
                icon="pi pi-arrow-right"
                label="Details"
                class="p-button-primary"
                @click="navigateToPlayer(opponent.documentId)"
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

const opponents = ref([])
const router = useRouter()
const API_URL = 'https://trainingsplaner-strapi.onrender.com'

const getPlayerImage = (opponent) => {
  if (opponent.Image?.url) {
    // Wenn die URL mit einem Schrägstrich beginnt, fügen Sie die API-Basis-URL hinzu
    return opponent.Image.url.startsWith('/')
        ? `${API_URL}${opponent.Image.url}`
        : opponent.Image.url
  }
  // Fallback auf Gravatar
  return `https://www.gravatar.com/avatar/${opponent.documentId}?d=mp`
}

const navigateToPlayer = (documentId) => {
  router.push(`/opponent/details/${documentId}`)
}

onMounted(async () => {
  try {
    const response = await fetch(`${API_URL}/api/opponents?populate=*`)
    const result = await response.json()
    opponents.value = result.data
  } catch (error) {
    console.error('Error fetching opponents:', error)
  }
})
</script>

<style scoped>
.page-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem 1.5rem;
}

.page-title {
  color: var(--primary-color);
  font-size: 2.25rem;
  font-weight: 700;
  margin-bottom: 2rem;
}

.player-grid {
  display: grid;
  grid-template-columns: repeat(1, 1fr);
  gap: 2rem; /* Erhöhter Abstand zwischen den Karten */
}

@media (min-width: 640px) {
  .player-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 1024px) {
  .player-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

.player-card {
  height: auto; /* Geändert von 100% zu auto */
  background: var(--surface-800);
  border: 1px solid var(--surface-700);
  border-radius: 8px;
  transition: transform 0.2s, box-shadow 0.2s;
  margin-bottom: 1rem; /* Zusätzlicher Abstand nach unten */
}

.player-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.player-image-container {
  height: 12rem;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--surface-900);
  border-radius: 8px 8px 0 0;
  padding: 1.5rem;
  overflow: hidden; /* Verhindert Überläufe */
}

.player-image {
  width: 8rem;
  height: 8rem;
  object-fit: cover;
  border-radius: 50%;
  border: 3px solid var(--primary-400);
}

.player-name {
  color: var(--surface-0);
  font-size: 1.25rem;
  font-weight: 600;
  margin: 1rem 0; /* Konsistenter vertikaler Abstand */
}

.player-details {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  color: var(--surface-200);
  margin-bottom: 1rem; /* Konsistenter Abstand zum Footer */
}

.detail-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.detail-item i {
  color: var(--primary-400);
}

.card-footer {
  display: flex;
  justify-content: flex-end;
  padding-top: 1rem;
  border-top: 1px solid var(--surface-700);
  margin-top: auto; /* Schiebt den Footer nach unten */
}

/* PrimeVue Card Overrides */
:deep(.p-card) {
  background: var(--surface-800);
  color: var(--surface-200);
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden; /* Verhindert Überläufe */
}

:deep(.p-card-body) {
  padding: 1.25rem !important;
  display: flex;
  flex-direction: column;
  flex: 1;
}

:deep(.p-card-content) {
  padding: 0 !important;
  margin: 0 !important;
  flex: 1;
}

:deep(.p-card-header) {
  padding: 0;
  background: var(--surface-900);
}

:deep(.p-card-title) {
  color: var(--surface-0) !important;
}

:deep(.p-button.p-button-primary) {
  background: var(--primary-600);
  border-color: var(--primary-700);
  color: var(--surface-0);
  margin: 0; /* Entfernt unerwünschte Margins */
}

:deep(.p-button.p-button-primary:hover) {
  background: var(--primary-500);
  border-color: var(--primary-600);
}

/* Responsive padding adjustments */
@media (max-width: 640px) {
  .page-container {
    padding: 1.5rem 1rem;
  }

  .player-image-container {
    height: 10rem;
  }

  .player-image {
    width: 7rem;
    height: 7rem;
  }

  .player-grid {
    gap: 1.5rem; /* Kleinerer Abstand auf mobilen Geräten */
  }
}
</style>