<template>
  <div class="page-container">
    <div class="page-header">
      <h1 class="page-title">Tischtennisspieler</h1>
      <Button
        icon="pi pi-plus"
        class="p-button-rounded p-button-primary"
        @click="navigateToCreatePlayer"
        aria-label="Spieler erstellen"
      />
    </div>

    <div class="grid grid-cols-1 grid-cols-2 grid-cols-3">
      <Card v-for="player in displayedPlayers"
            :key="player.documentId"
            class="card-container">
        <template #header>
          <div class="image-container">
            <img
                :src="`https://www.gravatar.com/avatar/${player.documentId}?d=mp`"
                :alt="player.firstname"
            />
          </div>
        </template>

        <template #title>
          <div class="text-lg font-semibold">
            {{ player.firstname || '' }} {{ player.Name || 'Name nicht verfügbar' }}
          </div>
        </template>

        <template #content>
          <div class="flex flex-col gap-md">
            <span v-if="player.ttrating" class="flex items-center gap-sm">
              <i class="pi pi-chart-line"></i>
              TTR: {{ player.ttrating }}
            </span>
            <span v-if="player.playinghand" class="flex items-center gap-sm">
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
      class="mt-lg"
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

<style>
/* Keine individuellen Styles mehr nötig, da alles über globale Klassen gesteuert wird */
</style>