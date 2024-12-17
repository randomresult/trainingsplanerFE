<template>
  <div class="page-container">
    <div class="page-header">
      <h1 class="page-title">Tischtennisspieler</h1>
      <Button
        icon="pi pi-plus"
        label="Spieler erstellen"
        class="p-button-success create-button"
        @click="navigateToCreatePlayer"
      />
    </div>

    <div class="player-grid">
      <Card v-for="player in displayedPlayers"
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
              icon="pi pi-plus"
              label="Eintrag Trainertisch"
              class="p-button-secondary"
              @click="openTrainerTable(player)"
            />
            <Button
              icon="pi pi-arrow-right"
              label="Details"
              class="p-button-primary"
              @click="navigateToPlayer(player.documentId)"
            />
          </div>
        </template>
      </Card>
    </div>

    <Paginator
      v-if="totalPlayers > itemsPerPage"
      :rows="itemsPerPage"
      :total-records="totalPlayers"
      :rows-per-page-options="[12, 24, 48]"
      v-model:first="first"
      v-model:rows="itemsPerPage"
      template="FirstPageLink PrevPageLink CurrentPageReport NextPageLink LastPageLink RowsPerPageDropdown"
      current-page-report-template="{first} - {last} von {totalRecords} Spielern"
      class="paginator"
      @page="onPageChange"
    />

    <TrainerTableModal
      v-model="showTrainerTable"
      :player-id="selectedPlayerId"
      @saved="onTrainerTableSaved"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import Card from 'primevue/card'
import Button from 'primevue/button'
import TrainerTableModal from '~/components/players/TrainerTableModal.vue'
import Paginator from 'primevue/paginator'
import { useToast } from 'primevue/usetoast'
import { api } from '~/services/api'

const toast = useToast()
const players = ref([])
const totalPlayers = ref(0)
const first = ref(0)
const itemsPerPage = ref(12)
const router = useRouter()
const showTrainerTable = ref(false)
const selectedPlayerId = ref(null)
const loading = ref(true)

const displayedPlayers = computed(() => {
  const start = first.value
  const end = start + itemsPerPage.value
  return players.value.slice(start, end)
})

const navigateToPlayer = (documentId) => {
  router.push(`/player/${documentId}`)
}

const openTrainerTable = (player) => {
  selectedPlayerId.value = player.documentId
  showTrainerTable.value = true
}

const onTrainerTableSaved = () => {
  // Optional: Aktualisieren Sie die Spielerliste
}

const navigateToCreatePlayer = () => {
  router.push('/player/create')
}

const onPageChange = (event) => {
  first.value = event.first
  itemsPerPage.value = event.rows
}

const loadPlayers = async () => {
  try {
    const response = await api.get('/players?populate=*')
    players.value = response.data
    totalPlayers.value = response.meta.pagination.total
  } catch (error) {
    console.error('Error loading players:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Fehler beim Laden der Spieler',
      life: 3000
    })
  } finally {
    loading.value = false
  }
}

const deletePlayer = async (documentId) => {
  try {
    await api.delete(`/players/${documentId}`)
    await loadPlayers()
    toast.add({
      severity: 'success',
      summary: 'Erfolg',
      detail: 'Spieler erfolgreich gelöscht',
      life: 3000
    })
  } catch (error) {
    console.error('Error deleting player:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Fehler beim Löschen des Spielers',
      life: 3000
    })
  }
}

onMounted(() => {
  loadPlayers()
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

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

.create-button {
  font-weight: 600;
}

.paginator {
  margin-top: 2rem;
  background: var(--surface-800);
  border: 1px solid var(--surface-700);
  border-radius: 8px;
  padding: 0.5rem;
}

:deep(.p-paginator) {
  background: transparent;
}

:deep(.p-paginator .p-paginator-pages .p-paginator-page) {
  color: var(--surface-0);
}

:deep(.p-paginator .p-paginator-current) {
  color: var(--surface-0);
}

:deep(.p-dropdown-panel) {
  background: var(--surface-800);
  border: 1px solid var(--surface-700);
}

:deep(.p-dropdown-item) {
  color: var(--surface-0);
}
</style>