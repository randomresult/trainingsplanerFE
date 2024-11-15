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
                <span class="card-title">{{ exercise.Name }}</span>
                <span v-if="exercise.Minutes" class="time-badge">
        {{ exercise.Minutes }} Min
      </span>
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
            </div>
          </div>
        </div>

        <div class="selected-exercises">
          <h3>
            Ausgewählte Übungen
            <span class="time-info" :class="{ 'time-warning': totalTime > 120 }">
     ({{ totalTime }} / 120 Min)
   </span>
          </h3>

          <div v-if="selectedExercises.length === 0" class="empty-selection">
            Klicke auf Übungen um sie hinzuzufügen
          </div>

          <draggable
              v-model="selectedExercises"
              class="selected-list"
              item-key="id"
              handle=".handle"
          >
            <template #item="{ element: exercise, index }">
              <div class="selected-exercise">
                <div class="exercise-info">
                  <i class="pi pi-bars handle"></i>
                  <span class="exercise-number">{{ index + 1 }}</span>
                  <div class="exercise-details">
                    <span class="exercise-name">{{ exercise.Name }}</span>
                    <span class="exercise-time">{{ exercise.Minutes }} Min</span>
                  </div>
                </div>
                <Button
                    icon="pi pi-times"
                    class="p-button-rounded p-button-text p-button-danger"
                    @click="removeExercise(exercise.id)"
                    aria-label="Entfernen"
                />
              </div>
            </template>
          </draggable>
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
          v-if="currentStep === 0"
          label="Weiter"
          @click="currentStep++"
          :disabled="!canProceed"
      />
      <Button
          v-else
          label="Speichern"
          @click="saveTraining"
          :disabled="!canSave"
      />
    </div>
  </div>
</template>

<script setup>
import Textarea from 'primevue/textarea'
import draggable from 'vuedraggable'
import { ref, computed } from 'vue'
import Steps from 'primevue/steps'
import Button from 'primevue/button'
import Panel from 'primevue/panel'
import FilterSection from '~/components/filters/FilterSection.vue'
import InputText from 'primevue/inputtext'
import Calendar from 'primevue/calendar'

// Wizard Steps
const steps = [
  { label: 'Übungen auswählen' },
  { label: 'Details' }
]
const currentStep = ref(0)

// Übungen
const selectedExercises = ref([])
const activeFilters = ref({
  categories: [],
  focusAreas: [],
  levels: []
})

// Lade verfügbare Übungen
const { data: exercisesData } = await useFetch(
    'https://trainingsplaner-strapi.onrender.com/api/exercises?populate[categories][populate]=*&populate[focusareas][populate]=*'
)
const trainingDetails = ref({
  name: '',
  date: new Date(),
  description: ''
})
// Gefilterte Übungen

const filteredExercises = computed(() => {
  if (!exercisesData.value?.data) return []

  let filtered = exercisesData.value.data.filter(exercise => !exercise.deleted)

  const hasActiveFilters =
      activeFilters.value.categories.length > 0 ||
      activeFilters.value.focusAreas.length > 0 ||
      activeFilters.value.levels.length > 0

  if (hasActiveFilters) {
    filtered = filtered.filter(exercise => {
      if (activeFilters.value.categories.length && exercise.categories?.length) {
        const match = exercise.categories.some(cat =>
            activeFilters.value.categories.includes(cat.id))
        if (match) return true
      }

      if (activeFilters.value.focusAreas.length && exercise.focusareas?.length) {
        const match = exercise.focusareas.some(focus =>
            activeFilters.value.focusAreas.includes(focus.id))
        if (match) return true
      }

      if (activeFilters.value.levels.length && exercise.playerlevels?.length) {
        const match = exercise.playerlevels.some(level =>
            activeFilters.value.levels.includes(level.id))
        if (match) return true
      }

      return false
    })
  }

  return filtered
})

// Berechnete Gesamtzeit
const totalTime = computed(() => {
  return selectedExercises.value.reduce((total, exercise) =>
      total + (exercise.Minutes || 0), 0
  )
})

