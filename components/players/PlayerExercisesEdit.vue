<template>
  <div class="player-exercises-edit">
    <Card>
      <template #header>
        <div class="header-content">
          <div class="header-info">
            <h3 class="header-title">Meine Übungen auswählen</h3>
            <p class="header-subtitle">Wähle deine persönlichen Trainingsübungen aus</p>
          </div>
          <div class="header-actions">
            <Button
              label="Speichern"
              icon="pi pi-check"
              class="p-button-success"
              @click="saveExercises"
              :loading="saving"
              :disabled="!hasChanges"
            />
            <Button
              label="Zurück"
              icon="pi pi-arrow-left"
              class="p-button-outlined"
              @click="$emit('close')"
            />
          </div>
        </div>
      </template>
      
      <template #content>
        <div v-if="loading" class="loading-state">
          <ProgressSpinner />
          <span>Lade Übungen...</span>
        </div>
        
        <div v-else class="exercises-manager">
          <!-- Search -->
          <div class="search-section">
            <InputText 
              v-model="searchQuery" 
              placeholder="Übungen durchsuchen..." 
              class="search-input"
              icon="pi pi-search"
            />
          </div>

          <!-- Two Column Layout -->
          <div class="columns-container">
            <!-- Available Exercises -->
            <div class="exercises-column available-column">
              <div class="column-header">
                <h4 class="column-title">
                  <i class="pi pi-list"></i>
                  Verfügbare Übungen ({{ filteredAvailableExercises.length }})
                </h4>
              </div>
              <div class="exercises-list">
                <div 
                  v-for="exercise in filteredAvailableExercises" 
                  :key="exercise.id"
                  class="exercise-item available"
                  @click="addExercise(exercise)"
                >
                  <div class="exercise-info">
                    <span class="exercise-name">{{ exercise.Name }}</span>
                    <span v-if="exercise.Minutes" class="exercise-duration">{{ exercise.Minutes }} Min</span>
                  </div>
                  <Button 
                    icon="pi pi-plus" 
                    class="p-button-rounded p-button-success p-button-sm add-btn"
                    @click.stop="addExercise(exercise)"
                  />
                </div>
                <div v-if="filteredAvailableExercises.length === 0" class="empty-state">
                  <i class="pi pi-search"></i>
                  <span>Keine Übungen gefunden</span>
                </div>
              </div>
            </div>

            <!-- Selected Exercises -->
            <div class="exercises-column selected-column">
              <div class="column-header">
                <h4 class="column-title">
                  <i class="pi pi-star-fill"></i>
                  Meine Übungen ({{ selectedExercises.length }})
                </h4>
                <Button 
                  v-if="selectedExercises.length > 0"
                  icon="pi pi-trash" 
                  label="Alle entfernen"
                  class="p-button-outlined p-button-danger p-button-sm"
                  @click="clearAllExercises"
                />
              </div>
              <div class="exercises-list">
                <div 
                  v-for="exercise in selectedExercises" 
                  :key="exercise.id"
                  class="exercise-item selected"
                >
                  <div class="exercise-info">
                    <span class="exercise-name">{{ exercise.Name }}</span>
                    <span v-if="exercise.Minutes" class="exercise-duration">{{ exercise.Minutes }} Min</span>
                  </div>
                  <Button 
                    icon="pi pi-times" 
                    class="p-button-rounded p-button-danger p-button-sm remove-btn"
                    @click="removeExercise(exercise)"
                  />
                </div>
                <div v-if="selectedExercises.length === 0" class="empty-state">
                  <i class="pi pi-info-circle"></i>
                  <span>Keine Übungen ausgewählt</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>
    </Card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import Card from 'primevue/card'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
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
const allExercises = ref([])
const originalSelectedIds = ref([])
const searchQuery = ref('')

// Computed properties
const availableExercises = computed(() => {
  return allExercises.value.filter(exercise => 
    !exercise.deleted && 
    !selectedExercises.value.some(selected => selected.id === exercise.id)
  )
})

const filteredAvailableExercises = computed(() => {
  if (!searchQuery.value) return availableExercises.value
  
  const query = searchQuery.value.toLowerCase()
  return availableExercises.value.filter(exercise => 
    exercise.Name?.toLowerCase().includes(query)
  )
})

