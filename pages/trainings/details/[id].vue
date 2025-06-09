<template>
  <div class="training-container">
    <Card class="training-card">
      <template #header>
        <div class="training-header">
          <h2 class="training-title">{{ training?.Name || 'Training Details' }}</h2>
          <span class="training-date">{{ formatDate(training?.Date) }}</span>
        </div>
      </template>

      <template #content>
        <div v-if="pending || loading" class="loading-state">
          <i class="pi pi-spin pi-spinner" style="font-size: 2rem"></i>
          <span>Lädt Training...</span>
        </div>

        <div v-else-if="error" class="error-state">
          <i class="pi pi-times-circle"></i>
          <span>Fehler beim Laden: {{ error }}</span>
        </div>

        <div v-else-if="!training" class="error-state">
          <i class="pi pi-times-circle"></i>
          <span>Kein Training gefunden</span>
        </div>

        <div v-else class="training-content">
          <!-- Training Status -->
          <section class="status-section">
            <h3 class="section-title">Status</h3>
            <div class="status-badge" :class="getStatusClass(training.training_status)">
              {{ getStatusText(training.training_status) }}
            </div>
            <div class="status-date">Gestartet am: {{ formatDate(training.startedAt) }}</div>
          </section>

          <!-- Training Description -->
          <section v-if="training.Description" class="description-section">
            <h3 class="section-title">Beschreibung</h3>
            <div class="training-description" v-html="training.Description"></div>
          </section>

          <!-- Exercises -->
          <section class="exercises-section">
            <h3 class="section-title">Übungen</h3>
            <div v-if="training.exercises?.length" class="exercises-grid">
              <div v-for="exercise in training.exercises"
                   :key="exercise.id"
                   class="exercise-card">
                <!-- Exercise Header -->
                <div class="exercise-header">
                  <h4 class="exercise-title">{{ exercise.Name }}</h4>
                  <div class="exercise-meta">
                    <span v-if="exercise.Minutes" class="duration-badge">
                      <i class="pi pi-clock"></i>
                      {{ exercise.Minutes }} Min
                    </span>
                    <div class="categories-list">
                      <span v-for="category in exercise.categories"
                            :key="category.id"
                            class="category-badge">
                        {{ category.Name }}
                      </span>
                    </div>
                  </div>
                </div>

                <!-- Exercise Description -->
                <div v-if="exercise.Description"
                     class="exercise-description"
                     v-html="exercise.Description">
                </div>

                <!-- Exercise Steps -->
                <div v-if="exercise.Steps?.length" class="exercise-steps">
                  <h5 class="steps-title">Durchführung</h5>
                  <div v-for="(step, index) in exercise.Steps"
                       :key="step.id"
                       class="step-item">
                    <div class="step-header">
                      <span class="step-number">{{ index + 1 }}</span>
                      <span v-if="step.Name" class="step-name">{{ step.Name }}</span>
                    </div>
                    <div class="step-content">
                      <div v-if="step.Description"
                           class="step-description"
                           v-html="step.Description">
                      </div>
                      <!-- Exercise Steps Image Teil ändern -->
                      <div v-if="step.Image?.data?.attributes?.url" class="step-image-container">
                        <img :src="step.Image.data.attributes.url"
                             :alt="step.Image.data?.attributes?.alternativeText || ''"
                             class="step-image"
                             @click="openImagePreview(step.Image.data.attributes.url)" />
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Exercise Hint -->
                <div v-if="exercise.Hint" class="exercise-hint">
                  <i class="pi pi-info-circle"></i>
                  <div v-html="exercise.Hint"></div>
                </div>

                <!-- Focus Areas -->
                <div v-if="exercise.focusareas?.length" class="focus-areas">
                  <h5 class="focus-title">Schwerpunkte</h5>
                  <div class="focus-badges">
                    <span v-for="focus in exercise.focusareas"
                          :key="focus.id"
                          class="focus-badge">
                      {{ focus.Name }}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div v-else class="no-data">Keine Übungen vorhanden</div>
          </section>

          <!-- Players -->
          <Accordion :activeIndex="0" class="players-accordion">
            <AccordionTab header="Teilnehmer">
              <div v-if="training.players?.length" class="player-grid">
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

      <template #footer>
        <div class="footer-actions">
          <Button
              label="Zurück zur Übersicht"
              icon="pi pi-arrow-left"
              @click="navigateToIndex"
              class="p-button-secondary"
          />
          <div class="right-actions">
            <Button
                label="Spieler bearbeiten"
                icon="pi pi-users"
                @click="editPlayers"
                class="p-button-help"
            />
            <Button
                label="Übungen bearbeiten"
                icon="pi pi-pencil"
                @click="editExercises"
                class="p-button-help"
            />
            <Button
                label="Als PDF drucken"
                icon="pi pi-file-pdf"
                @click="printTraining"
                class="p-button-help"
            />
            <Button
                v-if="training?.training_status === 'in_progress'"
                label="Training abschließen"
                icon="pi pi-check"
                @click="openCompleteDialog"
                class="p-button-success"
            />
          </div>
        </div>
      </template>
    </Card>

    <!-- Dialogs -->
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
        :style="{ width: '450px' }"
    >
      <div class="confirmation-content">
        <i class="pi pi-exclamation-triangle mr-3" style="font-size: 2rem; color: var(--yellow-500);" />
        <span>Möchten Sie dieses Training wirklich abschließen? Die Spielerfortschritte werden automatisch aktualisiert.</span>
      </div>
      <template #footer>
        <Button
            label="Nein"
            icon="pi pi-times"
            class="p-button-text"
            @click="showConfirmDialog = false"
        />
        <Button
            label="Ja"
            icon="pi pi-check"
            class="p-button-warning"
            @click="confirmComplete"
            :loading="isCompleting"
        />
      </template>
    </Dialog>

    <!-- Player Selection Dialog -->
    <PlayerSelectionDialog
        v-model="showPlayerSelection"
        :documentId="documentId"
        @update:modelValue="onPlayerSelectionClose"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useToast } from 'primevue/usetoast'
