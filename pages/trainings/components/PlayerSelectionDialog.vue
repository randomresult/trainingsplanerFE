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
             class="player-item">
          <Checkbox
              v-model="selectedPlayers"
              :value="player.documentId"
              :binary="false"
          />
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
            label="Training starten"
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
import { ref, computed, nextTick } from 'vue'
import { useToast } from 'primevue/usetoast'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Checkbox from 'primevue/checkbox'
import { useRouter } from 'vue-router'

const router = useRouter()
const searchInput = ref(null)
const isSearchActive = ref(false)
const isDevelopment = process.env.NODE_ENV === 'development'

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
    required: true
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

// Spieler laden
const { data: playersData } = await useFetch('https://trainingsplaner-strapi.onrender.com/api/players')
const players = computed(() => playersData.value?.data || [])

// Gefilterte Spielerliste
const filteredPlayers = computed(() => {
  return players.value.filter(player => {
    const searchTerm = searchQuery.value.toLowerCase()
    const fullName = `${player.firstname} ${player.Name}`.toLowerCase()
    return fullName.includes(searchTerm)
  })
})

// Training starten
const onConfirm = async () => {
  try {
    const requestData = {
      data: {
        training_status: 'in_progress',
        startedAt: new Date().toISOString(),
        players: selectedPlayers.value
      }
    }

    console.log('Sending request data:', JSON.stringify(requestData, null, 2))

    const { data } = await useFetch(`https://trainingsplaner-strapi.onrender.com/api/trainings/${props.documentId}`, {
      method: 'PUT',
      body: requestData,
      headers: {
        'Content-Type': 'application/json'
      }
    })

    if (data.value) {
      toast.add({
        severity: 'success',
        summary: 'Training gestartet',
        detail: 'Das Training wurde erfolgreich gestartet',
        life: 3000
      })

      emit('update:modelValue', false)
      router.push(`/trainings/details/${props.documentId}`)
    }
  } catch (error) {
    console.error('Error starting training:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: `Beim Starten des Trainings ist ein Fehler aufgetreten: ${error.message}`,
      life: 3000
    })
  }
}

const onCancel = () => {
  selectedPlayers.value = []
  emit('cancel')
  emit('update:modelValue', false)
}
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
  gap: 0.75rem;
  padding: 0.75rem;
  border-radius: 4px;
  background: var(--surface-800);
  border: 1px solid var(--surface-700);
  transition: background-color 0.2s;
}

.player-item:hover {
  background: var(--surface-700);
}

.player-label {
  color: var(--surface-0);
  cursor: pointer;
  flex: 1;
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
  width: 1.25rem;
  height: 1.25rem;
}

:deep(.p-checkbox .p-checkbox-box) {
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
    width: 90vw !important;
    margin: 0 1rem;
  }

  .player-item {
    padding: 0.5rem;
  }

  .dialog-footer {
    flex-direction: column;
    gap: 0.5rem;
  }

  :deep(.p-button) {
    width: 100%;
  }
}
</style>