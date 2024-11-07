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
          />
          <label class="filter-label">{{ category.Name }}</label>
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
          />
          <label class="filter-label">{{ focus.Name }}</label>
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
          />
          <label class="filter-label">{{ level.Name }}</label>
        </div>
      </div>
    </div>
  </div>
</template>


<script setup>
import { ref, watch } from 'vue'
import Checkbox from 'primevue/checkbox'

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

// Emits für Änderungen
const emit = defineEmits(['filter-change'])

// Lokale Referenzen für die Auswahl
const selectedCategories = ref(props.initialCategories)
const selectedFocusAreas = ref(props.initialFocusAreas)
const selectedPlayerLevels = ref(props.initialPlayerLevels)

// Daten von API laden
const { data: categoriesData } = await useFetch('https://trainingsplaner-strapi.onrender.com/api/categories')
const { data: focusAreasData } = await useFetch('https://trainingsplaner-strapi.onrender.com/api/focusareas')
const { data: playerLevelsData } = await useFetch('https://trainingsplaner-strapi.onrender.com/api/playerlevels')

// Computed properties für die Daten
const categories = computed(() => categoriesData.value?.data || [])
const focusAreas = computed(() => focusAreasData.value?.data || [])
const playerLevels = computed(() => playerLevelsData.value?.data || [])

// Watch für Änderungen an den Filtern
watch(
    [selectedCategories, selectedFocusAreas, selectedPlayerLevels],
    ([categories, focusAreas, levels]) => {
      emit('filter-change', {
        categories,
        focusAreas,
        levels
      })
    },
    { deep: true }
)
</script>