import Accordion from 'primevue/accordion'
import AccordionTab from 'primevue/accordiontab'
import { api } from '~/services/api'
import PlayerSelectionDialog from '../components/PlayerSelectionDialog.vue'

const route = useRoute()
const documentId = route.params.id
const toast = useToast()
const showConfirmDialog = ref(false)
const showImagePreview = ref(false)
const selectedImage = ref('')
const loading = ref(true)
const error = ref(null)
const trainingData = ref(null)
const isCompleting = ref(false)

// Training laden
const loadTraining = async () => {
  try {
    loading.value = true
    const response = await api.get(
      `/trainings/${documentId}?populate[exercises][populate][0]=Steps&populate[exercises][populate][1]=Steps.Image&populate[exercises][populate][2]=categories&populate[exercises][populate][3]=focusareas&populate[players]=*`
    )
    trainingData.value = response
    console.log('API Response:', response)
  } catch (err) {
    console.error('API Error:', err)
    error.value = err.message
  } finally {
    loading.value = false
  }
}

// Initial laden
onMounted(() => {
  loadTraining()
})

// Training ref
const training = ref({
  id: null,
  Name: '',
  Date: null,
  Description: '',
  training_status: 'draft',
  startedAt: null,
  exercises: [],
  players: []
})

// Watch auf trainingData und verarbeite die Daten
watch(trainingData, async (newData) => {
  console.log('Received new training data:', newData)

  if (newData?.data) {
    const data = newData.data
    console.log('Raw exercises:', data.exercises)

    // Setze Basis-Training-Daten
    training.value = {
      id: data.id || null,
      documentId: data.documentId || null,
      Name: data.Name || '',
      Date: data.Date || null,
      Description: data.Description || '',
      training_status: data.training_status || 'draft',
      startedAt: data.startedAt || null,
      exercises: data.exercises ? data.exercises.map(exercise => ({
        id: exercise.id,
        documentId: exercise.documentId,
        Name: exercise.Name,
        Description: exercise.Description,
        Hint: exercise.Hint,
        Minutes: exercise.Minutes,
        Steps: exercise.Steps?.map(step => ({
          id: step.id,
          Name: step.Name,
          Description: step.Description,
          Image: step.Image ? {
            data: {
              attributes: {
                url: step.Image.data?.attributes?.url || '',
                alternativeText: step.Image.data?.attributes?.alternativeText || ''
              }
            }
          } : null
        })) || [],
        categories: exercise.categories || [],
        focusareas: exercise.focusareas || []
      })) : [],
      players: data.players || []
    }

    console.log('Processed training value:', training.value)
  }
}, { immediate: true })

