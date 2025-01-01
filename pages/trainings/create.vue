<template>
  <div class="wizard-container">
    <h1 class="wizard-title">Training erstellen</h1>

    <!-- Steps Indicator -->
    <Steps :model="steps" :activeIndex="currentStep" />

    <!-- Step 1: Übungen -->
    <div v-if="currentStep === 0" class="step-content">
      <div class="exercises-selection">
        <div class="available-exercises">
          <Panel header="Filter" :toggleable="true" :collapsed="true">
            <FilterSection @filter-change="handleFilterChange"/>
          </Panel>
          <div class="exercises-grid">
            <div v-for="exercise in filteredExercises"
                 :key="exercise.id"
                 class="exercise-select-card"
                 @click="selectExercise(exercise)">
              <div class="card-header">
                <div class="title-container">
                  <span class="card-title">{{ exercise.Name }}</span>
                </div>
                <div class="card-tags">
                  <span v-for="category in exercise.categories" 
                        :key="category.id" 
                        class="category-tag">
                    {{ category.Name }}
                  </span>
                  <span v-for="focus in exercise.focusareas" 
                        :key="focus.id" 
                        class="focus-tag">
                    {{ focus.Name }}
                  </span>
                </div>
                <span class="time-badge">{{ exercise.Minutes }} Min.</span>
                <i class="pi pi-info-circle info-icon" 
                   @click.stop="showDescription(exercise)"
                   v-tooltip="'Beschreibung anzeigen'" />
              </div>
            </div>
          </div>
        </div>

        <div class="selected-exercises">
          <h3>
            Ausgewählte Übungen
            <span class="time-info" :class="{ 'time-warning': totalTime > 120 }">
              {{ totalTime }} Min <small v-if="totalTime > 120">(Hinweis: Übliche Trainingsdauer ist 120 Min)</small>
            </span>
          </h3>

          <Button 
            label="Weiter" 
            icon="pi pi-arrow-right" 
            iconPos="right"
            class="next-button"
            :disabled="!canProceed"
            @click="currentStep++" />

          <div v-if="selectedExercises.length === 0" class="empty-selection">
            Klicke auf Übungen um sie hinzuzufügen
          </div>

          <div v-else class="selected-list">
            <draggable 
              v-model="selectedExercises" 
              item-key="id"
              handle=".handle"
              @end="updateOrder">
              <template #item="{ element, index }">
                <div class="selected-exercise">
                  <i class="pi pi-bars handle"></i>
                  <div class="exercise-info">
                    <span class="exercise-number">{{ index + 1 }}</span>
                    <span>{{ element.Name }}</span>
                  </div>
                  <span class="time-badge">{{ element.Minutes }} Min.</span>
                  <Button 
                    icon="pi pi-times" 
                    severity="danger" 
                    text 
                    @click="removeExercise(element)" />
                </div>
              </template>
            </draggable>
          </div>
        </div>
      </div>
    </div>

    <!-- Step 2: Details -->
    <!-- Step 2: Details -->
    <!-- Step 2: Details -->
    <div v-if="currentStep === 1" class="step-content">
      <form @submit.prevent="saveTraining" class="training-form">
        <div class="form-group">
          <label for="name">Titel*</label>
          <InputText
              id="name"
              v-model="trainingDetails.name"
              required
              class="w-full"
          />
        </div>

        <div class="form-group">
          <label for="date">Datum*</label>
          <Calendar
              id="date"
              v-model="trainingDetails.date"
              required
              class="w-full"
              dateFormat="dd.mm.yy"
          />
        </div>

        <div class="form-group">
          <label for="description">Beschreibung</label>
          <Textarea
              id="description"
              v-model="trainingDetails.description"
              rows="5"
              class="w-full"
              autoResize
          />
        </div>
      </form>
    </div>

    <!-- Navigation -->
    <div class="wizard-actions">
      <Button
          v-if="currentStep > 0"
          label="Zurück"
          @click="currentStep--"
          class="p-button-secondary"
      />
      <Button
          v-if="currentStep === 1"
          label="Speichern"
          @click="saveTraining"
          :disabled="!canSave"
      />
    </div>

    <Dialog 
      v-model:visible="descriptionDialog.visible" 
      :header="descriptionDialog.exercise?.Name"
      modal
      class="description-dialog">
      <div class="dialog-content" v-html="descriptionDialog.exercise?.Description || 'Keine Beschreibung verfügbar'"></div>
    </Dialog>
  </div>