const hasChanges = computed(() => {
  const currentIds = selectedExercises.value.map(ex => ex.id).sort()
  const originalIds = originalSelectedIds.value.sort()
  return JSON.stringify(currentIds) !== JSON.stringify(originalIds)
})

// Methods
const addExercise = (exercise) => {
  // Prevent adding group-only exercises to individual players
  if (exercise.groupOnly) {
    toast.add({
      severity: 'warn',
      summary: 'Nicht verfügbar',
      detail: `"${exercise.Name}" ist nur für Gruppentraining geeignet`,
      life: 3000
    })
    return
  }
  
  if (!selectedExercises.value.some(selected => selected.id === exercise.id)) {
    selectedExercises.value.push(exercise)
    toast.add({
      severity: 'success',
      summary: 'Hinzugefügt',
      detail: `"${exercise.Name}" wurde hinzugefügt`,
      life: 2000
    })
  }
}

const removeExercise = (exercise) => {
  const index = selectedExercises.value.findIndex(selected => selected.id === exercise.id)
  if (index !== -1) {
    selectedExercises.value.splice(index, 1)
    toast.add({
      severity: 'info',
      summary: 'Entfernt',
      detail: `"${exercise.Name}" wurde entfernt`,
      life: 2000
    })
  }
}

const clearAllExercises = () => {
  selectedExercises.value = []
  toast.add({
    severity: 'info',
    summary: 'Alle entfernt',
    detail: 'Alle Übungen wurden entfernt',
    life: 3000
  })
}

const loadData = async () => {
  loading.value = true
  try {
    // Use PWA API for offline-first experience
    const { pwaApi } = await import('~/services/pwa-api')
    
    // Parallel laden von Player und Exercises
    const [playerResponse, exercisesResponse] = await Promise.all([
      pwaApi.getPlayer(props.playerDocumentId, 'populate[individualExercises]=*'),
      pwaApi.getExercises('filters[$or][0][groupOnly][$ne]=true&filters[$or][1][groupOnly][$null]=true&populate[categories]=*&populate[focusareas]=*&populate[Steps]=*&pagination[pageSize]=100')
    ])
    
    // All exercises with full data
    const exercisesData = exercisesResponse.data
    allExercises.value = (Array.isArray(exercisesData) ? exercisesData : []).map(exercise => ({
      id: exercise.id,
      Name: exercise.Name,
      documentId: exercise.documentId,
      Minutes: exercise.Minutes,
      Description: exercise.Description || '',
      categories: exercise.categories || [],
      focusareas: exercise.focusareas || [],
      Steps: exercise.Steps || [],
      deleted: exercise.deleted
    }))
    
    // Debug: Log player response
    console.log('🔍 DEBUG: Player response:', {
      playerData: playerResponse.data,
      individualExercises: playerResponse.data?.individualExercises,
      individualExercisesLength: playerResponse.data?.individualExercises?.length,
      allPlayerKeys: Object.keys(playerResponse.data || {}),
      isOfflineData: playerResponse.data?._offline || false
    })
    
    // Bereits ausgewählte Exercises - merge with full data from allExercises
    const playerExercises = playerResponse.data?.individualExercises || []
    console.log('🔍 DEBUG: Player exercises:', playerExercises)
    
    selectedExercises.value = playerExercises.map(exercise => {
      // Try to find full exercise data from allExercises
      const fullExercise = allExercises.value.find(ex => ex.id === exercise.id)
      
      if (fullExercise) {
        // Use full data from allExercises
        return {
          id: fullExercise.id,
          Name: fullExercise.Name,
          documentId: fullExercise.documentId,
          Minutes: fullExercise.Minutes,
          Description: fullExercise.Description,
          categories: fullExercise.categories,
          focusareas: fullExercise.focusareas,
          Steps: fullExercise.Steps
        }
      } else {
        // Fallback to player data if not found in allExercises
        return {
          id: exercise.id,
          Name: exercise.Name,
          documentId: exercise.documentId,
          Minutes: exercise.Minutes,
          Description: exercise.Description || '',
          categories: exercise.categories || [],
          focusareas: exercise.focusareas || [],
          Steps: exercise.Steps || []
        }
      }
    })
    
    // Remember original selection for change detection
    originalSelectedIds.value = selectedExercises.value.map(ex => ex.id)
    
  } catch (error) {
    console.error('Error loading data:', error)
    
    // Show different error messages for offline vs online
    const isOnline = navigator?.onLine ?? true
    
    if (!isOnline) {
      toast.add({
        severity: 'info',
        summary: 'Offline Modus',
        detail: 'Du befindest dich im Offline-Modus. Melde dich zuerst online an um Übungen zu laden.',
        life: 5000
      })
    } else {
      toast.add({
        severity: 'error',
        summary: 'Fehler', 
        detail: 'Fehler beim Laden der Daten',
        life: 3000
      })
    }
  } finally {
    loading.value = false
  }
}

