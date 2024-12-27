<template>
  <div class="page-container">
    <div class="page-header">
      <h1 class="page-title">Tischtennisspieler</h1>
      <Button
        icon="pi pi-plus"
        class="p-button-rounded p-button-primary create-button"
        @click="navigateToCreatePlayer"
        aria-label="Spieler erstellen"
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
              class="p-button-secondary p-button-sm"
              @click="openTrainerTable(player)"
            />
            <Button
              icon="pi pi-arrow-right"
              label="Details"
              class="p-button-primary p-button-sm"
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
  padding: 1.5rem;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

.page-title {
  color: var(--primary-color);
  font-size: 1.75rem;
  font-weight: 600;
  margin: 0;
}

.create-button {
  transition: transform 0.2s;
}

.create-button:hover {
  transform: scale(1.1);
}

.player-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1.5rem;
}

.player-card {
  background: rgb(255, 255, 255, 0.1);
  border: 1px solid var(--surface-border);
  border-radius: var(--border-radius);
  transition: transform 0.2s, box-shadow 0.2s;
}

.player-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--card-shadow);
}

.player-image-container {
  height: 12rem;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border-radius: var(--border-radius) var(--border-radius) 0 0;
  padding: 1.5rem;
}

.player-image {
  width: 8rem;
  height: 8rem;
  object-fit: cover;
  border-radius: 50%;
  border: 3px solid var(--primary-color);
}

.player-name {
  color: var(--text-color);
  font-size: 1.25rem;
  font-weight: 600;
  margin: 1rem 0;
}

.player-details {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  color: var(--text-color-secondary);
  margin-bottom: 1rem;
}

.detail-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.detail-item i {
  color: var(--primary-color);
}

.card-footer {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.5rem 0 0 0;
  margin-top: auto;
}

:deep(.p-button.p-button-sm) {
  padding: 0.25rem 0.5rem;
  font-size: 0.875rem;
  width: auto;
  justify-content: center;
}

:deep(.p-card-content) {
  padding: 0;
  margin: 0;
  margin-bottom: 1rem;
}

:deep(.p-card) {
  background: transparent;
  color: var(--text-color);
  height: 100%;
}

:deep(.p-card-body) {
  padding: 1.25rem;
  background: transparent;
}

:deep(.p-card-header) {
  padding: 0;
  background: transparent;
}

:deep(.p-button) {
  padding: 0.4rem;
  font-size: 0.875rem;
  height: auto;
  min-height: 2rem;
}

:deep(.p-button.p-button-sm) {
  padding: 0.25rem 0.5rem;
  font-size: 0.875rem;
  height: auto;
}

:deep(.p-button .p-button-icon) {
  font-size: 0.875rem;
}

:deep(.p-button.p-button-rounded) {
  width: 3rem;
  height: 3rem;
}

:deep(.p-button.p-button-rounded .p-button-icon) {
  font-size: 1rem;
}

.paginator {
  margin-top: 2rem;
  background: var(--surface-card);
  border: 1px solid var(--surface-border);
  border-radius: var(--border-radius);
  padding: 0.5rem;
}

:deep(.p-paginator) {
  background: transparent;
}

:deep(.p-paginator .p-paginator-pages .p-paginator-page) {
  color: var(--text-color);
}

:deep(.p-paginator .p-paginator-current) {
  color: var(--text-color);
}

:deep(.p-dropdown-panel) {
  background: var(--surface-card);
  border: 1px solid var(--surface-border);
}

:deep(.p-dropdown-item) {
  color: var(--text-color);
}

@media (max-width: 640px) {
  .page-container {
    padding: 1rem;
  }

  .player-grid {
    grid-template-columns: 1fr;
  }

  .card-footer {
    flex-wrap: wrap;
    gap: 0.75rem;
  }

  :deep(.p-button) {
    flex: 1;
  }
}
</style>