</template>

<script setup>
import Textarea from 'primevue/textarea'
import draggable from 'vuedraggable'
import { ref, computed, defineComponent } from 'vue'
import Steps from 'primevue/steps'
import Button from 'primevue/button'
import Panel from 'primevue/panel'
import FilterSection from '~/components/filters/FilterSection.vue'
import InputText from 'primevue/inputtext'
import Calendar from 'primevue/calendar'
import Dialog from 'primevue/dialog'
import { useAuthStore } from '~/stores/auth'
import Tooltip from 'primevue/tooltip'
import { api } from '~/services/api'
import { useToast } from 'primevue/usetoast'

const vtooltip = Tooltip

// Wizard Steps
const steps = [
  { label: 'Übungen auswählen' },
  { label: 'Details' }
]
const currentStep = ref(0)
const authStore = useAuthStore()

// Überprüfe Auth-Status
const checkAuth = () => {
  console.log('Training Create - Auth Store Status:', {
    isAuthenticated: authStore.isAuthenticated,
    token: authStore.token,
    user: authStore.user
  })
}
checkAuth()

// Übungen
const selectedExercises = ref([])
const activeFilters = ref({
  categories: [],
  focusAreas: [],
  levels: []
})

const exercisesData = ref(null)
const trainingDetails = ref({
  name: '',
  date: new Date(),
  description: ''
})

// Lade verfügbare Übungen
const loadExercises = async () => {
  try {
    const response = await api.get('/exercises', {
      params: {
        'populate': '*'
      }
    })
    console.log('Raw Exercises Response:', response)
    exercisesData.value = response.data.map(item => ({
      id: item.id,
      documentId: item.documentId,
      Name: item.Name,
      Minutes: item.Minutes,
      Description: item.Description,
      categories: item.categories || [],
      focusareas: item.focusareas || []
    }))
  } catch (error) {
    console.error('Error loading exercises:', error)
  }
}

// Initial laden
await loadExercises()

// Gefilterte Übungen
const filteredExercises = computed(() => {
  if (!exercisesData.value) {
    console.log('Keine Übungsdaten verfügbar')
    return []
  }

  // Transformiere die Übungsdaten für Strapi v5
  return exercisesData.value
    .filter(exercise => !exercise.deleted)
    .map(exercise => ({
      id: exercise.id,
      documentId: exercise.documentId,
      Name: exercise.Name,
      Minutes: exercise.Minutes,
      Description: exercise.Description,
      categories: exercise.categories || [],
      focusareas: exercise.focusareas || []
    }))
})

// Berechnete Gesamtzeit
const totalTime = computed(() => {
  return selectedExercises.value.reduce((total, exercise) =>
      total + (exercise.Minutes || 0), 0
  )
})

// Validierung
const canProceed = computed(() => {
  return selectedExercises.value.length > 0
})

const canSave = computed(() => {
  return trainingDetails.value.name &&
      trainingDetails.value.date &&
      selectedExercises.value.length > 0
})

// Event Handler für Filter-Änderungen
const handleFilterChange = (filters) => {
  console.log('Received filter change:', filters)
  activeFilters.value = {
    categories: filters.categories || [],
    focusAreas: filters.focusAreas || [],
    levels: filters.levels || []
  }
  console.log('Updated active filters:', activeFilters.value)
  console.log('Filtered exercises:', filteredExercises.value)
}

const selectExercise = (exercise) => {
  if (!selectedExercises.value.find(e => e.id === exercise.id)) {
    selectedExercises.value.push(exercise)
  }
}

