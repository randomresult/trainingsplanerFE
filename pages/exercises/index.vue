<template>
  <div class="exercises-container">
    <ConfirmDialog />
    
    <!-- Header mit Titel und Aktions-Buttons -->
    <div class="page-header">
      <h1 class="header-title">
        Übungen {{ filteredExercises?.length ? `(${filteredExercises.length})` : '' }}
      </h1>
      <div class="header-actions">
        <Button
            icon="pi pi-plus"
            class="p-button-rounded p-button-primary create-button"
            @click="navigateToCreate"
            aria-label="Übung erstellen"
        />
      </div>
    </div>

    <!-- Suchleiste -->
    <div class="search-container">
      <span class="p-input-icon-left w-full">
        <i class="pi pi-search" />
        <InputText
          v-model="searchQuery"
          placeholder="Übungen durchsuchen..."
          class="w-full"
        />
      </span>
    </div>

    <!-- Filter Panel -->
    <Panel header="Filter" :toggleable="true" :collapsed="true" class="filter-panel">
      <FilterSection
          @filter-change="handleFilterChange"
          class="exercise-filters"
      />
    </Panel>

    <!-- Loading State -->
    <div v-if="pending" class="loading-state">
      <ProgressSpinner />
      <span>Lädt Übungen...</span>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="error-state">
      <i class="pi pi-exclamation-triangle"></i>
      <span>Fehler beim Laden der Übungen: {{ error }}</span>
    </div>

    <!-- Exercises Grid -->
    <div v-else-if="filteredExercises?.length" class="exercises-grid">
      <Card v-for="exercise in filteredExercises"
            :key="exercise.id"
            class="exercise-card">
        <template #header>
          <div class="card-header">
            <h3 class="card-title">{{ exercise.Name || 'Ohne Titel' }}</h3>
            <span v-if="exercise.Minutes" class="duration-badge">
             <i class="pi pi-clock"></i>
             {{ exercise.Minutes }} Min
           </span>
          </div>
        </template>

        <template #content>
          <div class="exercise-content">
            <!-- Exercise Description -->
            <div v-if="exercise.Description" class="exercise-description">
              <p v-html="truncateDescription(exercise.Description, 200)"></p>
            </div>

            <!-- Categories -->
            <div v-if="exercise.categories?.length" class="categories-section">
              <div class="categories-list">
               <span v-for="category in exercise.categories"
                     :key="category.id"
                     class="category-badge">
                 {{ category.Name }}
               </span>
              </div>
            </div>

            <!-- Focus Areas -->
            <div v-if="exercise.focusareas?.length" class="focus-areas">
              <div class="focus-badges">
               <span v-for="focus in exercise.focusareas"
                     :key="focus.id"
                     class="focus-badge">
                 {{ focus.Name }}
               </span>
              </div>
            </div>
          </div>
        </template>

        <template #footer>
          <div class="card-actions">
            <Button
                icon="pi pi-list"
                class="p-button-primary"
                aria-label="Übung Details"
                @click="navigateToDetails(exercise.documentId)"
            />
            <Button
                icon="pi pi-pencil"
                class="p-button-secondary"
                aria-label="Übung bearbeiten"
                @click="navigateToEdit(exercise.documentId)"
            />
            <Button
                icon="pi pi-copy"
                class="p-button-secondary"
                aria-label="Übung kopieren"
                @click="copyExercise(exercise.documentId)"
            />
            <Button
                icon="pi pi-trash"
                class="p-button-danger"
                aria-label="Übung löschen"
                @click="deleteExercise(exercise.documentId)"
            />
          </div>
        </template>
      </Card>
    </div>

    <!-- No Data State -->
    <div v-else class="no-data-state">
      <i class="pi pi-info-circle"></i>
      <span>Keine Übungen verfügbar</span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import Card from 'primevue/card'
import Button from 'primevue/button'
import Panel from 'primevue/panel'
import ProgressSpinner from 'primevue/progressspinner'
import FilterSection from '~/components/filters/FilterSection.vue'
import ExerciseForm from '~/components/exercises/ExerciseForm.vue'
import InputText from 'primevue/inputtext'
import { useConfirm } from "primevue/useconfirm"
import ConfirmDialog from 'primevue/confirmdialog'

const confirm = useConfirm()

// Daten laden
const { data: exercisesData, pending, error } = await useFetch(
    'https://trainingsplaner-strapi.onrender.com/api/exercises?populate[categories][populate]=*&populate[focusareas][populate]=*'
)

// Filter State
const activeFilters = ref({
  categories: [],
  focusAreas: [],
  levels: []
})

// Basis Exercises computed
const exercises = computed(() => {
  if (!exercisesData.value?.data) return []
  return exercisesData.value.data
    .filter(exercise => !exercise.deleted)
    .map(exercise => ({
      ...exercise,
      categories: exercise.categories || [],
      focusareas: exercise.focusareas || []
    }))
})