// Validierung
const canProceed = computed(() => {
  return selectedExercises.value.length > 0 && totalTime.value <= 120
})

const canSave = computed(() => {
  return trainingDetails.value.name &&
      trainingDetails.value.date &&
      selectedExercises.value.length > 0
})

// Event Handler
const handleFilterChange = (filters) => {
  activeFilters.value = {
    categories: filters.categories.map(id => Number(id)) || [],
    focusAreas: filters.focusAreas.map(id => Number(id)) || [],
    levels: filters.levels.map(id => Number(id)) || []
  }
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

const saveTraining = async () => {
  try {
    const training = {
      data: {
        Name: trainingDetails.value.name,
        Date: trainingDetails.value.date,
        Description: trainingDetails.value.description,
        exercises: selectedExercises.value.map(ex => ex.documentId),
        training_status: 'draft'
      }
    }

    const response = await useFetch('https://trainingsplaner-strapi.onrender.com/api/trainings', {
      method: 'POST',
      body: training
    })

    if (response) {
      // Erfolgsmeldung
      navigateTo('/trainings')
    }
  } catch (error) {
    console.error('Fehler beim Speichern:', error)
    // Fehlermeldung anzeigen
  }
}
</script>

<style scoped>


.wizard-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1.5rem;
  color: var(--surface-0);
  min-height: calc(100vh - 80px); /* Abzüglich Header-Höhe */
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
  background: var(--surface-900);
  border-radius: var(--border-radius);
  padding: 1.5rem;
  margin-bottom: 2rem;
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
  background: var(--surface-900);
  border-radius: var(--border-radius);
  padding: 1rem;
  min-height: 400px;
}

.exercises-grid {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  margin-top: 1rem;
}

/* Exercise Card Styling */
.exercise-select-card {
  background: var(--surface-800);
  border-radius: var(--border-radius);
  padding: 1rem;
  cursor: pointer;
  transition: all 0.2s;
  border: 1px solid var(--surface-600);
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.exercise-select-card:hover {
  background: var(--surface-700);
  border-color: var(--primary-color);
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
}

.card-title {
  font-weight: 600;
  color: var(--surface-0);
  font-size: 1.1rem;
}

.time-badge {
  background: var(--primary-color);
  color: var(--surface-0);
  padding: 0.25rem 0.75rem;
  border-radius: 1rem;
  font-size: 0.875rem;
  white-space: nowrap;
}

.card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.category-tag, .focus-tag {
  padding: 0.25rem 0.75rem;
  border-radius: 1rem;
  font-size: 0.75rem;
  white-space: nowrap;
}

.category-tag {
  background: var(--surface-600);
  color: var(--surface-0);
}

.focus-tag {
  background: var(--surface-700);
  color: var(--primary-200);
  border: 1px solid var(--primary-300);
}

/* Selected Exercises Styling */
.selected-exercises h3 {
  color: var(--surface-0);
  font-size: 1.2rem;
  margin: 0 0 1rem 0;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--surface-700);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.time-info {
  font-size: 0.9rem;
  color: var(--surface-400);
}

.empty-selection {
  color: var(--surface-400);
  text-align: center;
  padding: 2rem;
  font-style: italic;
}

.selected-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.selected-exercise {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: var(--surface-800);
  padding: 0.75rem;
  border-radius: var(--border-radius);
  gap: 1rem;
}

.exercise-info {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex: 1;
}

.exercise-number {
  background: var(--primary-color);
  color: var(--surface-0);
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
  color: var(--surface-400);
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
  background: var(--surface-900) !important;
  border-color: var(--surface-700) !important;
  color: var(--surface-0) !important;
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
  margin-bottom: 1rem;
}

:deep(.p-panel .p-panel-header) {
  background: var(--surface-900);
  color: var(--surface-0);
  border-color: var(--surface-700);
}

:deep(.p-panel .p-panel-content) {
  background: var(--surface-800);
  border-color: var(--surface-700);
  padding: 1rem;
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
</style>