// Status Text formatieren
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
const completeTraining = async () => {
  try {
    // Aktualisiere den Status auf 'completed'
    await api.put(`/trainings/${documentId}`, {
      data: {
        training_status: 'completed'
      }
    });

    // Aktualisiere die Spielerfortschritte
    if (training.value.exercises?.length && training.value.players?.length) {
      const playerUpdates = training.value.players.map(async (player) => {
        // Prüfe für jede Übung, ob sie Teil einer methodischen Reihe ist
        const exerciseUpdates = training.value.exercises.map(async (exercise) => {
          // Hole ALLE methodischen Reihen, die diese Übung enthalten
          const seriesResponse = await api.get(`/methodische-reihen?populate[exercises][populate]=*`);
          const allSeries = seriesResponse.data || [];
          
          // Filtere die Reihen, die diese Übung enthalten
          const relevantSeries = allSeries.filter(series => 
            series.exercises?.some(ex => ex.id === exercise.id)
          );
          
          // Für jede relevante Reihe den Fortschritt aktualisieren
          const seriesUpdates = relevantSeries.map(async (series) => {
            // Hole oder erstelle den Spielerfortschritt für diese Reihe
            const progressResponse = await api.get(
              `/player-progresses?filters[player][id][$eq]=${player.id}&filters[methodicalSeries][id][$eq]=${series.id}&populate=*`
            );
            const existingProgress = progressResponse.data?.[0];

            if (existingProgress) {
              // Aktualisiere bestehenden Fortschritt
              const completedExercises = new Set([
                ...existingProgress.completedExercises || [],
                exercise.id
              ]);

              await api.put(`/player-progresses/${existingProgress.documentId}`, {
                data: {
                  completedExercises: Array.from(completedExercises),
                  lastUpdated: new Date().toISOString()
                }
              });
            } else {
              // Erstelle neuen Fortschritt
              await api.post('/player-progresses', {
                data: {
                  player: player.id,
                  methodicalSeries: series.id,
                  completedExercises: [exercise.id],
                  lastUpdated: new Date().toISOString()
                }
              });
            }
          });
          
          await Promise.all(seriesUpdates);
        });
        
        await Promise.all(exerciseUpdates);
      });

      await Promise.all(playerUpdates);
    }

    toast.add({
      severity: 'success',
      summary: 'Erfolg',
      detail: 'Training wurde abgeschlossen und Fortschritte aktualisiert',
      life: 3000
    });

    // Lade die Trainingsdaten neu
    await loadTraining();

  } catch (error) {
    console.error('Fehler beim Abschließen des Trainings:', error);
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Training konnte nicht abgeschlossen werden',
      life: 3000
    });
  }
};

// Training abschließen bestätigen
const confirmComplete = async () => {
  isCompleting.value = true
  try {
    await completeTraining()
    showConfirmDialog.value = false
  } finally {
    isCompleting.value = false
  }
}

// Optional: Gesamtdauer des Trainings berechnen
const totalDuration = computed(() => {
  if (!training.value?.exercises?.length) return 0
  return training.value.exercises.reduce((total, exercise) => {
    return total + (exercise.Minutes || 0)
  }, 0)
})

