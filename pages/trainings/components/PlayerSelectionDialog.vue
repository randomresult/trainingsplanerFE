<template>
  <Dialog
      :visible="modelValue"
      @update:visible="$emit('update:modelValue', $event)"
      modal
      header="Spieler auswählen"
      :style="{ width: '50vw', minWidth: '320px' }"
      :closable="false"
      class="player-selection-dialog"
  >
    <div class="player-selection">
      <!-- Suchfeld mit Toggle -->
      <div class="search-container" :class="{ 'search-active': isSearchActive }">
        <Button
            icon="pi pi-search"
            class="p-button-rounded p-button-text search-toggle"
            @click="toggleSearch"
            aria-label="Suche"
        />
        <div class="search-input-container" v-show="isSearchActive">
          <InputText
              v-model="searchQuery"
              placeholder="Spieler suchen..."
              class="search-input"
              @blur="onSearchBlur"
              ref="searchInput"
          />
        </div>
      </div>

      <!-- Spielerliste -->
      <div class="player-list">
        <div v-for="player in filteredPlayers"
             :key="player.id"
             class="player-item"
             :class="{ 'selected': isPlayerSelected(player.id) }"
             @click="togglePlayer(player.id)"
        >
          <label class="player-label">
            {{ player.firstname }} {{ player.Name }}
            <span v-if="player.QTTR" class="ttr-info">(TTR: {{ player.QTTR }})</span>
          </label>
        </div>
      </div>

      <!-- Debug Info -->
      <div class="debug-info" v-if="isDevelopment">
        <small>Ausgewählte Spieler IDs: {{ selectedPlayers }}</small>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <Button
            label="Abbrechen"
            icon="pi pi-times"
            @click="onCancel"
            class="p-button-text"
        />
        <Button
            :label="training?.training_status === 'draft' ? 'Training starten' : 'Speichern'"
            icon="pi pi-check"
            @click="onConfirm"
            :disabled="selectedPlayers.length === 0"
            class="p-button-primary"
        />
      </div>
    </template>
  </Dialog>
</template>

<script setup>
import { ref, computed, nextTick, onMounted, watch } from 'vue'
import { useToast } from 'primevue/usetoast'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Checkbox from 'primevue/checkbox'
import { useRouter } from 'vue-router'
import { api } from '~/services/api'

const router = useRouter()
const searchInput = ref(null)
const isSearchActive = ref(false)
const isDevelopment = process.env.NODE_ENV === 'development'
const training = ref(null)

const props = defineProps({
  modelValue: {
    type: Boolean,
    required: true
  },
  trainingId: {
    type: Number,
    required: true,
    default: 0
  },
  documentId: {
    type: String,
    required: true,
    default: ''
  }
})

const emit = defineEmits(['update:modelValue', 'confirm', 'cancel'])

const toast = useToast()
const searchQuery = ref('')
const selectedPlayers = ref([])

const toggleSearch = async () => {
  isSearchActive.value = !isSearchActive.value
  if (isSearchActive.value) {
    await nextTick()
    searchInput.value?.focus()
  } else {
    searchQuery.value = ''
  }
}

const onSearchBlur = () => {
  if (!searchQuery.value) {
    isSearchActive.value = false
  }
}