const saveExercises = async () => {
  saving.value = true
  try {
    // Filter out any group-only exercises as final safety check
    const validExercises = selectedExercises.value.filter(exercise => !exercise.groupOnly)
    
    if (validExercises.length !== selectedExercises.value.length) {
      const blockedCount = selectedExercises.value.length - validExercises.length
      toast.add({
        severity: 'warn',
        summary: 'Warnung',
        detail: `${blockedCount} Gruppenübung(en) wurden nicht gespeichert`,
        life: 4000
      })
      // Update the displayed list to remove blocked exercises
      selectedExercises.value = validExercises
    }
    
    // Use PWA API for offline-first experience
    const { pwaApi } = await import('~/services/pwa-api')
    
    console.log('💾 Saving player exercises:', {
      selected: validExercises.length,
      isOnline: navigator?.onLine ?? 'unknown'
    })
    
    const payload = {
      data: {
        individualExercises: validExercises.map(exercise => exercise.id)
      }
    }
    
    console.log('📦 Exercise payload:', payload)
    
    // Add timeout for saving operation
    const saveTimeout = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Save timeout - switching to offline mode')), 5000)
    )
    
    let response
    let isTimeout = false
    
    try {
      response = await Promise.race([
        pwaApi.updatePlayer(props.playerDocumentId, payload),
        saveTimeout
      ])
    } catch (timeoutError) {
      console.log('⏰ Save timeout, forcing offline mode')
      isTimeout = true
      
      try {
        // Force offline save with full exercise objects
        const { offlineStorage } = await import('~/services/offline-storage')
        const { useAuthStore } = await import('~/stores/auth')
        const authStore = useAuthStore()
        
        const currentPlayer = await offlineStorage.getPlayer(props.playerDocumentId)
        if (currentPlayer) {
          // Update with full exercise objects
          const updatedPlayer = {
            ...currentPlayer,
            individualExercises: selectedExercises.value,  // Full objects with all data
            _pendingSync: true,
            _lastModified: Date.now()
          }
          
          // Store updated player
          await offlineStorage.storePlayer(updatedPlayer)
          
          // Add to pending changes for sync (with IDs for API)
          await offlineStorage.addPendingChange({
            url: `https://trainingsplaner-strapi.onrender.com/api/players/${props.playerDocumentId}`,
            method: 'PUT',
            data: payload,  // Use original payload with IDs for sync
            headers: {
              'Authorization': `Bearer ${authStore.token}`,
              'Content-Type': 'application/json'
            }
          })
          
          response = { data: updatedPlayer, offline: true }
        } else {
          throw timeoutError
        }
      } catch (offlineError) {
        console.error('Offline save also failed:', offlineError)
        throw offlineError
      }
    }
    
    console.log('✅ Save operation completed, response:', response)
    
    // Update original selection
    originalSelectedIds.value = selectedExercises.value.map(ex => ex.id)
    
    const isOffline = response?.offline || isTimeout
    toast.add({
      severity: 'success',
      summary: isOffline ? 'Gespeichert (Offline)' : 'Gespeichert!',
      detail: isOffline 
        ? `${selectedExercises.value.length} Übungen wurden offline gespeichert und werden synchronisiert`
        : `${selectedExercises.value.length} Übungen wurden gespeichert`,
      life: isOffline ? 5000 : 3000
    })
    
    // Trigger parent component to reload data
    emit('saved')
    
    // Don't reload data immediately in offline mode to preserve UI state
    if (!isOffline) {
      setTimeout(async () => {
        try {
          console.log('🔄 Refreshing player data after save...')
          await loadData()
          console.log('✅ Player data refreshed after save')
        } catch (refreshError) {
          console.warn('Failed to refresh data after save:', refreshError)
        }
      }, 500)
    }
    
  } catch (error) {
    console.error('Error saving exercises:', error)
    const isOnline = navigator?.onLine ?? true
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: isOnline ? 'Fehler beim Speichern der Übungen' : 'Offline-Speicherung fehlgeschlagen',
      life: 3000
    })
  } finally {
    console.log('🔄 Resetting saving state to false')
    saving.value = false
  }
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.player-exercises-edit {
  max-width: 1200px;
  margin: 0 auto;
}