// Druckfunktion
const printTraining = () => {
  const style = document.createElement('style')
  style.textContent = `
    @media print {
      @page {
        size: A4;
        margin: 1cm;
      }
      
      body {
        font-size: 8pt;
        line-height: 0.8;
        color: black !important;
        background: white !important;
      }

      /* Verstecke UI-Elemente */
      nav, 
      .p-menubar, 
      .footer-actions, 
      .p-dialog, 
      .p-toast, 
      .status-section, 
      .players-accordion,
      #app > div > header,
      #app > div > footer,
      .p-card > .p-card-header,
      .p-card > .p-card-footer {
        display: none !important;
      }
      
      /* Entferne alle Rahmen und Schatten */
      .training-container,
      .training-card,
      .p-card,
      .exercise-card {
        border: none !important;
        box-shadow: none !important;
        margin: 0 !important;
        padding: 0 !important;
        background: white !important;
      }
      
      /* Header extrem kompakt */
      .training-header {
        border-bottom: 0.5px solid black;
        margin-bottom: 0.3cm !important;
        padding: 0 !important;
      }
      
      .training-title {
        font-size: 12pt;
        margin: 0 0 0.1cm 0 !important;
        color: black !important;
      }
      
      .training-date {
        font-size: 8pt;
        color: black !important;
      }

      /* Beschreibung */
      .description-section {
        margin: 0.2cm 0;
      }
      
      /* Übungen sehr kompakt */
      .exercises-section {
        margin-top: 0.2cm;
      }

      .exercise-card {
        position: relative;
        margin-bottom: 0.4cm !important;
        padding-bottom: 0.3cm !important;
      }

      /* Minimaler Trenner zwischen Übungen */
      .exercise-card:not(:last-child)::after {
        content: "";
        position: absolute;
        bottom: 0;
        left: 50%;
        transform: translateX(-50%);
        width: 20%;
        height: 0.5px;
        background: #ccc !important;
        margin-bottom: 0.3cm;
      }
      
      .exercise-title {
        font-size: 10pt;
        margin: 0 0 0.1cm 0 !important;
        padding-bottom: 0.05cm;
        border-bottom: 0.5px solid #ccc;
        color: black !important;
      }
      
      .exercise-meta {
        margin: 0.05cm 0;
        font-size: 8pt;
        display: inline-block;
      }

      .duration-badge, .category-badge {
        margin-right: 0.2cm;
      }
      
      /* Übungsschritte minimal */
      .step-item {
        margin-bottom: 0.2cm;
        padding-bottom: 0.1cm;
      }
      
      .step-header {
        margin-bottom: 0.05cm;
      }
      
      .step-number {
        font-size: 8pt;
        font-weight: bold;
        color: black !important;
      }
      
      .step-content {
        padding-left: 0.3cm;
      }
      
      .step-description {
        margin-bottom: 0.1cm;
      }
      
      /* Bilder kleiner */
      .step-image {
        max-width: 50%;
        margin: 0.1cm auto;
      }
      
      /* Hinweise minimal */
      .exercise-hint {
        margin: 0.1cm 0;
        padding: 0.1cm;
        border: 0.5px solid #ccc;
        font-size: 8pt;
      }
      
      /* Fokus-Bereiche minimal */
      .focus-areas {
        margin-top: 0.1cm;
        padding-top: 0.05cm;
        border-top: 0.5px solid #ccc;
      }
      
      .focus-title {
        font-size: 8pt;
        font-weight: bold;
        margin-bottom: 0.05cm;
        color: black !important;
      }
      
      .focus-badge,
      .category-badge,
      .duration-badge {
        font-size: 8pt;
        color: black !important;
        margin-right: 0.2cm;
      }

      /* Entferne alle Icons */
      i {
        display: none !important;
      }

      /* Entferne alle Hintergrundfarben */
      * {
        background: white !important;
        color: black !important;
        box-shadow: none !important;
      }

      /* Listen kompakter */
      ul, ol {
        margin: 0.05cm 0;
        padding-left: 0.3cm;
      }

      li {
        margin-bottom: 0.05cm;
      }

      /* Minimale Abstände zwischen Elementen */
      * + * {
        margin-top: 0.05cm;
      }

      /* Optimiere Mehrspalten-Layout */
      @media print and (min-width: 21cm) {
        .exercises-grid {
          column-count: 2;
          column-gap: 0.5cm;
        }
        
        .exercise-card {
          break-inside: avoid;
          page-break-inside: avoid;
        }
      }
    }
  `
  document.head.appendChild(style)

  window.print()

  setTimeout(() => {
    document.head.removeChild(style)
  }, 1000)
}

// Neue Funktionen für die Bearbeitung hinzufügen
const editPlayers = () => {
  showPlayerSelection.value = true
}

const editExercises = () => {
  navigateTo(`/trainings/edit/${documentId}`)
}

const showPlayerSelection = ref(false)

// Neue Funktion für das Schließen des Player Selection Dialogs
const onPlayerSelectionClose = async () => {
  await loadTraining()
}

