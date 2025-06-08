<template>
  <div class="player-exercises-edit">
    <Card>
      <template #header>
        <div class="flex justify-between items-center p-md">
          <h3 class="text-lg font-semibold m-0">Individuelle Übungen bearbeiten</h3>
          <Button
            label="Zurück"
            icon="pi pi-arrow-left"
            class="p-button-secondary"
            @click="$emit('close')"
          />
        </div>
      </template>
      
      <template #content>
        <div v-if="loading" class="flex justify-center p-xl">
          <ProgressSpinner />
        </div>
        
        <div v-else class="form-content">
          <div class="form-field">
            <label for="exercises" class="field-label">Übungen auswählen</label>
            <MultiSelect 
              id="exercises" 
              v-model="selectedExercises" 
              :options="exercisesOptions" 
              optionLabel="Name" 
              :filter="true" 
              placeholder="Übungen auswählen" 
              display="chip" 
              class="w-full" 
            />
          </div>
          
          <div class="form-actions">
            <Button
              label="Speichern"
              icon="pi pi-check"
              class="p-button-primary"
              @click="saveExercises"
              :loading="saving"
            />
            <Button
              label="Abbrechen"
              icon="pi pi-times"
              class="p-button-secondary"
              @click="$emit('close')"
            />
          </div>
        </div>
      </template>
    </Card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import Card from 'primevue/card'
import Button from 'primevue/button'
import MultiSelect from 'primevue/multiselect'
import ProgressSpinner from 'primevue/progressspinner'
import { useToast } from 'primevue/usetoast'
import { api } from '~/services/api'

const props = defineProps({
  playerDocumentId: {
    type: String,
    required: true
  }
})

const emit = defineEmits(['close', 'saved'])

const toast = useToast()
const loading = ref(true)
const saving = ref(false)
const selectedExercises = ref([])
const exercisesOptions = ref([])

const loadData = async () => {
  loading.value = true
  try {
    // Parallel laden von Player und Exercises
    const [playerResponse, exercisesResponse] = await Promise.all([
      api.get(`/players/${props.playerDocumentId}?populate=individualExercises`),
      api.get('/exercises')
    ])
    
    // Exercises Options
    exercisesOptions.value = exercisesResponse.data.map(exercise => ({
      id: exercise.id,
      Name: exercise.Name,
      documentId: exercise.documentId
    }))
    
    // Bereits ausgewählte Exercises
    const playerExercises = playerResponse.data.individualExercises || []
    selectedExercises.value = playerExercises.map(exercise => ({
      id: exercise.id,
      Name: exercise.Name,
      documentId: exercise.documentId
    }))
    
  } catch (error) {
    console.error('Error loading data:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Fehler beim Laden der Daten',
      life: 3000
    })
  } finally {
    loading.value = false
  }
}

const saveExercises = async () => {
  saving.value = true
  try {
    const payload = {
      data: {
        individualExercises: selectedExercises.value.map(exercise => exercise.id)
      }
    }
    
    await api.put(`/players/${props.playerDocumentId}`, payload)
    
    toast.add({
      severity: 'success',
      summary: 'Erfolg',
      detail: 'Übungen erfolgreich gespeichert',
      life: 3000
    })
    
    emit('saved')
    emit('close')
    
  } catch (error) {
    console.error('Error saving exercises:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Fehler beim Speichern der Übungen',
      life: 3000
    })
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.player-exercises-edit {
  max-width: 600px;
  margin: 0 auto;
}

.form-content {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.form-field {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.field-label {
  font-weight: 600;
  color: var(--text-color);
}

.form-actions {
  display: flex;
  gap: 1rem;
  justify-content: flex-end;
  padding-top: 1rem;
  border-top: 1px solid var(--surface-border);
}

@media (max-width: 768px) {
  .form-actions {
    flex-direction: column;
  }
}
</style>