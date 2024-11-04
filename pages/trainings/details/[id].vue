<template>
  <div class="p-grid">
    <div class="p-col-12">
      <Card>
        <template #header>
          <div class="p-d-flex p-jc-between p-ai-center">
            <h2>{{ training?.Name || 'Training Details' }}</h2>
            <span>{{ formatDate(training?.Date) }}</span>
          </div>
        </template>

        <template #content>
          <div v-if="pending || sequencesLoading">Lädt Training...</div>
          <div v-else-if="error">Fehler beim Laden: {{ error }}</div>
          <div v-else>
            <!-- Training Status -->
            <div class="status-section p-mb-4">
              <h3>Status</h3>
              <div class="status-badge">
                {{ training?.training_status || 'Nicht gesetzt' }}
              </div>
              <div>Gestartet am: {{ formatDate(training?.startedAt) }}</div>
            </div>

            <!-- Sequenzen mit Übungen -->
            <div class="sequences-section p-mb-4">
              <h3>Sequenzen</h3>
              <div v-if="sequencesWithExercises.length" class="sequence-list">
                <div v-for="sequence in sequencesWithExercises" :key="sequence.id" class="sequence-card">
                  <div class="sequence-header">
                    <h4>{{ sequence.Name }}</h4>
                  </div>

                  <!-- Aufwärmübungen -->
                  <div v-if="sequence.warmupexercises?.length" class="exercise-section">
                    <h5 class="exercise-type-header">Aufwärmübungen</h5>
                    <div v-for="exercise in sequence.warmupexercises" :key="exercise.id" class="exercise-item">
                      <div class="exercise-title">{{ exercise.Name }}</div>
                      <div v-if="exercise.Description" v-html="exercise.Description" class="exercise-description"></div>
                      <div v-if="exercise.Hint" class="exercise-hint">
                        <i class="pi pi-info-circle"></i>
                        <span v-html="exercise.Hint"></span>
                      </div>
                    </div>
                  </div>

                  <!-- Technikübungen -->
                  <div v-if="sequence.techniqueexercises?.length" class="exercise-section">
                    <h5 class="exercise-type-header">Technikübungen</h5>
                    <div v-for="exercise in sequence.techniqueexercises" :key="exercise.id" class="exercise-item">
                      <div class="exercise-title">{{ exercise.Name }}</div>
                      <div v-if="exercise.Description" v-html="exercise.Description" class="exercise-description"></div>
                      <div v-if="exercise.Hint" class="exercise-hint">
                        <i class="pi pi-info-circle"></i>
                        <span v-html="exercise.Hint"></span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div v-else>Keine Sequenzen vorhanden</div>
            </div>

            <!-- Teilnehmer am Ende in einem Accordion -->
            <Accordion :activeIndex="0" class="players-accordion">
              <AccordionTab header="Teilnehmer">
                <div v-if="training?.players?.length" class="player-list">
                  <div v-for="player in training.players" :key="player.id" class="player-item">
                    {{ player.firstname }} {{ player.Name }}
                    <span v-if="player.QTTR" class="qttr">(TTR: {{ player.QTTR }})</span>
                  </div>
                </div>
                <div v-else>Keine Teilnehmer zugewiesen</div>
              </AccordionTab>
            </Accordion>
          </div>
        </template>

        <template #footer>
          <div class="p-d-flex p-jc-between">
            <Button
                label="Zurück zur Übersicht"
                icon="pi pi-arrow-left"
                @click="navigateToIndex"
                class="p-button-secondary"
            />
            <Button
                v-if="training?.training_status === 'in_progress'"
                label="Training abschließen"
                icon="pi pi-check"
                @click="completeTraining"
                class="p-button-success"
            />
          </div>
        </template>
      </Card>
    </div>

    <!-- Confirmation Dialog -->
    <Dialog
        v-model:visible="showConfirmDialog"
        modal
        header="Training abschließen"
        :style="{ width: '350px' }"
    >
      <div class="confirmation-content">
        <i class="pi pi-exclamation-triangle p-mr-3" style="font-size: 2rem" />
        <span>Möchten Sie das Training wirklich abschließen?</span>
      </div>
      <template #footer>
        <Button
            label="Nein"
            icon="pi pi-times"
            @click="showConfirmDialog = false"
            class="p-button-text"
        />
        <Button
            label="Ja"
            icon="pi pi-check"
            @click="confirmComplete"
            class="p-button-text"
            autofocus
        />
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useToast } from 'primevue/usetoast'
import Accordion from 'primevue/accordion'
import AccordionTab from 'primevue/accordiontab'

const route = useRoute()
const documentId = route.params.id
const toast = useToast()
const showConfirmDialog = ref(false)
const sequencesLoading = ref(false)
const sequencesWithExercises = ref([])

