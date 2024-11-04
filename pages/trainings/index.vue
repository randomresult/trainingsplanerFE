// pages/trainings/index.vue
<template>
  <div class="p-grid">
    <!-- Linke Spalte für Trainings (2/3 der Breite) -->
    <div class="p-col-8">
      <h2>Meine Trainings ({{ trainings.length }})</h2>

      <!-- Loading State -->
      <div v-if="pending">
        Lädt Trainings...
      </div>

      <!-- Error State -->
      <div v-else-if="error">
        Fehler beim Laden der Trainings: {{ error }}
      </div>

      <!-- Trainings Grid -->
      <div v-else class="p-grid">
        <div v-for="training in trainings" :key="training.id" class="p-col-12 p-mb-3">
          <Card>
            <template #header>
              <div class="p-d-flex p-jc-between p-ai-center">
                <h3>{{ training.Name || 'Kein Name' }}</h3>
                <span>{{ formatDate(training.Date) }}</span>
              </div>
            </template>

            <template #content>
              <!-- Sequenzen -->
              <div v-if="training?.sequences?.length" class="p-mb-3">
                <h4>Sequenzen:</h4>
                <ul>
                  <li v-for="sequence in training.sequences"
                      :key="sequence.id">
                    {{ sequence.Name }}
                  </li>
                </ul>
              </div>
            </template>

            <template #footer>
              <div class="p-d-flex p-jc-between">
                <!-- Training im Status "draft" -->
                <template v-if="training.training_status === 'draft'">
                  <Button
                      label="Training starten"
                      icon="pi pi-play"
                      @click="openPlayerSelection(training)"
                      class="p-button-success"
                  />
                  <Button
                      label="Training Details"
                      icon="pi pi-list"
                      @click="navigateToDetails(training.documentId)"
                      class="p-button-primary"
                  />
                </template>

                <!-- Training im Status "in_progress" -->
                <template v-else-if="training.training_status === 'in_progress'">
                  <Button
                      label="Training läuft"
                      icon="pi pi-spin pi-spinner"
                      class="p-button-info"
                      disabled
                  />
                  <Button
                      label="Training Details"
                      icon="pi pi-list"
                      @click="navigateToDetails(training.documentId)"
                      class="p-button-primary"
                  />
                </template>

                <!-- Training im Status "completed" -->
                <template v-else-if="training.training_status === 'completed'">
                  <Button
                      label="Training beendet"
                      icon="pi pi-check-circle"
                      class="p-button-secondary"
                      disabled
                  />
                  <Button
                      label="Training Details"
                      icon="pi pi-list"
                      @click="navigateToDetails(training.documentId)"
                      class="p-button-primary"
                  />
                </template>

                <!-- "Als Vorlage verwenden" Button - immer sichtbar -->
                <Button
                    label="Als Vorlage verwenden"
                    icon="pi pi-copy"
                    @click="useAsTemplate(training.documentId)"
                    class="p-button-secondary"
                />
              </div>
            </template>
          </Card>
        </div>
      </div>
    </div>

    <!-- Rechte Spalte für "Neues Training" (1/3 der Breite) -->
    <div class="p-col-4">
      <Card>
        <template #content>
          <div class="p-d-flex p-flex-column p-ai-center">
            <i class="pi pi-plus-circle" style="font-size: 3rem; margin-bottom: 1rem;"></i>
            <h3>Neues Training erstellen</h3>
            <Button
                label="Training erstellen"
                icon="pi pi-plus"
                @click="navigateToCreate"
                class="p-button-primary p-mt-3"
            />
          </div>
        </template>
      </Card>
    </div>

    <!-- Player Selection Dialog -->
    <PlayerSelectionDialog
        v-model="showPlayerSelection"
        :training-id="selectedTrainingId"
        :document-id="selectedDocumentId"
        @confirm="onTrainingStarted"
        @cancel="showPlayerSelection = false"
    />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import PlayerSelectionDialog from './components/PlayerSelectionDialog.vue'

// Daten laden mit Error und Loading Status
const { data: trainingsData, pending, error } = await useFetch('https://trainingsplaner-strapi.onrender.com/api/trainings?populate=*')

// Computed property für die Trainings
const trainings = computed(() => {
  const trainingsList = trainingsData.value?.data || []
  return [...trainingsList].sort((a, b) => {
    // Verwende das date Feld, falls verfügbar, sonst createdAt
    const dateA = a.date || a.Date || a.createdAt || new Date(0)
    const dateB = b.date || b.Date || b.createdAt || new Date(0)
    return new Date(dateB) - new Date(dateA)
  })
})

// Dialog State
const showPlayerSelection = ref(false)
const selectedTrainingId = ref(null)
const selectedDocumentId = ref(null)

// Datum formatieren mit Null-Check
const formatDate = (dateString) => {
  if (!dateString) return '-'
  return new Date(dateString).toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

// Navigation zur Create-Seite
const navigateToCreate = () => {
  navigateTo('/trainings/create')
}

// Navigation zur Detail-Seite
const navigateToDetails = (documentId) => {
  navigateTo(`/trainings/details/${documentId}`)
}

// Training starten Dialog öffnen
const openPlayerSelection = (training) => {
  console.log('Opening player selection for training:', training)
  selectedTrainingId.value = training.id
  selectedDocumentId.value = training.documentId
  showPlayerSelection.value = true
}

// Nach erfolgreichem Start
const onTrainingStarted = (selectedPlayers) => {
  const documentId = selectedDocumentId.value
  console.log('Navigating to training details:', documentId)
  navigateTo(`/trainings/details/${documentId}`)
}

// Training als Vorlage verwenden
const useAsTemplate = (documentId) => {
  navigateTo(`/trainings/create?template=${documentId}`)
}
</script>

<style scoped>
.p-card {
  margin-bottom: 1rem;
}

ul {
  list-style-type: none;
  padding-left: 0;
}

li {
  margin-bottom: 0.5rem;
}

/* PrimeVue Grid-System-Klassen */
.p-grid {
  display: flex;
  flex-wrap: wrap;
  margin-right: -0.5rem;
  margin-left: -0.5rem;
  margin-top: -0.5rem;
}

.p-col-4 {
  flex: 0 0 auto;
  padding: 0.5rem;
  width: 33.3333%;
}

.p-col-8 {
  flex: 0 0 auto;
  padding: 0.5rem;
  width: 66.6667%;
}

.p-col-12 {
  flex: 0 0 auto;
  padding: 0.5rem;
  width: 100%;
}

.p-d-flex {
  display: flex !important;
}

.p-jc-between {
  justify-content: space-between !important;
}

.p-ai-center {
  align-items: center !important;
}

.p-flex-column {
  flex-direction: column !important;
}

.p-mb-3 {
  margin-bottom: 1rem !important;
}

.p-mt-3 {
  margin-top: 1rem !important;
}
</style>