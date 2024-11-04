<template>
  <div class="training-container">
    <Card class="training-card">
      <!-- Header template remains the same -->
      <template #header>
        <div class="training-header">
          <h2 class="training-title">{{ training?.Name || 'Training Details' }}</h2>
          <span class="training-date">{{ formatDate(training?.Date) }}</span>
        </div>
      </template>

      <template #content>
        <!-- Loading and error states remain the same -->
        <div v-if="pending || sequencesLoading" class="loading-state">
          <i class="pi pi-spin pi-spinner" style="font-size: 2rem"></i>
          <span>Lädt Training...</span>
        </div>

        <div v-else-if="error" class="error-state">
          <i class="pi pi-times-circle"></i>
          <span>Fehler beim Laden: {{ error }}</span>
        </div>

        <div v-else class="training-content">
          <!-- Status section remains the same -->
          <section class="status-section">
            <h3 class="section-title">Status</h3>
            <div class="status-badge" :class="getStatusClass(training?.training_status)">
              {{ training?.training_status || 'Nicht gesetzt' }}
            </div>
            <div class="status-date">Gestartet am: {{ formatDate(training?.startedAt) }}</div>
          </section>

          <!-- Sequences section with added Steps -->
          <section class="sequences-section">
            <h3 class="section-title">Sequenzen</h3>
            <div v-if="sequencesWithExercises.length" class="sequence-grid">
              <div v-for="sequence in sequencesWithExercises"
                   :key="sequence.id"
                   class="sequence-card">
                <div class="sequence-header">
                  <h4>{{ sequence.Name }}</h4>
                </div>

                <!-- Warmup exercises with Steps -->
                <div v-if="sequence.warmupexercises?.length"
                     class="exercise-section">
                  <h5 class="exercise-type-header">
                    <i class="pi pi-fire"></i>
                    Aufwärmübungen
                  </h5>
                  <div class="exercise-grid">
                    <div v-for="exercise in sequence.warmupexercises"
                         :key="exercise.id"
                         class="exercise-card">
                      <h6 class="exercise-title">{{ exercise.Name }}</h6>

                      <!-- Exercise Images -->
                      <div v-if="exercise.images?.length" class="exercise-images">
                        <img v-for="image in exercise.images"
                             :key="image.id"
                             :src="image.url"
                             :alt="exercise.Name"
                             class="exercise-image"
                             @click="openImagePreview(image.url)" />
                      </div>

                      <div v-if="exercise.Description"
                           v-html="exercise.Description"
                           class="exercise-description"></div>

                      <!-- Added Steps Section -->
                      <div v-if="exercise.Steps?.length" class="exercise-steps">
                        <h6 class="steps-title">Durchführung</h6>
                        <div v-for="(step, index) in exercise.Steps"
                             :key="index"
                             class="step-item">
                          <span class="step-number">{{ index + 1 }}</span>
                          <div v-html="step.Description" class="step-description"></div>
                        </div>
                      </div>

                      <div v-if="exercise.Hint" class="exercise-hint">
                        <i class="pi pi-info-circle"></i>
                        <div v-html="exercise.Hint"></div>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Technique exercises with Steps -->
                <div v-if="sequence.techniqueexercises?.length"
                     class="exercise-section">
                  <h5 class="exercise-type-header">
                    <i class="pi pi-cog"></i>
                    Technikübungen
                  </h5>
                  <div class="exercise-grid">
                    <div v-for="exercise in sequence.techniqueexercises"
                         :key="exercise.id"
                         class="exercise-card">
                      <h6 class="exercise-title">{{ exercise.Name }}</h6>

                      <!-- Exercise Images -->
                      <div v-if="exercise.images?.length" class="exercise-images">
                        <img v-for="image in exercise.images"
                             :key="image.id"
                             :src="image.url"
                             :alt="exercise.Name"
                             class="exercise-image"
                             @click="openImagePreview(image.url)" />
                      </div>

                      <div v-if="exercise.Description"
                           v-html="exercise.Description"
                           class="exercise-description"></div>

                      <!-- Added Steps Section -->
                      <div v-if="exercise.Steps?.length" class="exercise-steps">
                        <h6 class="steps-title">Durchführung</h6>
                        <div v-for="(step, index) in exercise.Steps"
                             :key="index"
                             class="step-item">
                          <span class="step-number">{{ index + 1 }}</span>
                          <div v-html="step.description" class="step-description"></div>
                          <div v-if="step.Image?.data" class="step-image-container">
                            <img :src="step.Image.data.attributes.url"
                                 :alt="step.Image.data.attributes.alternativeText || ''"
                                 class="step-image"
                                 @click="openImagePreview(step.Image.data.attributes.url)" />
                          </div>
                        </div>
                      </div>

                      <div v-if="exercise.Hint" class="exercise-hint">
                        <i class="pi pi-info-circle"></i>
                        <div v-html="exercise.Hint"></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div v-else class="no-data">Keine Sequenzen vorhanden</div>
          </section>

          <!-- Players accordion remains the same -->
          <Accordion :activeIndex="0" class="players-accordion">
            <AccordionTab header="Teilnehmer">
              <div v-if="training?.players?.length" class="player-grid">
                <div v-for="player in training.players"
                     :key="player.id"
                     class="player-card">
                  <i class="pi pi-user"></i>
                  <span class="player-name">
                    {{ player.firstname }} {{ player.Name }}
                  </span>
                  <span v-if="player.QTTR" class="player-qttr">
                    TTR: {{ player.QTTR }}
                  </span>
                </div>
              </div>
              <div v-else class="no-data">Keine Teilnehmer zugewiesen</div>
            </AccordionTab>
          </Accordion>
        </div>
      </template>

      <!-- Footer template remains the same -->
      <template #footer>
        <div class="footer-actions">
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

    <!-- Dialogs remain the same -->
    <Dialog
        v-model:visible="showImagePreview"
        modal
        :style="{ width: '90vw', maxWidth: '1200px' }"
        class="image-preview-dialog"
    >
      <img :src="selectedImage"
           alt="Preview"
           class="preview-image" />
    </Dialog>

    <Dialog
        v-model:visible="showConfirmDialog"
        modal
        header="Training abschließen"
        :style="{ width: '90vw', maxWidth: '350px' }"
        class="confirm-dialog"
    >
      <div class="confirmation-content">
        <i class="pi pi-exclamation-triangle"></i>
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
const showImagePreview = ref(false)
const selectedImage = ref('')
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
              `https://trainingsplaner-strapi.onrender.com/api/sequences/${sequence.documentId}?populate[warmupexercises][populate][0]=Steps&populate[warmupexercises][populate][1]=Steps.image&populate[techniqueexercises][populate][0]=Steps&populate[techniqueexercises][populate][1]=Steps.Image`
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