// Training laden
const { data: trainingData, pending, error } = await useFetch(
    `https://trainingsplaner-strapi.onrender.com/api/trainings/${documentId}?populate=*`
)

const training = computed(() => trainingData.value?.data)

// Sequenzen mit Details laden
const loadSequenceDetails = async () => {
  if (!training.value?.sequences) return

  sequencesLoading.value = true
  try {
    const loadedSequences = await Promise.all(
        training.value.sequences.map(async (sequence) => {
          const response = await useFetch(
              `https://trainingsplaner-strapi.onrender.com/api/sequences/${sequence.documentId}?populate=*`
          )
          return response.data.value?.data
        })
    )
    sequencesWithExercises.value = loadedSequences.filter(Boolean)
  } catch (error) {
    console.error('Error loading sequence details:', error)
  } finally {
    sequencesLoading.value = false
  }
}

// Wenn Training geladen ist, lade Sequenzdetails
watch(() => training.value, async (newVal) => {
  if (newVal) {
    await loadSequenceDetails()
  }
}, { immediate: true })

// Datum formatieren
const formatDate = (dateString) => {
  if (!dateString) return '-'
  return new Date(dateString).toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// Navigation zurück zur Übersicht
const navigateToIndex = () => {
  navigateTo('/trainings')
}

// Training abschließen Dialog
const completeTraining = () => {
  showConfirmDialog.value = true
}

// Training abschließen bestätigen
const confirmComplete = async () => {
  try {
    const response = await useFetch(`https://trainingsplaner-strapi.onrender.com/api/trainings/${documentId}`, {
      method: 'PUT',
      body: {
        data: {
          training_status: 'completed'
        }
      },
      headers: {
        'Content-Type': 'application/json'
      }
    })

    if (response) {
      toast.add({
        severity: 'success',
        summary: 'Training abgeschlossen',
        detail: 'Das Training wurde erfolgreich abgeschlossen',
        life: 3000
      })
      showConfirmDialog.value = false
      window.location.reload()
    }
  } catch (error) {
    console.error('Error completing training:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Beim Abschließen des Trainings ist ein Fehler aufgetreten',
      life: 3000
    })
  }
}
</script>

<style scoped>
.status-badge {
  display: inline-block;
  padding: 0.5rem 1rem;
  background-color: #e9ecef;
  border-radius: 4px;
  margin: 0.5rem 0;
}

.sequence-card {
  background-color: #fff;
  border: 1px solid #dee2e6;
  border-radius: 8px;
  padding: 1.5rem;
  margin-bottom: 1.5rem;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.sequence-header {
  border-bottom: 2px solid #e9ecef;
  margin-bottom: 1.5rem;
  padding-bottom: 1rem;
}

.sequence-header h4 {
  margin: 0;
  color: #2c3e50;
  font-size: 1.25rem;
}

.exercise-type-header {
  color: #666;
  font-size: 1.1rem;
  margin: 1rem 0;
  padding-left: 0.5rem;
  border-left: 3px solid #2196f3;
}

.exercise-section {
  margin: 1.5rem 0;
}

.exercise-item {
  background-color: #f8f9fa;
  border-radius: 6px;
  padding: 1rem;
  margin-bottom: 1rem;
}

.exercise-title {
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 0.75rem;
  font-size: 1.1rem;
}

.exercise-description {
  margin-bottom: 1rem;
}

.exercise-description :deep(ul) {
  padding-left: 1.5rem;
  margin: 0.5rem 0;
}

.exercise-hint {
  background-color: #fff3e0;
  padding: 0.75rem;
  border-radius: 4px;
  display: flex;
  align-items: start;
  gap: 0.75rem;
  font-size: 0.9rem;
  color: #996600;
}

.exercise-hint i {
  color: #f59e0b;
}

.confirmation-content {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  padding: 1rem;
}

.p-mb-4 {
  margin-bottom: 1.5rem !important;
}

.p-d-flex {
  display: flex !important;
}

.p-jc-between {
  justify-content: space-between !important;
}

.p-jc-end {
  justify-content: flex-end !important;
}

.p-ai-center {
  align-items: center !important;
}

.p-mr-3 {
  margin-right: 1rem !important;
}

/* Neue Styles für das Accordion */
.players-accordion {
  margin-top: 2rem;
}

.players-accordion :deep(.p-accordion-header) {
  background-color: #f8f9fa;
}

.players-accordion :deep(.p-accordion-content) {
  background-color: white;
  padding: 1.5rem;
}

.player-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.player-item {
  padding: 0.75rem 1rem;
  background-color: #f8f9fa;
  border-radius: 6px;
  display: flex;
  align-items: center;
}

.qttr {
  margin-left: auto;
  color: #6c757d;
  font-size: 0.875rem;
}
</style>