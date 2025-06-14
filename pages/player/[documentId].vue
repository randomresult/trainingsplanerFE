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
      <!-- Individuelle Übungen -->
      <Card class="card-container">
        <template #header>
          <div class="flex justify-between items-center p-md">
            <h3 class="text-lg font-semibold m-0">Individuelle Übungen</h3>
            <div class="flex gap-sm">
              <Button
                label="Übungen bearbeiten"
                icon="pi pi-pencil"
                class="p-button-primary p-button-sm"
                @click="showExercisesEdit = true"
              />
              <NuxtLink :to="`/player/edit/${player.documentId}`">
                <Button
                  label="Vollständig bearbeiten"
                  icon="pi pi-cog"
                  class="p-button-secondary p-button-sm"
                />
              </NuxtLink>
            </div>
          </div>
        </template>
        <template #content>
          <div v-if="player.individualExercises?.length > 0" class="exercises-grid">
            <div v-for="exercise in player.individualExercises" 
                 :key="exercise.id" 
                 class="exercise-card"
                 @click="navigateToExercise(exercise.documentId)">
              <div class="exercise-header">
                <h4 class="exercise-title">{{ exercise.Name }}</h4>
                <i class="pi pi-arrow-right exercise-arrow"></i>
              </div>
              <div v-if="exercise.Description" class="exercise-description" v-html="exercise.Description"></div>
              <div v-if="exercise.Minutes" class="exercise-duration">
                <i class="pi pi-clock"></i>
                <span>{{ exercise.Minutes }} Minuten</span>
              </div>
            </div>
          </div>
          <div v-else class="flex flex-col items-center gap-md p-xl text-secondary">
            <i class="pi pi-info-circle text-xl"></i>
            <span>Keine individuellen Übungen zugewiesen</span>
            <Button
              label="Übungen zuweisen"
              icon="pi pi-plus"
              class="p-button-primary"
              @click="showExercisesEdit = true"
            />
          </div>
        </template>
      </Card>

      <!-- Spielerinfos (expandable) -->
      <Card class="card-container">
        <template #header>
          <div class="flex justify-between items-center p-md cursor-pointer" @click="showPlayerInfo = !showPlayerInfo">
            <h3 class="text-lg font-semibold m-0">Spielerinfos</h3>
            <i :class="showPlayerInfo ? 'pi pi-chevron-up' : 'pi pi-chevron-down'"></i>
          </div>
        </template>
        <template #content v-if="showPlayerInfo">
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

      <!-- Material & Ausrüstung (expandable) -->
      <Card v-if="player.Material?.length" class="card-container">
        <template #header>
          <div class="flex justify-between items-center p-md cursor-pointer" @click="showMaterial = !showMaterial">
            <h3 class="text-lg font-semibold m-0">Material & Ausrüstung</h3>
            <i :class="showMaterial ? 'pi pi-chevron-up' : 'pi pi-chevron-down'"></i>
          </div>
        </template>
        <template #content v-if="showMaterial">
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

      <!-- Alle Playerlog-Einträge -->
      <Card class="card-container">
        <template #header>
          <div class="flex justify-between items-center p-md">
            <h3 class="text-lg font-semibold m-0">Spieler-Logbuch</h3>
            <Button
              label="Trainertisch-Eintrag"
              icon="pi pi-plus"
              class="p-button-primary p-button-sm"
              @click="showTrainerTableModal = true"
            />
          </div>
        </template>
        <template #content>
          <div v-if="allPlayerlogEntries.length > 0" class="playerlog-entries-list">
            <div v-for="entry in allPlayerlogEntries" 
                 :key="entry.id"
                 class="playerlog-entry"
                 :class="getEntryTypeClass(entry.__component)">
              <div class="entry-header">
                <div class="entry-type-badge">
                  <Tag :value="getEntryTypeLabel(entry.__component)" 
                       :severity="getEntryTypeSeverity(entry.__component)" />
                </div>
                <span class="entry-date">{{ formatDate(entry.Date) }}</span>
              </div>
              
              <!-- Trainertisch-Eintrag -->
              <div v-if="entry.__component === 'playerlog.trainertable'">
                <div v-if="entry.Note" class="entry-note" v-html="entry.Note"></div>
                <div v-if="entry.workedonfocusareas?.length || entry.needfocusareas?.length" class="entry-focus-areas">
                  <div v-if="entry.workedonfocusareas?.length" class="focus-area-section">
                    <span class="focus-label">Gearbeitet:</span>
                    <div class="focus-tags">
                      <Tag v-for="area in entry.workedonfocusareas" :key="area.id" 
                           :value="area.Name" severity="success" class="focus-tag" />
                    </div>
                  </div>
                  <div v-if="entry.needfocusareas?.length" class="focus-area-section">
                    <span class="focus-label">Zu verbessern:</span>
                    <div class="focus-tags">
                      <Tag v-for="area in entry.needfocusareas" :key="area.id" 
                           :value="area.Name" severity="warning" class="focus-tag" />
                    </div>
                  </div>
                </div>
              </div>
              
              <!-- Trainingslager-Eintrag -->
              <div v-else-if="entry.__component === 'playerlog.trainingscamp'">
                <div v-if="entry.Name" class="entry-name">{{ entry.Name }}</div>
                <div v-if="entry.Note" class="entry-note" v-html="entry.Note"></div>
                <div v-if="entry.Days" class="entry-days">Dauer: {{ entry.Days }} Tage</div>
              </div>
              
              <!-- Wettkampf-Eintrag -->
              <div v-else-if="entry.__component === 'playerlog.competition'">
                <div v-if="entry.Name" class="entry-name">{{ entry.Name }}</div>
                <div v-if="entry.Note" class="entry-note" v-html="entry.Note"></div>
              </div>
              
              <!-- Manuelle Notiz -->
              <div v-else-if="entry.__component === 'playerlog.manual-note'">
                <div v-if="entry.Note" class="entry-note" v-html="entry.Note"></div>
              </div>
            </div>
          </div>
          <div v-else class="flex flex-col items-center gap-md p-xl text-secondary">
            <i class="pi pi-info-circle text-xl"></i>
            <span>Keine Logbuch-Einträge vorhanden</span>
          </div>
        </template>
      </Card>

      <!-- Trainingsübersicht -->
      <Card class="card-container">
        <template #header>
          <div class="flex justify-between items-center p-md">
            <h3 class="text-lg font-semibold m-0">Trainingsübersicht</h3>
            <span v-if="playerTrainings.length > 0" class="text-sm text-secondary">
              {{ playerTrainings.length }} Training{{ playerTrainings.length !== 1 ? 's' : '' }}
            </span>
          </div>
        </template>
        <template #content>
          <div v-if="playerTrainings.length > 0" class="training-list">
            <div v-for="training in sortedTrainings.slice(0, 10)"
                 :key="training.id"
                 class="training-item"
                 @click="navigateToTraining(training.documentId)">
              <div class="training-main">
                <div class="training-header-info">
                  <h4 class="training-name">{{ training.Name || 'Unbenanntes Training' }}</h4>
                  <span class="training-date">{{ formatDate(training.Date) }}</span>
                </div>
                <div class="training-meta">
                  <Tag :value="getStatusText(training.training_status)"
                       :severity="getStatusSeverity(training.training_status)"
                       class="training-status" />
                  <span v-if="training.exercises?.length" class="exercise-count">
                    <i class="pi pi-list"></i>
                    {{ training.exercises.length }} Übung{{ training.exercises.length !== 1 ? 'en' : '' }}
                  </span>
                </div>
              </div>
              <div class="training-action">
                <i class="pi pi-arrow-right"></i>
              </div>
            </div>
            <div v-if="playerTrainings.length > 10" class="show-more">
              <span class="text-secondary">{{ playerTrainings.length - 10 }} weitere Trainings...</span>
            </div>
          </div>
          <div v-else class="flex flex-col items-center gap-md p-xl text-secondary">
            <i class="pi pi-info-circle text-xl"></i>
            <span>Keine Trainings verfügbar</span>
          </div>
        </template>
      </Card>
    </div>

    <!-- Exercises Edit Modal -->
    <Dialog 
      v-model:visible="showExercisesEdit" 
      modal 
      :style="{ width: '90vw', maxWidth: '600px' }" 
      :closable="false"
    >
      <PlayerExercisesEdit 
        v-if="showExercisesEdit"
        :playerDocumentId="player.documentId"
        @close="showExercisesEdit = false"
        @saved="onExercisesSaved"
      />
    </Dialog>

    <!-- Trainer Table Modal -->
    <TrainerTableModal
      v-model="showTrainerTableModal"
      :playerId="player?.documentId"
      @saved="onTrainerTableSaved"
    />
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
import Dialog from 'primevue/dialog'
import { useToast } from 'primevue/usetoast'
import { api } from '~/services/api'
import { useAuthStore } from '~/stores/auth'
import PlayerExercisesEdit from '~/components/players/PlayerExercisesEdit.vue'
import TrainerTableModal from '~/components/players/TrainerTableModal.vue'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const player = ref(null)
const playerTrainings = ref([])
const isLoading = ref(true)
const showExercisesEdit = ref(false)
const showPlayerInfo = ref(false)
const showMaterial = ref(false)
const showTrainerTableModal = ref(false)
const authStore = useAuthStore()

