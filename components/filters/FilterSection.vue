<template>
  <div class="filter-section">
    <!-- Kategorien -->
    <div class="filter-group">
      <h3 class="filter-title">Kategorien</h3>
      <div class="filter-options">
        <div v-for="category in categories"
             :key="category.id"
             class="filter-option">
          <Checkbox
              v-model="selectedCategories"
              :value="category.id"
              :binary="false"
              @change="() => handleCategoryChange(category)"
          />
          <label class="filter-label" @click="() => handleCategoryChange(category)">
            {{ category.Name }}
          </label>
        </div>
      </div>
    </div>

    <!-- Fokusgebiete -->
    <div class="filter-group">
      <h3 class="filter-title">Fokusgebiete</h3>
      <div class="filter-options">
        <div v-for="focus in focusAreas"
             :key="focus.id"
             class="filter-option">
          <Checkbox
              v-model="selectedFocusAreas"
              :value="focus.id"
              :binary="false"
              @change="() => handleFocusChange(focus)"
          />
          <label class="filter-label" @click="() => handleFocusChange(focus)">
            {{ focus.Name }}
          </label>
        </div>
      </div>
    </div>

    <!-- Spielerlevel -->
    <div class="filter-group">
      <h3 class="filter-title">Spielerlevel</h3>
      <div class="filter-options">
        <div v-for="level in playerLevels"
             :key="level.id"
             class="filter-option">
          <Checkbox
              v-model="selectedPlayerLevels"
              :value="level.id"
              :binary="false"
              @change="() => handleLevelChange(level)"
          />
          <label class="filter-label" @click="() => handleLevelChange(level)">
            {{ level.Name }}
          </label>
        </div>
      </div>
    </div>
  </div>
</template>


<script setup>
import { ref, watch, computed } from 'vue'
import Checkbox from 'primevue/checkbox'
import { useAuthStore } from '~/stores/auth'
import { api } from '~/services/api'

// Props für mögliche externe Steuerung der Filter
const props = defineProps({
  initialCategories: {
    type: Array,
    default: () => []
  },
  initialFocusAreas: {
    type: Array,
    default: () => []
  },
  initialPlayerLevels: {
    type: Array,
    default: () => []
  }
})

// Emits für ��nderungen
const emit = defineEmits(['filter-change'])

// Auth Store
const authStore = useAuthStore()

// Lokale Referenzen für die Auswahl
const selectedCategories = ref(props.initialCategories)
const selectedFocusAreas = ref(props.initialFocusAreas)
const selectedPlayerLevels = ref(props.initialPlayerLevels)

// Daten von API laden
const categoriesData = ref(null)
const focusAreasData = ref(null)
const playerLevelsData = ref(null)

const loadData = async () => {
  try {
    const [categoriesResponse, focusAreasResponse, playerLevelsResponse] = await Promise.all([
      api.get('/categories?populate=*'),
      api.get('/focusareas?populate=*'),
      api.get('/playerlevels?populate=*')
    ])
    
    console.log('Categories Raw Response:', JSON.stringify(categoriesResponse, null, 2))
    console.log('Focus Areas Raw Response:', JSON.stringify(focusAreasResponse, null, 2))
    console.log('Player Levels Raw Response:', JSON.stringify(playerLevelsResponse, null, 2))
    
    categoriesData.value = categoriesResponse
    focusAreasData.value = focusAreasResponse
    playerLevelsData.value = playerLevelsResponse
  } catch (error) {
    console.error('Error loading filter data:', error)
  }
}

// Daten initial laden
await loadData()

// Computed properties für die Daten
const categories = computed(() => {
  if (!categoriesData.value?.data) return []
  return categoriesData.value.data.map(cat => ({
    id: cat.id,
    Name: cat.Name
  }))
})

const focusAreas = computed(() => {
  if (!focusAreasData.value?.data) return []
  return focusAreasData.value.data.map(focus => ({
    id: focus.id,
    Name: focus.Name
  }))
})

const playerLevels = computed(() => {
  if (!playerLevelsData.value?.data) return []
  return playerLevelsData.value.data.map(level => ({
    id: level.id,
    Name: level.Name
  }))
})

// Event Handler für Filter-Änderungen
const handleCategoryChange = (category) => {
  const index = selectedCategories.value.indexOf(category.id)
  if (index === -1) {
    selectedCategories.value.push(category.id)
  } else {
    selectedCategories.value.splice(index, 1)
  }
  emitFilterChange()
}

const handleFocusChange = (focus) => {
  const index = selectedFocusAreas.value.indexOf(focus.id)
  if (index === -1) {
    selectedFocusAreas.value.push(focus.id)
  } else {
    selectedFocusAreas.value.splice(index, 1)
  }
  emitFilterChange()
}

const handleLevelChange = (level) => {
  const index = selectedPlayerLevels.value.indexOf(level.id)
  if (index === -1) {
    selectedPlayerLevels.value.push(level.id)
  } else {
    selectedPlayerLevels.value.splice(index, 1)
  }
  emitFilterChange()
}

const emitFilterChange = () => {
  console.log('Emitting filter change:', {
    categories: selectedCategories.value,
    focusAreas: selectedFocusAreas.value,
    levels: selectedPlayerLevels.value
  })
  emit('filter-change', {
    categories: selectedCategories.value,
    focusAreas: selectedFocusAreas.value,
    levels: selectedPlayerLevels.value
  })
}

// Watch für initiale Filteränderungen
watch(
    [selectedCategories, selectedFocusAreas, selectedPlayerLevels],
    () => {
      emitFilterChange()
    },
    { deep: true }
)
</script>