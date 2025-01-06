<template>
  <div v-if="isLoading" class="flex flex-col items-center justify-center gap-md p-xl">
    <ProgressSpinner />
    <span>Lade Spielerdaten...</span>
  </div>

  <div v-else-if="player" class="page-container">
    <div class="page-header">
      <h1 class="page-title">{{ player.firstname }} {{ player.Name }}</h1>
      <NuxtLink to="/player/">
        <Button
          label="Zurück zur Liste"
          icon="pi pi-arrow-left"
          class="p-button-primary"
        />
      </NuxtLink>
    </div>

    <div class="grid grid-cols-1 gap-lg">
      <!-- Basis-Informationen -->
      <Card class="card-container">
        <template #header>
          <div class="flex justify-between items-center p-md">
            <h3 class="text-lg font-semibold m-0">Spielerinfos</h3>
          </div>
        </template>
        <template #content>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-md">
            <div class="flex flex-col gap-sm">
              <div class="flex items-center gap-sm">
                <strong>Name:</strong>
                <span>{{ player.firstname }} {{ player.Name }}</span>
              </div>
              <div class="flex items-center gap-sm">
                <strong>QTTR:</strong>
                <span>{{ player.QTTR || '-' }}</span>
              </div>
              <div class="flex items-center gap-sm">
                <strong>Geburtsdatum:</strong>
                <span>{{ formatDate(player.dateofbirth) }}</span>
              </div>
            </div>
            <div class="flex flex-col gap-sm">
              <div class="flex items-center gap-sm">
                <strong>Level:</strong>
                <span>{{ player.playerlevel?.Name || '-' }}</span>
              </div>
              <div class="flex items-center gap-sm">
                <strong>Teams:</strong>
                <span>{{ player.teams?.map(team => team.Name).join(', ') || '-' }}</span>
              </div>
              <div class="flex items-center gap-sm">
                <strong>Trainingsgruppen:</strong>
                <span>{{ player.traininggroups?.map(group => group.Name).join(', ') || '-' }}</span>
              </div>
            </div>
          </div>
        </template>
      </Card>

      <!-- Material & Ausrüstung -->
      <Card v-if="player.Material?.length" class="card-container">
        <template #header>
          <div class="flex justify-between items-center p-md">
            <h3 class="text-lg font-semibold m-0">Material & Ausrüstung</h3>
          </div>
        </template>
        <template #content>
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-md">
            <Card v-for="(material, index) in player.Material"
                  :key="`material-${index}`"
                  class="card-container">
              <template #header>
                <div class="flex justify-between items-center p-md">
                  <h4 class="text-md font-semibold m-0">Schläger {{ index + 1 }}</h4>
                </div>
              </template>
              <template #content>
                <div class="flex flex-col gap-md">
                  <div class="flex flex-col gap-sm">
                    <div class="text-sm font-semibold">Holz</div>
                    <div>{{ material.Racket }}</div>
                  </div>
                  <div class="flex flex-col gap-sm">
                    <div class="text-sm font-semibold">Beläge</div>
                    <div class="flex flex-col gap-xs">
                      <div><strong>VH:</strong> {{ material.Rubberfront }}</div>
                      <div><strong>RH:</strong> {{ material.Rubberback }}</div>
                    </div>
                  </div>
                </div>
              </template>
            </Card>
          </div>
        </template>
      </Card>

      <!-- Trainingsübersicht -->
      <Card class="card-container">
        <template #header>
          <div class="flex justify-between items-center p-md">
            <h3 class="text-lg font-semibold m-0">Trainingsübersicht</h3>
          </div>
        </template>
        <template #content>
          <div v-if="playerTrainings.length > 0">
            <Accordion :multiple="true">
              <AccordionTab v-for="training in sortedTrainings"
                           :key="training.id"
                           :header="formatTrainingHeader(training)">
                <div class="flex flex-col gap-md">
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-sm">
                    <div class="flex items-center gap-sm">
                      <strong>Datum:</strong>
                      <span>{{ formatDate(training.date) }}</span>
                    </div>
                    <div class="flex items-center gap-sm">
                      <strong>Status:</strong>
                      <Tag :value="getStatusText(training.status)"
                           :severity="getStatusSeverity(training.status)" />
                    </div>
                  </div>
                </div>
              </AccordionTab>
            </Accordion>
          </div>
          <div v-else class="flex flex-col items-center gap-md p-xl text-secondary">
            <i class="pi pi-info-circle text-xl"></i>
            <span>Keine Trainings verfügbar</span>
          </div>
        </template>
      </Card>
    </div>
  </div>

  <div v-else class="flex flex-col items-center justify-center gap-md p-xl text-danger">
    <i class="pi pi-exclamation-triangle text-xl"></i>
    <span>Spieler konnte nicht geladen werden</span>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Card from 'primevue/card'