const removeExercise = (exerciseId) => {
  selectedExercises.value = selectedExercises.value.filter(
      e => e.id !== exerciseId
  )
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

const saveTraining = async () => {
  try {
    const training = {
      data: {
        Name: trainingDetails.value.name,
        Date: trainingDetails.value.date,
        Description: trainingDetails.value.description,
        exercises: selectedExercises.value.map(exercise => exercise.id),
        training_status: 'draft'
      }
    }

    const response = await api.post('/trainings', training)

    if (response) {
      toast.add({
        severity: 'success',
        summary: 'Erfolg',
        detail: 'Training wurde gespeichert',
        life: 3000
      });

      navigateTo('/trainings')
    }
  } catch (error) {
    console.error('Fehler beim Speichern:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Training konnte nicht gespeichert werden',
      life: 3000
    });
  }
};

// Funktion für das Abschließen eines Trainings
const completeTraining = async (trainingId) => {
  try {
    // Hole das Training mit allen benötigten Daten
    const trainingResponse = await api.get(`/trainings/${trainingId}?populate[exercises][populate]=*&populate[players][populate]=*`);
    const training = trainingResponse.data;

    if (!training) {
      throw new Error('Training nicht gefunden');
    }

    // Aktualisiere den Status auf 'completed'
    await api.put(`/trainings/${trainingId}`, {
      data: {
        training_status: 'completed'
      }
    });

    // Aktualisiere die Spielerfortschritte
    await updatePlayerProgress({
      exercises: training.attributes.exercises.data,
      players: training.attributes.players.data.map(player => player.id)
    });

    toast.add({
      severity: 'success',
      summary: 'Erfolg',
      detail: 'Training wurde abgeschlossen und Fortschritte aktualisiert',
      life: 3000
    });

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

const descriptionDialog = ref({
  visible: false,
  exercise: null
})

const showDescription = (exercise) => {
  descriptionDialog.value = {
    visible: true,
    exercise
  }
}

const toast = useToast();
</script>

<style scoped>
.wizard-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1.5rem;
  color: var(--surface-0);
  min-height: calc(100vh - 80px);
}

.wizard-title {
  color: var(--primary-color);
  font-size: 1.75rem;
  font-weight: 600;
  margin-bottom: 2rem;
}

/* Steps Styling */
:deep(.p-steps) {
  background: var(--surface-0);
  margin-bottom: 2rem;
}

:deep(.p-steps .p-steps-item .p-menuitem-link) {
  background: var(--surface-0);
}

:deep(.p-steps .p-steps-item.p-highlight .p-steps-number) {
  background: var(--primary-color);
  color: var(--surface-0);
}

/* Content Layout */


.step-content {
  background: var(--surface-card);
  border-radius: var(--border-radius);
  padding: 1.5rem;
  margin-bottom: 2rem;
  border: 1px solid var(--surface-border);
}


.exercises-selection {
  display: flex;
  gap: 2rem;
}

.available-exercises {
  flex: 2;
}

.selected-exercises {
  flex: 1;
  background: var(--surface-section);
  border-radius: var(--border-radius);
  padding: 1rem;
  min-height: 400px;
  border: 1px solid var(--surface-border);
  position: sticky;
  top: 1rem;
  max-height: calc(100vh - 2rem);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.exercises-grid {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  margin-top: 0.5rem;
}

/* Exercise Card Styling */
.exercise-select-card {
  background: var(--surface-800);
  padding: 0.35rem 0.5rem;
  cursor: pointer;
  transition: all 0.2s;
  border: 1px solid var(--surface-600);
  border-radius: var(--border-radius);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.exercise-select-card:hover {
  background: var(--surface-700);
  border-color: var(--primary-400);
  transform: translateX(4px);
}

.card-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex: 1;
  padding: 0.15rem;
}

.title-container {
  display: flex;
  align-items: center;
  min-width: 180px;
}

.card-title {
  font-weight: 500;
  color: var(--surface-0);
  font-size: 0.9rem;
}

.card-tags {
  display: flex;
  gap: 0.25rem;
  flex-wrap: wrap;
  flex: 1;
}

.time-badge {
  background: var(--primary-600);
  color: var(--surface-0);
  padding: 0.1rem 0.25rem;
  border-radius: 0.5rem;
  font-size: 0.8rem;
  white-space: nowrap;
  font-weight: 500;
  min-width: 55px;
  text-align: center;
}

.category-tag, .focus-tag {
  padding: 0.1rem 0.25rem;
  border-radius: 0.5rem;
  font-size: 0.75rem;
  white-space: nowrap;
}

.category-tag {
  background: var(--surface-600);
  color: var(--surface-0);
  border: 1px solid var(--surface-500);
}

.focus-tag {
  background: var(--primary-900);
  color: var(--primary-200);
  border: 1px solid var(--primary-400);
}

.info-icon {
  color: var(--surface-0);
  cursor: pointer;
  font-size: 0.85rem;
  transition: all 0.2s;
  opacity: 0.7;
  padding: 0.15rem;
  border-radius: 50%;
  background: var(--primary-600);
  width: 18px;
  height: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--primary-400);
  flex-shrink: 0;
  margin-left: 0.25rem;
}

.info-icon:hover {
  opacity: 1;
  background: var(--primary-500);
  border-color: var(--primary-300);
}

/* Selected Exercises Styling */
.selected-exercises h3 {
  color: var(--surface-0);
  font-size: 1.2rem;
  margin: 0;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--surface-700);
  position: sticky;
  top: 0;
  background: var(--surface-section);
  z-index: 1;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.next-button {
  align-self: flex-end;
  margin: 0.5rem 0;
}

.time-info {
  font-size: 0.9rem;
  color: var(--surface-200);
  white-space: nowrap;
}

.time-info small {
  opacity: 0.8;
}

.time-warning small {
  color: var(--yellow-200);
}

.empty-selection {
  color: var(--surface-200);
  text-align: center;
  padding: 2rem;
  font-style: italic;
}

.selected-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  flex: 1;
  overflow-y: auto;
  min-height: 100px;
  margin: 0.5rem 0;
}