// Status-Badge Klasse bestimmen
const getStatusClass = (status) => {
  switch (status) {
    case 'completed':
      return 'status-completed'
    case 'in_progress':
      return 'status-progress'
    default:
      return 'status-default'
  }
}

// Bild-Preview öffnen
const openImagePreview = (imageUrl) => {
  selectedImage.value = imageUrl
  showImagePreview.value = true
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
/* Container Styles */
.training-container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 1rem;
}

.training-card {
  background: var(--surface-card);
  border-radius: var(--border-radius);
  box-shadow: var(--card-shadow);
}

/* Header Styles */
.training-header {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 1rem;
}

@media (min-width: 768px) {
  .training-header {
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
  }
}

.training-title {
  margin: 0;
  font-size: 1.5rem;
  color: var(--text-color);
}

.training-date {
  color: var(--text-color-secondary);
}

/* Loading & Error States */
.loading-state,
.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 2rem;
  text-align: center;
}

/* Status Section */
.status-section {
  margin-bottom: 2rem;
}

.section-title {
  color: var(--text-color);
  margin-bottom: 1rem;
}

.status-badge {
  display: inline-block;
  padding: 0.5rem 1rem;
  border-radius: var(--border-radius);
  font-weight: 600;
}

.status-completed {
  background-color: var(--green-100);
  color: var(--green-700);
}

.status-progress {
  background-color: var(--blue-100);
  color: var(--blue-700);
}

.status-default {
  background-color: var(--surface-200);
  color: var(--text-color-secondary);
}

.status-date {
  margin-top: 0.5rem;
  color: var(--text-color-secondary);
}

/* Sequence Grid */
.sequence-grid {
  display: grid;
  gap: 1.5rem;
  grid-template-columns: 1fr;
}