// Gefilterte Exercises
const filteredExercises = computed(() => {
  let filtered = exercises.value

  // Suche
  if (searchQuery.value.trim()) {
    const query = searchQuery.value.toLowerCase()
    filtered = filtered.filter(exercise => 
      exercise.Name?.toLowerCase().includes(query) ||
      exercise.Description?.toLowerCase().includes(query)
    )
  }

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

// Filter Change Handler
const handleFilterChange = (filters) => {
  console.log('Filter Changed:', filters)
  activeFilters.value = {
    categories: filters.categories.map(id => Number(id)) || [],
    focusAreas: filters.focusAreas.map(id => Number(id)) || [],
    levels: filters.levels.map(id => Number(id)) || []
  }
}

// Helpers
const truncateDescription = (description, length) => {
  if (!description) return ''
  const strippedText = description.replace(/<[^>]*>/g, '')
  if (strippedText.length <= length) return strippedText
  return strippedText.slice(0, length) + '...'
}

// Navigation
const navigateToCreate = () => navigateTo('/exercises/create')
const navigateToDetails = (documentId) => navigateTo(`/exercises/details/${documentId}`)
const navigateToEdit = (documentId) => navigateTo(`/exercises/edit/${documentId}`)
const copyExercise = (documentId) => navigateTo(`/exercises/create?template=${documentId}`)

const searchQuery = ref('')

const deleteExercise = async (exerciseId) => {
  confirm.require({
    message: 'Möchten Sie diese Übung wirklich löschen?',
    header: 'Übung löschen',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Ja, löschen',
    rejectLabel: 'Abbrechen',
    accept: async () => {
      try {
        console.log('Starte Löschvorgang für ID:', exerciseId)
        const response = await useFetch(`https://trainingsplaner-strapi.onrender.com/api/exercises/${exerciseId}`, {
          method: 'PUT',
          body: JSON.stringify({
            data: {
              deleted: true
            }
          }),
          headers: {
            'Content-Type': 'application/json'
          }
        })
        
        if (response.error.value) {
          console.error('Fehler beim Löschen:', response.error.value)
          return
        }
        
        console.log('Löschvorgang erfolgreich:', response)
        await refreshNuxtData()
      } catch (error) {
        console.error('Fehler beim Löschen:', error)
      }
    }
  })
}
</script>

<style scoped>



.exercises-container {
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

.header-title {
  color: var(--primary-color);
  font-size: 1.75rem;
  font-weight: 600;
  margin: 0;
}

.create-button {
  width: 3rem;
  height: 3rem;
  transition: transform 0.2s;
}

.create-button:hover {
  transform: scale(1.1);
}

/* Filter Panel Styles */
.filter-panel {
  margin-bottom: 2rem;
  background: rgb(255, 255, 255, 0.1);
  border-radius: var(--border-radius);
}
.filter-section {
  display: flex;
  gap: 2rem;
  justify-content: space-between;
}

.filter-group {
  flex: 1;
  min-width: 200px;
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

.exercises-grid {
  display: grid;
  gap: 1.5rem;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
}

.exercise-card {
  transition: transform 0.2s;
}

.exercise-card:hover {
  transform: translateY(-2px);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  background: var(--surface-800);
}

.card-title {
  color: var(--surface-0);
  font-size: 1.25rem;
  margin: 0;
}

.duration-badge {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  background: var(--primary-color);
  color: var(--surface-0);
  padding: 0.25rem 0.75rem;
  border-radius: 1rem;
  font-size: 0.875rem;
}

.exercise-content {
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.exercise-description {
  color: var(--surface-200);
  font-size: 0.9rem;
  line-height: 1.5;
}

.categories-section,
.focus-areas {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.category-badge {
  padding: 0.25rem 0.75rem;
  background: var(--surface-200);
  color: var(--surface-900);
  border-radius: 1rem;
  font-size: 0.875rem;
}

.focus-badge {
  padding: 0.25rem 0.75rem;
  background: var(--blue-100);
  color: var(--blue-900);
  border-radius: 1rem;
  font-size: 0.875rem;
}

.card-actions {
  display: flex;
  gap: 0.5rem;
  justify-content: flex-end;
  padding: 1rem;
  background: var(--surface-800);
  border-top: 1px solid var(--surface-700);
}

.loading-state,
.error-state,
.no-data-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 2rem;
  color: var(--surface-200);
  text-align: center;
}

/* Responsive Styles */
@media (max-width: 640px) {
  .exercises-container {
    padding: 1rem;
  }

  .exercises-grid {
    grid-template-columns: 1fr;
  }

  .card-actions {
    flex-wrap: wrap;
    gap: 0.75rem;
  }

  :deep(.p-button) {
    flex: 1;
  }
}

.search-container {
  margin-bottom: 1rem;
}

:deep(.p-inputtext) {
  background: var(--surface-900);
  border: 1px solid var(--surface-700);
  color: var(--surface-0);
}

:deep(.p-inputtext:enabled:focus) {
  border-color: var(--primary-color);
  box-shadow: 0 0 0 1px var(--primary-color);
}
</style>