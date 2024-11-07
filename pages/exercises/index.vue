<template>
  <div class="exercises-container">
    <!-- Header mit Titel und Aktions-Buttons -->
    <div class="page-header">
      <h1 class="header-title">
        Übungen {{ exercises?.length ? `(${exercises.length})` : '' }}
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
    <div v-else-if="exercises?.length" class="exercises-grid">
      <Card v-for="exercise in exercises"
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

  <template>
    <ExerciseForm />
  </template>

</template>

<script setup>
import { ref, computed } from 'vue'
import Card from 'primevue/card'
import Button from 'primevue/button'
import ProgressSpinner from 'primevue/progressspinner'
import ExerciseForm from '~/components/exercises/ExerciseForm.vue'

// Daten laden mit Error und Loading Status
const { data: exercisesData, pending, error } = await useFetch(
    'https://trainingsplaner-strapi.onrender.com/api/exercises?populate[categories][populate]=*&populate[focusareas][populate]=*'
)

// Computed property für die Übungen mit Null-Check
const exercises = computed(() => {
  if (!exercisesData.value?.data) return []
  return exercisesData.value.data.map(exercise => ({
    ...exercise,
    categories: exercise.categories || [],
    focusareas: exercise.focusareas || []
  }))
})

// Beschreibung kürzen und HTML-Tags entfernen
const truncateDescription = (description, length) => {
  if (!description) return ''
  // HTML-Tags entfernen
  const strippedText = description.replace(/<[^>]*>/g, '')
  if (strippedText.length <= length) return strippedText
  return strippedText.slice(0, length) + '...'
}

// Navigation zur Create-Seite
const navigateToCreate = () => {
  navigateTo('/exercises/create')
}

// Navigation zur Detail-Seite
const navigateToDetails = (documentId) => {
  navigateTo(`/exercises/details/${documentId}`)
}

// Navigation zur Edit-Seite
const navigateToEdit = (documentId) => {
  navigateTo(`/exercises/edit/${documentId}`)
}

// Übung kopieren
const copyExercise = (documentId) => {
  navigateTo(`/exercises/create?template=${documentId}`)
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
</style>