.selected-exercise {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: var(--surface-700);
  padding: 0.75rem;
  border-radius: var(--border-radius);
  gap: 1rem;
  border: 1px solid var(--surface-600);
  color: var(--surface-0);
}

.exercise-info {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex: 1;
  color: var(--surface-0);
}

.exercise-number {
  background: var(--primary-color);
  color: var(--primary-color-text);
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9rem;
  font-weight: 600;
}

.handle {
  cursor: move;
  color: var(--surface-200);
}

/* Form Styling */
.training-form {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.form-group label {
  color: var(--surface-0);
  font-weight: 500;
}

:deep(.p-inputtext),
:deep(.p-calendar),
:deep(.p-textarea) {
  background: var(--surface-overlay) !important;
  border: 1px solid var(--surface-border) !important;
  color: var(--text-color) !important;
}

:deep(.p-inputtext:enabled:focus) {
  border-color: var(--primary-color) !important;
  box-shadow: 0 0 0 1px var(--primary-color) !important;
}

:deep(.p-calendar .p-datepicker) {
  background: var(--surface-800);
  border-color: var(--surface-700);
}

/* Navigation */
.wizard-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  margin-top: 2rem;
}

/* Filter Panel Overrides */
:deep(.p-panel) {
  background: var(--surface-800);
  border: 1px solid var(--surface-600);
  margin-bottom: 1rem;
}

:deep(.p-panel .p-panel-header) {
  background: var(--surface-900);
  color: var(--surface-0);
  border-bottom: 1px solid var(--surface-600);
  padding: 1rem;
}

:deep(.p-panel .p-panel-content) {
  background: var(--surface-800);
  color: var(--surface-0);
  padding: 1rem;
}

/* MultiSelect Styling */
:deep(.p-multiselect) {
  background: var(--surface-900);
  border: 1px solid var(--surface-600);
}

:deep(.p-multiselect:not(.p-disabled):hover) {
  border-color: var(--primary-400);
}

:deep(.p-multiselect.p-focus) {
  border-color: var(--primary-color);
  box-shadow: 0 0 0 1px var(--primary-color);
}

:deep(.p-multiselect-label) {
  color: var(--surface-0);
}

