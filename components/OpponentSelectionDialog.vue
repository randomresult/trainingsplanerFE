<template>
  <Dialog
    :visible="modelValue"
    @update:visible="$emit('update:modelValue', $event)"
    modal
    :header="header || 'Gegner auswählen'"
    :style="{ width: '50vw', minWidth: '320px' }"
    :closable="false"
    class="opponent-selection-dialog"
  >
    <div class="opponent-selection">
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
            placeholder="Gegner suchen..."
            class="search-input"
            @blur="onSearchBlur"
            ref="searchInput"
          />
        </div>
      </div>

      <!-- Gegnerliste -->
      <div class="opponent-list">
        <div v-if="isLoading" class="loading-state">
          <i class="pi pi-spinner pi-spin"></i>
          <span>Lade Gegner...</span>
        </div>
        <div v-else-if="errorMessage" class="error-state">
          <i class="pi pi-exclamation-triangle"></i>
          <span>{{ errorMessage }}</span>
        </div>
        <div v-else-if="opponents.length === 0" class="empty-state">
          <span>Keine Gegner gefunden</span>
        </div>
        <div v-else v-for="opponent in filteredOpponents"
          :key="opponent.id"
          class="opponent-item"
          :class="{ 'selected': isOpponentSelected(opponent.id) }"
          @click="toggleOpponent(opponent.id)"
        >
          <label class="opponent-label">
            {{ opponent.firstname }} {{ opponent.Name }}
            <span v-if="opponent.club" class="club-info">({{ opponent.club }})</span>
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
          :disabled="selectedOpponents.length === 0"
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
const selectedOpponents = ref([])
const opponents = ref([])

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

// Gegner laden Funktion
const loadOpponents = async () => {
  try {
    isLoading.value = true
    errorMessage.value = null
    const response = await fetch('https://trainingsplaner-strapi.onrender.com/api/opponents?populate=*&pagination[pageSize]=100')
    const data = await response.json()
    console.log('API Response:', data)
    if (data.data) {
      opponents.value = data.data.map(opponent => ({
        id: opponent.id,
        documentId: opponent.documentId,
        firstname: opponent.firstname || '',
        Name: opponent.Name || opponent.lastname || '',  // Fallback zu lastname wenn Name nicht existiert
        club: opponent.club || ''
      }))
    } else {
      errorMessage.value = 'Keine Gegner verfügbar'
    }
  } catch (error) {
    console.error('Fehler beim Laden der Gegner:', error)
    errorMessage.value = 'Fehler beim Laden der Gegner'
  } finally {
    isLoading.value = false
  }
}

// Laden der Gegner wenn Dialog geöffnet wird
watch(() => props.modelValue, (newValue) => {
  if (newValue) {
    loadOpponents()
  }
})

// Initial laden wenn Dialog direkt geöffnet ist
if (props.modelValue) {
  loadOpponents()
}

// Gefilterte Gegnerliste
const filteredOpponents = computed(() => {
  return opponents.value.filter(opponent => {
    const searchTerm = searchQuery.value.toLowerCase()
    const fullName = `${opponent.firstname || ''} ${opponent.Name || ''} ${opponent.club || ''}`.toLowerCase()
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

const isOpponentSelected = (id) => {
  return selectedOpponents.value.includes(id)
}

const toggleOpponent = (id) => {
  if (isOpponentSelected(id)) {
    selectedOpponents.value = selectedOpponents.value.filter(oppId => oppId !== id)
  } else {
    if (props.multiSelect) {
      selectedOpponents.value.push(id)
    } else {
      selectedOpponents.value = [id] // Nur ein Gegner wenn multiSelect false ist
    }
  }
}

const onConfirm = () => {
  const selectedOpponentData = opponents.value.filter(opponent => 
    selectedOpponents.value.includes(opponent.id)
  ).map(opponent => ({
    id: opponent.id,
    documentId: opponent.documentId,
    firstname: opponent.firstname || '',
    Name: opponent.Name || opponent.lastname || '',  // Fallback zu lastname wenn Name nicht existiert
    club: opponent.club || '',
    type: 'opponent'
  }))[0]  // Direkt das erste Element nehmen
  
  console.log('Selected Opponent Data:', selectedOpponentData)
  emit('confirm', selectedOpponentData)
  emit('update:modelValue', false)
}

const onCancel = () => {
  selectedOpponents.value = []
  emit('cancel')
  emit('update:modelValue', false)
}
</script>

<style scoped>
.opponent-selection {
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

.opponent-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
}

.opponent-item {
  display: flex;
  align-items: center;
  padding: 0.75rem 1rem;
  border-radius: 8px;
  background: var(--surface-800);
  border: 2px solid var(--surface-700);
  transition: all 0.2s ease;
  cursor: pointer;
}

.opponent-item:hover {
  background: var(--surface-700);
  transform: translateY(-1px);
}

.opponent-item.selected {
  background: var(--blue-600);
  border-color: var(--blue-400);
}

.opponent-item.selected .opponent-label {
  color: white;
}

.opponent-item.selected .club-info {
  color: var(--blue-100);
  opacity: 0.9;
}

.opponent-label {
  color: var(--surface-0);
  cursor: pointer;
  flex: 1;
  user-select: none;
}

.club-info {
  font-size: 0.875rem;
  color: var(--surface-400);
  margin-left: 0.5rem;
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
</style> 