// Computed Properties
const sortedTrainings = computed(() => {
  return [...(playerTrainings.value || [])].sort((a, b) => new Date(b.date) - new Date(a.date))
})

const trainerTableEntries = computed(() => {
  if (!player.value?.Playerlog) return []
  
  return player.value.Playerlog
    .filter(entry => entry.__component === 'playerlog.trainertable')
    .sort((a, b) => {
      // Primäre Sortierung nach Datum (neueste zuerst)
      const dateA = a.Date ? new Date(a.Date) : new Date(0)
      const dateB = b.Date ? new Date(b.Date) : new Date(0)
      
      if (dateA.getTime() !== dateB.getTime()) {
        return dateB - dateA
      }
      
      // Sekundäre Sortierung nach ID (neueste zuerst) für gleiche Daten
      return (b.id || 0) - (a.id || 0)
    })
})

const allPlayerlogEntries = computed(() => {
  if (!player.value?.Playerlog) {
    console.log('No Playerlog data found in player:', player.value)
    return []
  }
  
  console.log('Processing Playerlog entries:', player.value.Playerlog)
  return player.value.Playerlog
    .sort((a, b) => {
      // Primäre Sortierung nach Datum (neueste zuerst)
      const dateA = a.Date ? new Date(a.Date) : new Date(0)
      const dateB = b.Date ? new Date(b.Date) : new Date(0)
      
      if (dateA.getTime() !== dateB.getTime()) {
        return dateB - dateA
      }
      
      // Sekundäre Sortierung nach ID (neueste zuerst) für gleiche Daten
      return (b.id || 0) - (a.id || 0)
    })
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

    // Wenn Zugriff erlaubt, lade die Spielerdetails mit erweiterten Trainingsdaten
    try {
      // Lade Spieler mit vollständigen Trainingsdaten und Playerlog
      const response = await api.get(`/players/${documentId}?populate[0]=playerlevel&populate[1]=teams&populate[2]=traininggroups&populate[3]=Material&populate[4]=individualExercises&populate[5]=trainings&populate[6]=trainings.exercises&populate[7]=Playerlog&populate[8]=Playerlog.workedonfocusareas&populate[9]=Playerlog.needfocusareas`)
      
      if (response?.data) {
        player.value = response.data
        playerTrainings.value = response.data.trainings || []
        console.log('Loaded player data with training details:', player.value)
        console.log('Playerlog data:', player.value.Playerlog)
        return
      }
    } catch (error) {
      console.warn('Failed to load with extended populate, trying with basic:', error)
      
      // Fallback mit minimaler Population inkl. Playerlog
      const response = await api.get(`/players/${documentId}?populate=playerlevel,teams,traininggroups,Material,trainings,Playerlog`)
      
      if (response?.data) {
        player.value = response.data
        playerTrainings.value = response.data.trainings || []
        console.log('Loaded player data (fallback):', player.value)
      } else {
        throw new Error('Spieler nicht gefunden')
      }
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

const navigateToTraining = (trainingDocumentId) => {
  router.push(`/trainings/details/${trainingDocumentId}`)
}

const navigateToExercise = (exerciseDocumentId) => {
  router.push(`/exercises/details/${exerciseDocumentId}`)
}

const onExercisesSaved = () => {
  // Reload player data to show updated exercises
  loadPlayer(route.params.documentId)
}

const onTrainerTableSaved = () => {
  // Reload player data to show updated trainer table entries
  loadPlayer(route.params.documentId)
}

const getEntryTypeLabel = (component) => {
  switch (component) {
    case 'playerlog.trainertable':
      return 'Trainertisch'
    case 'playerlog.trainingscamp':
      return 'Trainingslager'
    case 'playerlog.competition':
      return 'Wettkampf'
    case 'playerlog.manual-note':
      return 'Notiz'
    default:
      return 'Unbekannt'
  }
}

const getEntryTypeSeverity = (component) => {
  switch (component) {
    case 'playerlog.trainertable':
      return 'info'
    case 'playerlog.trainingscamp':
      return 'success'
    case 'playerlog.competition':
      return 'warning'
    case 'playerlog.manual-note':
      return 'secondary'
    default:
      return 'secondary'
  }
}

const getEntryTypeClass = (component) => {
  switch (component) {
    case 'playerlog.trainertable':
      return 'entry-trainertable'
    case 'playerlog.trainingscamp':
      return 'entry-trainingscamp'
    case 'playerlog.competition':
      return 'entry-competition'
    case 'playerlog.manual-note':
      return 'entry-manual-note'
    default:
      return 'entry-unknown'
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

.exercises-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1rem;
}

.exercise-card {
  background: var(--surface-ground);
  border: 1px solid var(--surface-border);
  border-radius: var(--border-radius);
  padding: 1rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.exercise-card:hover {
  box-shadow: var(--card-shadow);
  transform: translateY(-2px);
  border-color: var(--primary-color);
}

.exercise-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.75rem;
}

.exercise-title {
  font-size: 1.1rem;
  font-weight: 600;
  margin: 0;
  color: var(--text-color);
}

.exercise-arrow {
  color: var(--primary-color);
  font-size: 1rem;
}

.exercise-description {
  color: var(--text-color-secondary);
  font-size: 0.9rem;
  line-height: 1.4;
  margin-bottom: 0.75rem;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.exercise-duration {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--text-color-secondary);
  font-size: 0.875rem;
}

.exercise-duration i {
  color: var(--primary-color);
}

.cursor-pointer {
  cursor: pointer;
}

.cursor-pointer:hover {
  background-color: var(--surface-hover);
}

/* Training List Styles */
.training-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.training-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem;
  background: var(--surface-ground);
  border: 1px solid var(--surface-border);
  border-radius: var(--border-radius);
  cursor: pointer;
  transition: all 0.2s ease;
}

.training-item:hover {
  background: var(--surface-hover);
  border-color: var(--primary-color);
  transform: translateY(-1px);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.training-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.training-header-info {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

@media (min-width: 640px) {
  .training-header-info {
    flex-direction: row;
    align-items: center;
    gap: 1rem;
  }
}

.training-name {
  font-size: 1rem;
  font-weight: 600;
  margin: 0;
  color: var(--text-color);
}

.training-date {
  font-size: 0.875rem;
  color: var(--text-color-secondary);
}

.training-meta {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}

.training-status {
  font-size: 0.75rem;
}

.exercise-count {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  color: var(--text-color-secondary);
}

.exercise-count i {
  color: var(--primary-color);
}

.training-action {
  display: flex;
  align-items: center;
  padding: 0.5rem;
  color: var(--primary-color);
  opacity: 0.6;
  transition: opacity 0.2s ease;
}

.training-item:hover .training-action {
  opacity: 1;
}

.show-more {
  text-align: center;
  padding: 0.75rem;
  background: var(--surface-100);
  border-radius: var(--border-radius);
  font-size: 0.875rem;
}

/* Playerlog Entries Styles */
.playerlog-entries-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.playerlog-entry {
  padding: 1rem;
  background: var(--surface-ground);
  border: 1px solid var(--surface-border);
  border-radius: var(--border-radius);
  border-left: 4px solid var(--surface-border);
}

.entry-trainertable {
  border-left-color: var(--blue-500);
}

.entry-trainingscamp {
  border-left-color: var(--green-500);
}

.entry-competition {
  border-left-color: var(--orange-500);
}

.entry-manual-note {
  border-left-color: var(--gray-500);
}

.entry-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.75rem;
}

.entry-type-badge {
  display: flex;
  align-items: center;
}

.entry-date {
  font-weight: 600;
  color: var(--text-color);
}

.entry-name {
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 0.5rem;
}

.entry-note {
  color: var(--text-color-secondary);
  line-height: 1.5;
  margin-bottom: 0.75rem;
}

.entry-days {
  color: var(--text-color-secondary);
  font-style: italic;
  font-size: 0.875rem;
}

.entry-focus-areas {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.focus-area-section {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

@media (min-width: 640px) {
  .focus-area-section {
    flex-direction: row;
    align-items: center;
  }
}

.focus-label {
  font-weight: 600;
  color: var(--text-color);
  min-width: 120px;
}

.focus-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.focus-tag {
  font-size: 0.875rem;
}
</style>