import Tag from 'primevue/tag'
import Button from 'primevue/button'
import Accordion from 'primevue/accordion'
import AccordionTab from 'primevue/accordiontab'
import ProgressSpinner from 'primevue/progressspinner'
import { useToast } from 'primevue/usetoast'
import { api } from '~/services/api'
import { useAuthStore } from '~/stores/auth'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const player = ref(null)
const playerTrainings = ref([])
const isLoading = ref(true)
const authStore = useAuthStore()

// Computed Properties
const sortedTrainings = computed(() => {
  return [...(playerTrainings.value || [])].sort((a, b) => new Date(b.date) - new Date(a.date))
})

const loadPlayer = async (documentId) => {
  isLoading.value = true
  try {
    if (!authStore.activeClub?.documentId) {
      console.warn('Kein aktiver Club ausgewählt')
      router.push('/player')
      toast.add({
        severity: 'error',
        summary: 'Fehler',
        detail: 'Kein aktiver Club ausgewählt',
        life: 3000
      })
      return
    }

    // Prüfe zuerst, ob der Spieler zum aktiven Club gehört
    const clubResponse = await api.get(`/clubs?filters[documentId][$eq]=${authStore.activeClub.documentId}&populate=Players`)
    const clubPlayers = clubResponse.data[0]?.Players || []
    const hasAccess = clubPlayers.some(player => player.documentId === documentId)

    if (!hasAccess) {
      console.warn('Keine Berechtigung für diesen Spieler')
      router.push('/player')
      toast.add({
        severity: 'error',
        summary: 'Zugriff verweigert',
        detail: 'Sie haben keine Berechtigung diesen Spieler anzuzeigen',
        life: 3000
      })
      return
    }

    // Wenn Zugriff erlaubt, lade die Spielerdetails
    const response = await api.get(`/players/${documentId}?populate[playerlevel][populate]=*&populate[teams][populate]=*&populate[traininggroups][populate]=*&populate[Material][populate]=*&populate[trainings][populate]=*`)
    
    if (response?.data) {
      player.value = response.data
      playerTrainings.value = response.data.trainings || []
      console.log('Loaded player data:', player.value)
    } else {
      throw new Error('Spieler nicht gefunden')
    }
  } catch (error) {
    console.error('Fehler beim Laden der Spielerdaten:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Fehler beim Laden der Spielerdaten',
      life: 3000
    })
    player.value = null
  } finally {
    isLoading.value = false
  }
}

const formatDate = (date) => {
  if (!date) return '-'
  return new Date(date).toLocaleDateString('de-DE', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
}

const formatTrainingHeader = (training) => {
  const date = formatDate(training.date)
  return `${date} | ${training.name || 'Training'}`
}

const getStatusText = (status) => {
  switch (status) {
    case 'completed':
      return 'Abgeschlossen'
    case 'in_progress':
      return 'In Bearbeitung'
    case 'draft':
      return 'Entwurf'
    default:
      return 'Nicht gesetzt'
  }
}

const getStatusSeverity = (status) => {
  switch (status) {
    case 'completed':
      return 'success'
    case 'in_progress':
      return 'info'
    case 'draft':
      return 'warning'
    default:
      return 'secondary'
  }
}

onMounted(() => {
  if (route.params.documentId) {
    loadPlayer(route.params.documentId)
  }
})
</script>

<style>
.card-container {
  background: var(--surface-card);
  border-radius: var(--border-radius);
  padding: 1.5rem;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

.page-title {
  font-size: 1.5rem;
  font-weight: 600;
  margin: 0;
}
</style>


