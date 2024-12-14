<template>
  <Dialog
    :visible="modelValue"
    @update:visible="$emit('update:modelValue', $event)"
    modal
    :header="header || 'Spieler auswählen'"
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
        <div v-if="isLoading" class="loading-state">
          <i class="pi pi-spinner pi-spin"></i>
          <span>Lade Spieler...</span>
        </div>
        <div v-else-if="errorMessage" class="error-state">
          <i class="pi pi-exclamation-triangle"></i>
          <span>{{ errorMessage }}</span>
        </div>
        <div v-else-if="players.length === 0" class="empty-state">
          <span>Keine Spieler gefunden</span>
        </div>
        <div v-else v-for="player in filteredPlayers"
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
          :label="confirmButtonText"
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
import { ref, computed, nextTick, watch } from 'vue'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'

const searchInput = ref(null)
const isSearchActive = ref(false)
const searchQuery = ref('')
const selectedPlayers = ref([])

const props = defineProps({
  modelValue: {
    type: Boolean,
    required: true
  },
  confirmButtonText: {
    type: String,
    default: 'Auswählen'
  },
  header: {
    type: String,
    default: ''
  },
  multiSelect: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue', 'confirm', 'cancel'])

const isLoading = ref(true)
const errorMessage = ref(null)

// Spieler laden Funktion
const loadPlayers = async () => {
  try {
    isLoading.value = true
    errorMessage.value = null
    const response = await fetch('https://trainingsplaner-strapi.onrender.com/api/players?populate=*&pagination[pageSize]=100')
    const data = await response.json()
    console.log('API Response:', data)
    if (data.data) {
      players.value = data.data.map(player => ({
        id: player.id,
        documentId: player.documentId,
        firstname: player.firstname,
        Name: player.Name,
        QTTR: player.QTTR
      }))
    } else {
      errorMessage.value = 'Keine Spielerdaten verfügbar'
    }
  } catch (error) {
    console.error('Fehler beim Laden der Spieler:', error)
    errorMessage.value = 'Fehler beim Laden der Spieler'
  } finally {
    isLoading.value = false
  }
}

// Spielerliste als ref
const players = ref([])

// Laden der Spieler wenn Dialog geöffnet wird
watch(() => props.modelValue, (newValue) => {
  if (newValue) {
    loadPlayers()
  }
})

// Initial laden wenn Dialog direkt geöffnet ist
if (props.modelValue) {
  loadPlayers()
}

// Gefilterte Spielerliste
const filteredPlayers = computed(() => {
  return players.value.filter(player => {
    const searchTerm = searchQuery.value.toLowerCase()
    const fullName = `${player.firstname || ''} ${player.Name || ''} ${player.QTTR || ''}`.toLowerCase()
    return fullName.includes(searchTerm)
  })
})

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

const isPlayerSelected = (id) => {
  return selectedPlayers.value.includes(id)
}

const togglePlayer = (id) => {
  if (isPlayerSelected(id)) {
    selectedPlayers.value = selectedPlayers.value.filter(playerId => playerId !== id)
  } else {
    if (props.multiSelect) {
      selectedPlayers.value.push(id)
    } else {
      selectedPlayers.value = [id] // Nur ein Spieler wenn multiSelect false ist
    }
  }
}

const onConfirm = () => {
  const selectedPlayerData = players.value.filter(player => 
    selectedPlayers.value.includes(player.id)
  ).map(player => ({
    id: player.id,
    documentId: player.documentId,
    firstname: player.firstname,
    Name: player.Name,
    QTTR: player.QTTR
  }))
  emit('confirm', selectedPlayerData)
  emit('update:modelValue', false)
}

const onCancel = () => {
  selectedPlayers.value = []
  emit('cancel')
  emit('update:modelValue', false)
}
</script>

<style scoped>
.player-selection {
  max-height: 60vh;
  overflow-y: auto;
  padding-right: 0.5rem;
}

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
}

.player-item:hover {
  background: var(--surface-700);
  transform: translateY(-1px);
}

.player-item.selected {
  background: var(--blue-600);
  border-color: var(--blue-400);
}

.player-label {
  color: var(--surface-0);
  cursor: pointer;
  flex: 1;
  user-select: none;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
}

:deep(.search-input) {
  background: var(--surface-800) !important;
  border: 1px solid var(--surface-700) !important;
  color: var(--surface-200) !important;
}

.loading-state,
.error-state,
.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 2rem;
  color: var(--surface-400);
  text-align: center;
}

.error-state {
  color: var(--red-400);
}

.ttr-info {
  font-size: 0.875rem;
  color: var(--surface-400);
  margin-left: 0.5rem;
}
</style> 