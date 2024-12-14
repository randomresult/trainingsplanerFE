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
          :key="player.documentId"
          class="player-item"
          :class="{ 'selected': isPlayerSelected(player.documentId) }"
          @click="togglePlayer(player.documentId)"
        >
          <label class="player-label">
            {{ player.firstname }} {{ player.lastname }}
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
import { ref, computed } from 'vue'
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
  }
})

const emit = defineEmits(['update:modelValue', 'confirm', 'cancel'])

// Spieler laden
const { data: playersData } = await useFetch('/api/players', {
  baseURL: 'https://trainingsplaner-strapi.onrender.com',
  params: {
    populate: '*',
    sort: 'lastname:asc'
  }
})

const players = computed(() => {
  if (!playersData.value?.data) return []
  return playersData.value.data.map(player => ({
    documentId: player.id,
    firstname: player.attributes.firstname,
    lastname: player.attributes.lastname
  }))
})

const filteredPlayers = computed(() => {
  return players.value.filter(player => {
    const searchTerm = searchQuery.value.toLowerCase()
    const fullName = `${player.firstname} ${player.lastname}`.toLowerCase()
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

const isPlayerSelected = (documentId) => {
  return selectedPlayers.value.includes(documentId)
}

const togglePlayer = (documentId) => {
  if (isPlayerSelected(documentId)) {
    selectedPlayers.value = selectedPlayers.value.filter(id => id !== documentId)
  } else {
    selectedPlayers.value = [documentId] // Nur ein Spieler kann ausgewählt werden
  }
}

const onConfirm = () => {
  const selectedPlayerData = players.value.filter(player => 
    selectedPlayers.value.includes(player.documentId)
  )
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
</style> 