/* Header using consistent design */
.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--spacing-lg);
  gap: var(--spacing-md);
  background: var(--surface-card);
  border-bottom: 1px solid var(--surface-border);
}

.header-info {
  flex: 1;
}

.header-title {
  margin: 0 0 var(--spacing-xs) 0;
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--text-color);
}

.header-subtitle {
  margin: 0;
  color: var(--text-color-secondary);
  font-size: 0.9rem;
}

.header-actions {
  display: flex;
  gap: var(--spacing-sm);
}

/* Loading state using existing pattern */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--spacing-xl);
  gap: var(--spacing-md);
  color: var(--text-color-secondary);
}

/* Main content area */
.exercises-manager {
  padding: var(--spacing-lg);
}

/* Search section using existing search-container */
.search-section {
  margin-bottom: var(--spacing-lg);
  max-width: 400px;
  width: 100%;
}

.search-input {
  width: 100%;
}

/* Two-column layout using existing grid system */
.columns-container {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--spacing-lg);
  height: 500px;
}

/* Exercise columns as card containers */
.exercises-column {
  display: flex;
  flex-direction: column;
  background: var(--surface-card);
  border: 1px solid var(--surface-border);
  border-radius: var(--border-radius);
  overflow: hidden;
  box-shadow: var(--shadow);
}

.selected-column {
  border-color: var(--primary-color);
}

/* Column headers consistent with card headers */
.column-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--spacing-md);
  background: var(--surface-overlay);
  border-bottom: 1px solid var(--surface-border);
}

.selected-column .column-header {
  background: var(--primary-color);
  color: var(--primary-text-color);
}

.column-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}

/* Exercise lists */
.exercises-list {
  flex: 1;
  overflow-y: auto;
  padding: var(--spacing-sm);
}

/* Exercise items using existing exercise-card pattern */
.exercise-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--spacing-md);
  margin-bottom: var(--spacing-sm);
  border: 1px solid var(--surface-border);
  border-radius: var(--border-radius);
  background: var(--surface-ground);
  transition: var(--transition-quick);
  cursor: pointer;
}

.exercise-item.available:hover {
  border-color: var(--primary-color);
  box-shadow: var(--shadow);
  transform: translateY(-2px);
}

.exercise-item.selected {
  background: var(--surface-overlay);
  border-color: var(--primary-light);
}

/* Exercise info using existing patterns */
.exercise-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.exercise-name {
  font-weight: 600;
  color: var(--text-color);
  font-size: 1rem;
}

.exercise-duration {
  font-size: 0.875rem;
  color: var(--text-color-secondary);
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
}

.exercise-duration::before {
  content: "⏱";
  color: var(--primary-color);
}

.add-btn, .remove-btn {
  flex-shrink: 0;
}

/* Empty state using existing pattern */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--spacing-xl);
  color: var(--text-color-secondary);
  text-align: center;
}

.empty-state i {
  font-size: 2rem;
  margin-bottom: var(--spacing-sm);
  opacity: 0.6;
}

/* Responsive using existing breakpoints */
@media (max-width: 768px) {
  .header-content {
    flex-direction: column;
    align-items: stretch;
    text-align: center;
  }

  .header-actions {
    justify-content: center;
    flex-direction: column;
    gap: var(--spacing-sm);
  }

  .columns-container {
    grid-template-columns: 1fr;
    height: auto;
    gap: var(--spacing-md);
  }

  .exercises-column {
    height: 300px;
  }

  .exercise-item {
    flex-direction: column;
    gap: var(--spacing-sm);
    align-items: stretch;
    text-align: center;
  }

  .exercise-info {
    text-align: center;
  }

  .add-btn, .remove-btn {
    align-self: center;
  }
}
</style>