// Training laden
const loadTraining = async () => {
  try {
    if (!props.documentId) {
      console.warn('Keine documentId verfügbar')
      return
    }
    const response = await api.get(`/trainings/${props.documentId}?populate[players]=*`)
    training.value = response.data
    // Setze die bereits ausgewählten Spieler
    if (training.value?.players) {
      selectedPlayers.value = training.value.players.map(player => player.id)
    }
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

// Spieler laden
const loadPlayers = async () => {
  try {
    const response = await api.get('/players', {
      params: {
        'populate': '*'
      }
    })
    console.log('Raw Players Response:', response)
    // Extrahiere die Spielerdaten aus der Strapi v5 Antwort
    return response.data.map(player => ({
      id: player.id,
      documentId: player.documentId || player.id,
      firstname: player.firstname,
      Name: player.Name,
      QTTR: player.QTTR
    }))
  } catch (error) {
    console.error('Error loading players:', error)
    return []
  }
}

// Initial laden
onMounted(async () => {
  await loadTraining()
})

const playersData = ref(await loadPlayers())
const players = computed(() => playersData.value || [])

// Gefilterte Spielerliste
const filteredPlayers = computed(() => {
  return players.value.filter(player => {
    const searchTerm = searchQuery.value.toLowerCase()
    const fullName = `${player.firstname} ${player.Name}`.toLowerCase()
    return fullName.includes(searchTerm)
  })
})

// Training starten oder aktualisieren
const onConfirm = async () => {
  try {
    const requestData = {
      data: {
        players: selectedPlayers.value
      }
    }

    // Nur wenn das Training im Draft-Status ist, setze es auf in_progress
    if (training.value?.training_status === 'draft') {
      requestData.data.training_status = 'in_progress'
      requestData.data.startedAt = new Date().toISOString()
    }

    console.log('Sending request data:', JSON.stringify(requestData, null, 2))

    const response = await api.put(`/trainings/${props.documentId}`, requestData)

    if (response) {
      toast.add({
        severity: 'success',
        summary: training.value?.training_status === 'draft' ? 'Training gestartet' : 'Spieler aktualisiert',
        detail: training.value?.training_status === 'draft' ? 
          'Das Training wurde erfolgreich gestartet' : 
          'Die Spielerliste wurde erfolgreich aktualisiert',
        life: 3000
      })

      emit('update:modelValue', false)
      router.push(`/trainings/details/${props.documentId}`)
    }
  } catch (error) {
    console.error('Error updating training:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: `Beim Aktualisieren des Trainings ist ein Fehler aufgetreten: ${error.message}`,
      life: 3000
    })
  }
}

const onCancel = () => {
  selectedPlayers.value = []
  emit('cancel')
  emit('update:modelValue', false)
}

const isPlayerSelected = (documentId) => {
  return selectedPlayers.value.includes(documentId)
}

const togglePlayer = (documentId) => {
  if (isPlayerSelected(documentId)) {
    selectedPlayers.value = selectedPlayers.value.filter(id => id !== documentId)
  } else {
    selectedPlayers.value = [...selectedPlayers.value, documentId]
  }
}

// Watch für modelValue, um die Spieler neu zu laden wenn der Dialog geöffnet wird
watch(() => props.modelValue, async (newValue) => {
  if (newValue && props.documentId) {
    await loadTraining()
  }
})
</script>

<style scoped>
/* Dialog Overrides */
:deep(.p-dialog) {
  background: var(--surface-900);
  color: var(--surface-0);
  border: 1px solid var(--surface-700);
}

:deep(.p-dialog-header) {
  background: var(--surface-800);
  color: var(--surface-0);
  border-bottom: 1px solid var(--surface-700);
  padding: 1.25rem;
}

:deep(.p-dialog-content) {
  background: var(--surface-900);
  padding: 1.25rem;
}

:deep(.p-dialog-footer) {
  background: var(--surface-800);
  border-top: 1px solid var(--surface-700);
  padding: 1.25rem;
}

/* Player Selection Container */
.player-selection {
  max-height: 60vh;
  overflow-y: auto;
  padding-right: 0.5rem;
}

/* Search Container */
.search-container {
  display: flex;
  align-items: center;
  margin-bottom: 1.25rem;
  gap: 0.5rem;
}

.search-input-container {
  flex: 1;
  overflow: hidden;
  transition: width 0.3s ease-in-out;
}

.search-toggle {
  color: var(--surface-200) !important;
}

.search-toggle:hover {
  color: var(--surface-0) !important;
  background: var(--surface-800) !important;
}

:deep(.search-input) {
  background: var(--surface-800) !important;
  border: 1px solid var(--surface-700) !important;
  color: var(--surface-200) !important;
  width: 100%;
  transition: all 0.3s ease-in-out;
}

:deep(.search-input::placeholder) {
  color: var(--surface-500) !important;
}

:deep(.search-input:focus) {
  border-color: var(--primary-400) !important;
  box-shadow: 0 0 0 1px var(--primary-400) !important;
}

/* Player List */
.player-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
}