:deep(.p-multiselect-trigger) {
  color: var(--surface-0);
}

/* MultiSelect Panel/Dropdown */
:deep(.p-multiselect-panel) {
  background: var(--surface-800);
  border: 1px solid var(--surface-600);
}

:deep(.p-multiselect-items) {
  padding: 0.5rem 0;
}

:deep(.p-multiselect-item) {
  color: var(--surface-0);
  padding: 0.75rem 1rem;
}

:deep(.p-multiselect-item:hover) {
  background: var(--surface-700);
}

:deep(.p-multiselect-item.p-highlight) {
  background: var(--primary-700);
  color: var(--surface-0);
}

/* Filter Labels */
:deep(.filter-section label) {
  color: var(--surface-0);
  font-weight: 500;
  margin-bottom: 0.5rem;
  display: block;
}

/* Filter Groups */
:deep(.filter-group) {
  margin-bottom: 1rem;
}

/* Selected Items */
:deep(.p-multiselect-token) {
  background: var(--primary-700);
  color: var(--surface-0);
}

:deep(.p-multiselect-token-icon) {
  color: var(--surface-0);
}

/* Empty Message */
:deep(.p-multiselect-empty-message) {
  color: var(--surface-200);
  padding: 0.75rem 1rem;
}

/* Header der Filter */
:deep(.p-panel-header-icon) {
  color: white;
}

:deep(.p-panel-header-icon:hover) {
  background: var(--surface-700);
  color: var(--primary-400);
}

/* Responsive */
@media (max-width: 768px) {
  .exercises-selection {
    flex-direction: column;
  }

  .selected-exercises {
    min-height: 200px;
  }

  .wizard-actions {
    flex-direction: column;
  }

  .wizard-actions .p-button {
    width: 100%;
  }
}

.title-container {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.info-icon {
  color: var(--surface-0);
  cursor: pointer;
  font-size: 1.1rem;
  transition: all 0.2s;
  opacity: 1;
  padding: 0.3rem;
  border-radius: 50%;
  background: var(--primary-600);
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--primary-400);
}

.info-icon:hover {
  background: var(--primary-500);
  border-color: var(--primary-300);
  color: var(--surface-0);
}

:deep(.description-dialog) {
  max-width: 500px;
}

:deep(.description-dialog .p-dialog-header) {
  background: var(--surface-800);
  color: var(--surface-0);
  border-bottom: 1px solid var(--surface-600);
}

:deep(.description-dialog .p-dialog-content) {
  background: var(--surface-800);
  color: var(--surface-0);
  padding: 1.5rem;
}

.dialog-content {
  color: white;
  white-space: pre-line;
  line-height: 1.6;
}

:deep(.dialog-content p) {
  color: var(--surface-0);
  margin-bottom: 1rem;
}

:deep(.dialog-content ul, .dialog-content ol) {
  color: var(--surface-0);
  margin: 1rem 0;
  padding-left: 1.5rem;
}

:deep(.dialog-content li) {
  color: var(--surface-0);
  margin-bottom: 0.5rem;
}

.time-warning {
  color: var(--red-400);
}

/* Filter Layout */
:deep(.filter-section) {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
}

:deep(.p-multiselect) {
  display: flex;
  align-items: center;
  min-height: 40px;
}

:deep(.filter-group) {
  margin-bottom: 0;
}

:deep(.filter-group label) {
  margin-bottom: 0.25rem;
}

:deep(.p-multiselect-label-container) {
  flex: 1;
}

:deep(.p-multiselect-items-wrapper) {
  max-height: 200px !important;
}