const updatePlayerProgress = async (trainingData) => {
  try {
    console.log('Updating player progress with:', trainingData);
    
    // Hole alle methodischen Reihen, um die Übungen zuzuordnen
    const methodicalSeriesResponse = await api.get('/methodische-reihen?populate[exercises]=*');
    const methodicalSeries = methodicalSeriesResponse.data || [];
    
    console.log('Found methodical series:', methodicalSeries);
    
    // Erstelle eine Map von Übungs-IDs zu methodischen Reihen
    const exerciseToSeriesMap = new Map();
    methodicalSeries.forEach(series => {
      series.exercises?.data?.forEach(exercise => {
        exerciseToSeriesMap.set(exercise.id, {
          seriesId: series.id,
          seriesName: series.name
        });
      });
    });
    
    console.log('Exercise to series map:', exerciseToSeriesMap);
    
    // Finde alle Übungen aus dem Training, die zu methodischen Reihen gehören
    const relevantExercises = trainingData.exercises
      .filter(ex => exerciseToSeriesMap.has(ex.id))
      .map(ex => ({
        exerciseId: ex.id,
        ...exerciseToSeriesMap.get(ex.id)
      }));
    
    console.log('Relevant exercises:', relevantExercises);
    
    if (relevantExercises.length === 0) {
      console.log('No relevant exercises found');
      return;
    }
    
    // Für jeden Spieler den Fortschritt aktualisieren
    const playerUpdates = trainingData.players.map(async (playerId) => {
      console.log('Updating progress for player:', playerId);
      
      // Hole bestehende Fortschritte des Spielers
      const progressResponse = await api.get(
        `/player-progresses?filters[player][id][$eq]=${playerId}&populate[methodicalSeries]=*`
      );
      const existingProgress = progressResponse.data || [];
      
      console.log('Existing progress:', existingProgress);
      
      // Gruppiere die Übungen nach methodischen Reihen
      const seriesUpdates = new Map();
      relevantExercises.forEach(({ exerciseId, seriesId }) => {
        if (!seriesUpdates.has(seriesId)) {
          seriesUpdates.set(seriesId, new Set());
        }
        seriesUpdates.get(seriesId).add(exerciseId);
      });
      
      console.log('Series updates:', seriesUpdates);
      
      // Aktualisiere oder erstelle Fortschritte für jede methodische Reihe
      const updates = Array.from(seriesUpdates.entries()).map(async ([seriesId, exerciseIds]) => {
        const existingEntry = existingProgress.find(p => p.methodicalSeries?.id === seriesId);
        
        if (existingEntry) {
          console.log('Updating existing progress:', existingEntry.id);
          // Aktualisiere bestehenden Fortschritt
          const updatedExercises = new Set([
            ...existingEntry.completedExercises || [],
            ...exerciseIds
          ]);
          
          return api.put(`/player-progresses/${existingEntry.id}`, {
            data: {
              completedExercises: Array.from(updatedExercises),
              lastUpdated: new Date().toISOString()
            }
          });
        } else {
          console.log('Creating new progress for series:', seriesId);
          // Erstelle neuen Fortschritt
          return api.post('/player-progresses', {
            data: {
              player: playerId,
              methodicalSeries: seriesId,
              completedExercises: Array.from(exerciseIds),
              lastUpdated: new Date().toISOString()
            }
          });
        }
      });
      
      return Promise.all(updates);
    });
    
    await Promise.all(playerUpdates);
    console.log('Player progress updates completed');
    
  } catch (error) {
    console.error('Fehler beim Aktualisieren der Spielerfortschritte:', error);
    toast.add({
      severity: 'warn',
      summary: 'Hinweis',
      detail: 'Fortschritte konnten nicht vollständig aktualisiert werden',
      life: 3000
    });
  }
};

// Button zum Öffnen des Dialogs
const openCompleteDialog = () => {
  showConfirmDialog.value = true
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
  font-size: 1.25rem;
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

/* Description Section */
.description-section {
  margin-bottom: 2rem;
  padding: 1rem;
  background: var(--surface-ground);
  border-radius: var(--border-radius);
}

.training-description {
  color: var(--text-color);
  line-height: 1.6;
}

/* Exercises Grid */
.exercises-grid {
  display: grid;
  gap: 1.5rem;
  grid-template-columns: 1fr;
}

/* Exercise Card */
.exercise-card {
  background: var(--surface-ground);
  border-radius: var(--border-radius);
  padding: 1.5rem;
  border: 1px solid var(--surface-border);
}

.exercise-header {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-bottom: 1.5rem;
}

@media (min-width: 640px) {
  .exercise-header {
    flex-direction: row;
    justify-content: space-between;
    align-items: flex-start;
  }
}

.exercise-title {
  font-size: 1.25rem;
  color: var(--text-color);
  margin: 0;
}

.exercise-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
}

