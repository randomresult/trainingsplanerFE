<template>
  <div class="filter-section">
    <div class="filter-group">
      <h3>Kategorien</h3>
      <div class="filter-options">
        <div v-for="category in categories" :key="category.id" class="filter-option">
          <Checkbox 
            v-model="selectedCategories"
            :value="category.id"
            :inputId="'category-' + category.id"
          />
          <label :for="'category-' + category.id">{{ category.Name }}</label>
        </div>
      </div>
    </div>

    <div class="filter-group">
      <h3>Schwerpunkte</h3>
      <div class="filter-options">
        <div v-for="focus in focusAreas" :key="focus.id" class="filter-option">
          <Checkbox 
            v-model="selectedFocusAreas"
            :value="focus.id"
            :inputId="'focus-' + focus.id"
          />
          <label :for="'focus-' + focus.id">{{ focus.Name }}</label>
        </div>
      </div>
    </div>

    <div class="filter-group">
      <h3>Spielerniveau</h3>
      <div class="filter-options">
        <div v-for="level in playerLevels" :key="level.id" class="filter-option">
          <Checkbox 
            v-model="selectedLevels"
            :value="level.id"
            :inputId="'level-' + level.id"
          />
          <label :for="'level-' + level.id">{{ level.Name }}</label>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import Checkbox from 'primevue/checkbox'
import { api } from '~/services/api'

const categories = ref([])
const focusAreas = ref([])
const playerLevels = ref([])

const selectedCategories = ref([])
const selectedFocusAreas = ref([])
const selectedLevels = ref([])

const emit = defineEmits(['filterChange'])

const loadCategories = async () => {
  try {
    const response = await api.get('/categories')
    console.log('Categories Raw Response:', response)
    if (response?.data) {
      categories.value = response.data.map(cat => ({
        documentId: cat.documentId,
        Name: cat.Name,
        id: cat.id
      }))
    }
  } catch (error) {
    console.error('Error loading categories:', error)
  }
}

const loadFocusAreas = async () => {
  try {
    const response = await api.get('/focusareas')
    console.log('Focus Areas Raw Response:', response)
    if (response?.data) {
      focusAreas.value = response.data.map(focus => ({
        documentId: focus.documentId,
        Name: focus.Name,
        id: focus.id
      }))
    }
  } catch (error) {
    console.error('Error loading focus areas:', error)
  }
}

const loadPlayerLevels = async () => {
  try {
    const response = await api.get('/playerlevels')
    console.log('Player Levels Raw Response:', response)
    if (response?.data) {
      playerLevels.value = response.data.map(level => ({
        documentId: level.documentId,
        Name: level.Name,
        id: level.id
      }))
    }
  } catch (error) {
    console.error('Error loading player levels:', error)
  }
}

const handleCategoryChange = (categoryId, checked) => {
  if (checked) {
    selectedCategories.value.push(categoryId)
  } else {
    const index = selectedCategories.value.indexOf(categoryId)
    if (index !== -1) {
      selectedCategories.value.splice(index, 1)
    }
  }
  emitFilterChange()
}

const handleFocusAreaChange = (focusAreaId, checked) => {
  if (checked) {
    selectedFocusAreas.value.push(focusAreaId)
  } else {
    const index = selectedFocusAreas.value.indexOf(focusAreaId)
    if (index !== -1) {
      selectedFocusAreas.value.splice(index, 1)
    }
  }
  emitFilterChange()
}

const handleLevelChange = (levelId, checked) => {
  if (checked) {
    selectedLevels.value.push(levelId)
  } else {
    const index = selectedLevels.value.indexOf(levelId)
    if (index !== -1) {
      selectedLevels.value.splice(index, 1)
    }
  }
  emitFilterChange()
}

const emitFilterChange = () => {
  emit('filterChange', {
    categories: selectedCategories.value,
    focusAreas: selectedFocusAreas.value,
    levels: selectedLevels.value
  })
}

onMounted(async () => {
  await Promise.all([
    loadCategories(),
    loadFocusAreas(),
    loadPlayerLevels()
  ])
})

// Überwache Änderungen an den Filtern
watch([selectedCategories, selectedFocusAreas, selectedLevels], () => {
  emitFilterChange()
}, { deep: true })
</script>

<style scoped>
.filter-section {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 2rem;
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.filter-group h3 {
  color: var(--text-color);
  font-size: 1.1rem;
  font-weight: 600;
  margin: 0;
}

.filter-options {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.filter-option {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.filter-option label {
  color: var(--text-color);
  cursor: pointer;
  user-select: none;
}

/* Checkbox Label Farbe */
:deep(.p-checkbox-label) {
  color: var(--text-color) !important;
}

@media (max-width: 768px) {
  .filter-section {
    grid-template-columns: 1fr;
  }
}
</style>