:deep(.p-multiselect-item) {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

:deep(.p-checkbox) {
  margin-right: 0.5rem;
  display: flex;
  align-items: center;
}

:deep(.p-checkbox .p-checkbox-box) {
  display: flex;
  align-items: center;
  justify-content: center;
}

:deep(.p-checkbox .p-checkbox-input) {
  display: none;
}

:deep(.p-multiselect-label) {
  display: flex;
  align-items: center;
}

/* Responsive */
@media (max-width: 768px) {
  :deep(.filter-section) {
    grid-template-columns: 1fr;
  }
}

.exercise-details {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.exercise-name {
  color: var(--surface-0);
}

.exercise-time {
  background: var(--primary-600);
  color: var(--surface-0);
  padding: 0.25rem 0.75rem;
  border-radius: 1rem;
  font-size: 0.875rem;
  white-space: nowrap;
  font-weight: 500;
}

/* Optional: Hover-Effekt für bessere Konsistenz */
.selected-exercise:hover .exercise-time {
  background: var(--primary-500);
}

/* Filter Panel Styles */
:deep(.p-panel) {
  margin-bottom: 2rem;
  background: rgb(255, 255, 255, 0.1);
  border-radius: var(--border-radius);
}

:deep(.p-panel .p-panel-header) {
  background: transparent;
  border: none;
  color: var(--surface-0);
  padding: 1rem;
}

:deep(.p-panel-header-text) {
  color: var(--surface-0);
}

:deep(.filter-title) {
  color: var(--surface-0);
  font-size: 1rem;
  font-weight: 500;
  margin-bottom: 1rem;
}

:deep(.filter-label) {
  color: var(--surface-0);
  cursor: pointer;
}

:deep(.p-checkbox-label) {
  color: var(--surface-0) !important;
}

/* MultiSelect Anpassungen falls verwendet */
:deep(.p-multiselect-label),
:deep(.p-multiselect-trigger),
:deep(.p-multiselect-item) {
  color: var(--surface-0);
}

/* Filter Panel Styles */
:deep(.p-panel) { 
  margin-bottom: 2rem;
  background: rgb(255, 255, 255, 0.1);
  border-radius: var(--border-radius);
}

:deep(.p-panel .p-panel-header) {
  background: transparent;
  border: none;
  color: white;
  padding: 1rem;
}

:deep(.p-panel .p-panel-content) {
  background: transparent;
  border: none;
  padding: 0 1rem 1rem 1rem;
}

:deep(.p-panel-icons) {
  color: white;
}

.exercise-filters {
  width: 100%;
}

/* Filter Section Layout */
:deep(.filter-section) {
  display: flex;
  gap: 2rem;
  justify-content: space-between;
}

:deep(.filter-group) {
  flex: 1;
  min-width: 200px;
}

:deep(.filter-title) {
  color: var(--surface-0);
  font-size: 1rem;
  font-weight: 500;
  margin-bottom: 1rem;
}

:deep(.filter-options) {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

:deep(.filter-option) {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

:deep(.filter-label) {
  color: var(--surface-0);
  cursor: pointer;
}

/* Checkbox Styling */
:deep(.p-checkbox) {
  width: 1.25rem;
  height: 1.25rem;
}

:deep(.p-checkbox .p-checkbox-box) {
  background: var(--surface-900);
  border: 1px solid var(--surface-400);
}

:deep(.p-checkbox .p-checkbox-box.p-highlight) {
  background: var(--primary-500);
  border-color: var(--primary-500);
}

/* Responsive */
@media (max-width: 768px) {
  :deep(.filter-section) {
    flex-direction: column;
    gap: 1.5rem;
  }
  
  :deep(.filter-group) {
    min-width: 100%;
  }
}

/* Filter Panel Styles */
:deep(.filter-section) {
  color: var(--surface-0);  /* Basis-Textfarbe auf Weiß */
}

:deep(.filter-group h3) {
  color: white;  /* Weiße Überschriften */
  font-weight: 700;
}

:deep(.filter-option label) {
  color: white !important;  /* Weiße Labels mit höherer Spezifität */
}

:deep(.p-panel-header-text) {
  color: var(--surface-0);  /* Weißer Panel-Header-Text */
}

:deep(.p-checkbox-label) {
  color: var(--surface-0) !important;  /* Weiße Checkbox-Labels */
}

/* Falls MultiSelect verwendet wird */
:deep(.p-multiselect-label),
:deep(.p-multiselect-trigger),
:deep(.p-multiselect-item) {
  color: var(--surface-0);
}

.navigation-buttons {
  display: none;
}
</style>