<template>
  <div class="edit-container">
    <Card>
      <template #title>
        <h2>Training bearbeiten: {{ training?.Name || 'Lädt...' }}</h2>
      </template>

      <template #content>
        <div v-if="loading" class="loading-state">
          <i class="pi pi-spin pi-spinner" style="font-size: 2rem"></i>
          <span>Lädt Training...</span>
        </div>

        <div v-else>
          <!-- Übungen Auswahl -->
          <div class="exercises-section">
            <h3>Übungen</h3>
            
            <!-- Verfügbare Übungen -->
            <Panel header="Verfügbare Übungen" toggleable>
              <div class="available-exercises">
                <div v-for="exercise in availableExercises"
                     :key="exercise.id"
                     class="exercise-card"
                     @click="addExercise(exercise)">
                  <div class="exercise-header">
                    <span class="exercise-title">{{ exercise.Name }}</span>
                    <span v-if="exercise.Minutes" class="duration-badge">
                      {{ exercise.Minutes }} Min
                    </span>
                  </div>
                  <div v-if="exercise.categories?.length" class="categories">
                    <span v-for="category in exercise.categories"
                          :key="category.id"
                          class="category-badge">
                      {{ category.Name }}
                    </span>
                  </div>
                </div>
              </div>
            </Panel>

            <!-- Ausgewählte Übungen -->
            <div class="selected-exercises">
              <h4>Ausgewählte Übungen ({{ totalDuration }} Min)</h4>
              <div class="selected-list">
                <div v-for="exercise in selectedExercises"
                     :key="exercise.id"
                     class="selected-exercise-card">
                  <div class="exercise-header">
                    <span class="exercise-title">{{ exercise.Name }}</span>
                    <span v-if="exercise.Minutes" class="duration-badge">
                      {{ exercise.Minutes }} Min
                    </span>
                  </div>
                  <Button
                      icon="pi pi-trash"
                      class="p-button-danger p-button-sm"
                      @click="removeExercise(exercise)"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>

      <template #footer>
        <div class="footer-actions">
          <Button
              label="Abbrechen"
              icon="pi pi-times"
              @click="navigateBack"
              class="p-button-secondary"
          />
          <Button
              label="Speichern"
              icon="pi pi-check"
              @click="saveChanges"
              :disabled="!hasChanges"
              class="p-button-success"
          />
        </div>
      </template>
    </Card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useToast } from 'primevue/usetoast'
import { api } from '~/services/api'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const documentId = route.params.documentId

const loading = ref(true)
const training = ref(null)
const availableExercises = ref([])
const selectedExercises = ref([])
const originalExercises = ref([])

// Training laden
const loadTraining = async () => {
  try {
    const response = await api.get(
      `/trainings/${documentId}?populate[exercises][populate][0]=Steps&populate[exercises][populate][1]=Steps.Image&populate[exercises][populate][2]=categories&populate[exercises][populate][3]=focusareas`
    )
    training.value = response.data
    selectedExercises.value = response.data.exercises || []
    originalExercises.value = [...(response.data.exercises || [])]
  } catch (error) {
    console.error('Error loading training:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Training konnte nicht geladen werden',
      life: 3000
    })
  }
}

// Verfügbare Übungen laden
const loadExercises = async () => {
  try {
    const response = await api.get('/exercises?populate=*')
    availableExercises.value = response.data.filter(exercise => 
      !selectedExercises.value.some(selected => selected.id === exercise.id)
    )
  } catch (error) {
    console.error('Error loading exercises:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Übungen konnten nicht geladen werden',
      life: 3000
    })
  } finally {
    loading.value = false
  }
}

// Initial laden
onMounted(async () => {
  await loadTraining()
  await loadExercises()
})

// Übung hinzufügen
const addExercise = (exercise) => {
  selectedExercises.value.push(exercise)
  availableExercises.value = availableExercises.value.filter(ex => ex.id !== exercise.id)
}

// Übung entfernen
const removeExercise = (exercise) => {
  selectedExercises.value = selectedExercises.value.filter(ex => ex.id !== exercise.id)
  availableExercises.value.push(exercise)
}

// Gesamtdauer berechnen
const totalDuration = computed(() => {
  return selectedExercises.value.reduce((total, exercise) => total + (exercise.Minutes || 0), 0)
})

// Prüfen ob es Änderungen gibt
const hasChanges = computed(() => {
  const originalIds = new Set(originalExercises.value.map(ex => ex.id))
  const currentIds = new Set(selectedExercises.value.map(ex => ex.id))
  
  if (originalIds.size !== currentIds.size) return true
  
  for (const id of originalIds) {
    if (!currentIds.has(id)) return true
  }
  
  return false
})

// Änderungen speichern
const saveChanges = async () => {
  try {
    const response = await api.put(`/trainings/${documentId}`, {
      data: {
        exercises: {
          connect: selectedExercises.value.map(ex => ex.id)
        }
      }
    })

    if (response) {
      toast.add({
        severity: 'success',
        summary: 'Gespeichert',
        detail: 'Die Änderungen wurden erfolgreich gespeichert',
        life: 3000
      })
      navigateBack()
    }
  } catch (error) {
    console.error('Error saving changes:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Änderungen konnten nicht gespeichert werden',
      life: 3000
    })
  }
}

// Zurück zur Detailansicht
const navigateBack = () => {
  router.push(`/trainings/details/${documentId}`)
}
</script>

<style scoped>
.edit-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1rem;
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 2rem;
}

.exercises-section {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.available-exercises {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 1rem;
  margin-top: 1rem;
}

.exercise-card {
  background: var(--surface-ground);
  border-radius: var(--border-radius);
  padding: 1rem;
  cursor: pointer;
  transition: all 0.2s;
  border: 1px solid var(--surface-border);
}

.exercise-card:hover {
  background: var(--surface-hover);
  transform: translateY(-2px);
}

.selected-exercise-card {
  background: var(--surface-ground);
  border-radius: var(--border-radius);
  padding: 1rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
  border: 1px solid var(--surface-border);
}

.exercise-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
}

.exercise-title {
  font-weight: 600;
  color: var(--text-color);
}

.duration-badge {
  background: var(--primary-color);
  color: var(--primary-color-text);
  padding: 0.25rem 0.5rem;
  border-radius: 1rem;
  font-size: 0.875rem;
}

.categories {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.category-badge {
  background: var(--surface-200);
  color: var(--text-color);
  padding: 0.25rem 0.5rem;
  border-radius: 1rem;
  font-size: 0.875rem;
}

.footer-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
}

.selected-exercises {
  margin-top: 1rem;
}

.selected-list {
  margin-top: 1rem;
}
</style> 