@media (min-width: 1024px) {
  .sequence-grid {
    grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
  }
}

.sequence-card {
  background: var(--surface-ground);
  border-radius: var(--border-radius);
  padding: 1.5rem;
  height: 100%;
}

.sequence-header {
  margin-bottom: 1.5rem;
  padding-bottom: 1rem;
  border-bottom: 2px solid var(--surface-border);
}

/* Exercise Styles */
.exercise-type-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--text-color);
  margin: 1.5rem 0 1rem;
  padding-left: 0.5rem;
  border-left: 3px solid var(--primary-color);
}

.exercise-grid {
  display: grid;
  gap: 1rem;
}

.exercise-card {
  background: var(--surface-card);
  border-radius: var(--border-radius);
  padding: 1rem;
  box-shadow: var(--card-shadow);
}

.exercise-title {
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 1rem;
}

/* Exercise Images */
.exercise-images {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  margin: 1rem 0;
}

.exercise-image {
  width: 100%;
  height: 150px;
  object-fit: cover;
  border-radius: var(--border-radius);
  cursor: pointer;
  transition: transform 0.2s ease;
}

.exercise-image:hover {
  transform: scale(1.05);
}

.exercise-description {
  color: var(--text-color);
  line-height: 1.5;
  margin-bottom: 1rem;
}

.exercise-description :deep(ul) {
  padding-left: 1.5rem;
  margin: 0.5rem 0;
}

/* New Styles for Steps */
.exercise-steps {
  margin: 1.5rem 0;
  padding: 1rem;
  background: var(--surface-ground);
  border-radius: var(--border-radius);
}

.steps-title {
  color: var(--text-color);
  font-size: 1rem;
  margin-bottom: 1rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--surface-border);
}

.step-item {
  display: flex;
  gap: 1rem;
  margin-bottom: 1rem;
}

.step-item:last-child {
  margin-bottom: 0;
}

.step-number {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  height: 24px;
  background: var(--primary-color);
  color: var(--primary-color-text);
  border-radius: 50%;
  font-size: 0.875rem;
  font-weight: 600;
}

.step-description {
  flex: 1;
  color: var(--text-color);
  line-height: 1.5;
}

.step-description :deep(p) {
  margin: 0;
}
.step-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.step-image-container {
  margin-top: 0.5rem;
}

.step-image {
  width: 100%;
  max-width: 300px;
  height: auto;
  border-radius: var(--border-radius);
  cursor: pointer;
  transition: transform 0.2s ease;
}

.step-image:hover {
  transform: scale(1.05);
}

@media (max-width: 640px) {
  .step-image {
    max-width: 100%;
  }
}
.exercise-hint {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  padding: 0.75rem;
  background-color: var(--yellow-100);
  border-radius: var(--border-radius);
  color: var(--yellow-700);
  font-size: 0.9rem;
}

.exercise-hint i {
  color: var(--yellow-500);
}

/* Player Styles */
.players-accordion {
  margin-top: 2rem;
}

.player-grid {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
}

.player-card {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem;
  background: var(--surface-ground);
  border-radius: var(--border-radius);
}

.player-name {
  flex: 1;
  color: var(--text-color);
}

.player-qttr {
  color: var(--text-color-secondary);
  font-size: 0.9rem;
}

/* Dialog Styles */
.image-preview-dialog :deep(.p-dialog-content) {
  padding: 0;
  overflow: hidden;
}

.preview-image {
  width: 100%;
  height: auto;
  display: block;
}

.confirmation-content {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem;
}

/* Footer Styles */
.footer-actions {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

/* No Data State */
.no-data {
  text-align: center;
  padding: 2rem;
  color: var(--text-color-secondary);
  background: var(--surface-ground);
  border-radius: var(--border-radius);
}

/* Responsive Adjustments */
@media (max-width: 640px) {
  .training-container {
    padding: 0.5rem;
  }

  .exercise-images {
    grid-template-columns: 1fr;
  }

  .footer-actions {
    flex-direction: column;
  }

  .footer-actions .p-button {
    width: 100%;
  }

  /* Responsive styles for steps */
  .step-item {
    flex-direction: column;
    gap: 0.5rem;
  }

  .step-number {
    margin-bottom: 0.25rem;
  }
}
</style>