.player-item {
  display: flex;
  align-items: center;
  padding: 0.75rem 1rem;
  border-radius: 8px;
  background: var(--surface-800);
  border: 2px solid var(--surface-700);
  transition: all 0.2s ease;
  cursor: pointer;
  position: relative;
}

.player-item:hover {
  background: var(--surface-700);
  transform: translateY(-1px);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.player-item.selected {
  background: var(--blue-600);
  border-color: var(--blue-400);
  box-shadow: 0 0 0 1px var(--blue-400);
}

.player-item.selected:hover {
  background: var(--blue-500);
  border-color: var(--blue-300);
}

.player-item.selected .player-label {
  color: white;
}

.player-item.selected .ttr-info {
  color: var(--blue-100);
  opacity: 0.9;
}

.player-label {
  color: var(--surface-0);
  cursor: pointer;
  flex: 1;
  user-select: none;
}

.ttr-info {
  font-size: 0.875rem;
  color: var(--surface-400);
  margin-left: 0.5rem;
}

/* Debug Info */
.debug-info {
  padding: 0.75rem;
  background: var(--surface-800);
  border-radius: 4px;
  font-family: monospace;
  color: var(--surface-400);
  font-size: 0.875rem;
  margin-top: 1rem;
}

/* Footer */
.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
}

/* Checkbox Overrides */
:deep(.p-checkbox) {
  position: absolute;
  left: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  margin: 0;
  z-index: 1;
}

:deep(.p-checkbox .p-checkbox-box) {
  width: 1.5rem;
  height: 1.5rem;
  background: var(--surface-900);
  border: 2px solid var(--surface-400);
}

:deep(.p-checkbox .p-checkbox-box.p-highlight) {
  background: var(--primary-500);
  border-color: var(--primary-500);
}

/* Button Overrides */
:deep(.p-button.p-button-text) {
  color: var(--surface-200);
}

:deep(.p-button.p-button-text:hover) {
  background: var(--surface-800);
}

:deep(.p-button.p-button-primary) {
  background: var(--primary-600);
  border-color: var(--primary-700);
}

:deep(.p-button.p-button-primary:hover) {
  background: var(--primary-500);
  border-color: var(--primary-600);
}

:deep(.p-button.p-button-primary:disabled) {
  background: var(--surface-700);
  border-color: var(--surface-600);
  opacity: 0.6;
}

/* Scrollbar Styling */
.player-selection::-webkit-scrollbar {
  width: 8px;
}

.player-selection::-webkit-scrollbar-track {
  background: var(--surface-800);
  border-radius: 4px;
}

.player-selection::-webkit-scrollbar-thumb {
  background: var(--surface-700);
  border-radius: 4px;
}

/* Responsive Adjustments */
@media (max-width: 640px) {
  :deep(.p-dialog) {
    width: 95vw !important;
    margin: 0;
    max-height: 90vh;
  }

  .player-selection {
    max-height: 70vh;
  }

  .player-item {
    padding: 1rem;
    min-height: 3.5rem;
  }

  .player-label {
    padding-left: 0;
  }

  .ttr-info {
    display: block;
    margin-left: 0;
    font-size: 0.8rem;
  }

  .dialog-footer {
    flex-direction: column-reverse;
    gap: 0.75rem;
  }

  :deep(.p-button) {
    width: 100%;
    padding: 0.75rem;
    font-size: 1rem;
  }

  :deep(.p-checkbox) {
    width: 24px;
    height: 24px;
  }

  :deep(.p-checkbox .p-checkbox-box) {
    width: 24px;
    height: 24px;
  }
}
</style>