.duration-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.25rem 0.75rem;
  background: var(--primary-color);
  color: var(--primary-color-text);
  border-radius: 1rem;
  font-size: 0.875rem;
}

.categories-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.category-badge {
  padding: 0.25rem 0.75rem;
  background: var(--surface-200);
  color: var(--text-color);
  border-radius: 1rem;
  font-size: 0.875rem;
}

/* Exercise Description */
.exercise-description {
  margin-bottom: 1.5rem;
  color: var(--text-color);
  line-height: 1.6;
}

/* Exercise Steps */
.exercise-steps {
  margin: 1.5rem 0;
  background: var(--surface-card);
  border-radius: var(--border-radius);
  padding: 1rem;
}

.steps-title {
  font-size: 1.1rem;
  color: var(--text-color);
  margin-bottom: 1rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--surface-border);
}

.step-item {
  margin-bottom: 1.5rem;
  padding-bottom: 1.5rem;
  border-bottom: 1px solid var(--surface-border);
}

.step-item:last-child {
  margin-bottom: 0;
  padding-bottom: 0;
  border-bottom: none;
}

.step-header {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 0.75rem;
}

.step-number {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  background: var(--primary-color);
  color: var(--primary-color-text);
  border-radius: 50%;
  font-weight: 600;
  font-size: 0.875rem;
}

.step-name {
  color: var(--text-color);
  font-weight: 600;
}

.step-content {
  padding-left: calc(24px + 1rem);
}

.step-description {
  color: var(--text-color);
  line-height: 1.6;
  margin-bottom: 1rem;
}

.step-image-container {
  margin-top: 1rem;
}

.step-image {
  max-width: 100%;
  height: auto;
  border-radius: var(--border-radius);
  cursor: pointer;
  transition: transform 0.2s ease;
}

.step-image:hover {
  transform: scale(1.02);
}

/* Exercise Hint */
.exercise-hint {
  margin-top: 1.5rem;
  padding: 1rem;
  background: #fff3cd;
  border: 1px solid #ffeaa7;
  border-radius: var(--border-radius);
  display: flex;
  gap: 0.75rem;
  color: #856404;
  font-weight: 500;
}

.exercise-hint i {
  color: #856404;
  font-size: 1.25rem;
}

/* Focus Areas */
.focus-areas {
  margin-top: 1.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--surface-border);
}

.focus-title {
  font-size: 1rem;
  color: var(--text-color);
  margin-bottom: 0.75rem;
}

.focus-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.focus-badge {
  padding: 0.25rem 0.75rem;
  background: var(--blue-100);
  color: var(--blue-700);
  border-radius: 1rem;
  font-size: 0.875rem;
}

/* Image Preview Dialog */
.image-preview-dialog {
  max-height: 90vh;
}

.image-preview-dialog :deep(.p-dialog-content) {
  padding: 0;
  overflow: hidden;
  background: var(--surface-ground);
}

.preview-image {
  width: 100%;
  height: auto;
  display: block;
  max-height: calc(90vh - 6rem);
  object-fit: contain;
}

/* Footer Actions */
.footer-actions {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
}

/* Responsive Adjustments */
@media (max-width: 640px) {
  .training-container {
    padding: 0.5rem;
  }

  .exercise-meta {
    margin-top: 0.5rem;
  }

  .step-content {
    padding-left: 0;
    margin-top: 0.5rem;
  }

  .footer-actions {
    flex-direction: column;
  }

  .footer-actions .p-button {
    width: 100%;
  }
}

/* No Data State */
.no-data {
  text-align: center;
  padding: 2rem;
  color: var(--text-color-secondary);
  background: var(--surface-ground);
  border-radius: var(--border-radius);
}

/* Player Grid */
.player-grid {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
}

.player-card {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem;
  background: var(--surface-ground);
  border-radius: var(--border-radius);
}

.player-name {
  font-weight: 600;
  color: var(--text-color);
}

.player-qttr {
  margin-left: auto;
  color: var(--text-color-secondary);
  font-size: 0.875rem;
}

/* Debug Style */
.debug {
  background: #f5f5f5;
  padding: 1rem;
  margin: 1rem 0;
  border-radius: 4px;
  overflow: auto;
  max-height: 300px;
}

/* Neue Styles für die Footer-Actions */
.right-actions {
  display: flex;
  gap: 1rem;
}

@media (max-width: 640px) {
  .right-actions {
    flex-direction: column;
    width: 100%;
  }
}
</style>