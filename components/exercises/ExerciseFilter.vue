<template>
  <div class="filter-section-container mb-lg">
    <!-- Active Filters Display -->
    <div v-if="hasActiveFilters || searchQuery" class="active-filters mb-md">
      <div class="active-filters-content">
        <div v-if="searchQuery" class="active-filter-tag">
          <span class="filter-tag-label">Suche:</span>
          <span class="filter-tag-value">{{ searchQuery }}</span>
          <i class="pi pi-times clear-filter" @click="clearSearch"></i>
        </div>

        <div v-if="activeFilters.categories.length" class="active-filter-tag">
          <span class="filter-tag-label">Kategorien:</span>
          <span class="filter-tag-value">{{ getCategoryNames(activeFilters.categories) }}</span>
          <i class="pi pi-times clear-filter" @click="clearCategoryFilters"></i>
        </div>

        <div v-if="activeFilters.focusAreas.length" class="active-filter-tag">
          <span class="filter-tag-label">Schwerpunkte:</span>
          <span class="filter-tag-value">{{ getFocusAreaNames(activeFilters.focusAreas) }}</span>
          <i class="pi pi-times clear-filter" @click="clearFocusFilters"></i>
        </div>

        <div v-if="activeFilters.levels.length" class="active-filter-tag">
          <span class="filter-tag-label">Spielerniveau:</span>
          <span class="filter-tag-value">{{ getLevelNames(activeFilters.levels) }}</span>
          <i class="pi pi-times clear-filter" @click="clearLevelFilters"></i>
        </div>
      </div>

      <Button label="Alle Filter zurücksetzen" icon="pi pi-filter-slash" class="p-button-sm p-button-secondary" @click="resetAllFilters" />
    </div>

    <Panel header="Filter" :toggleable="true" :collapsed="true">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-md p-md">
        <div class="flex flex-col gap-md">
          <h3 class="text-primary m-0">Kategorien</h3>
          <div class="flex flex-col gap-sm">
            <div v-for="category in categories" :key="category.id" class="flex items-center">
              <div class="p-field-checkbox filter-checkbox-container">
                <Checkbox v-model="activeFilters.categories" :value="category.id" :inputId="'category-' + category.id" name="category" />
                <label :for="'category-' + category.id" class="filter-checkbox-label">{{ category.Name }}</label>
              </div>
            </div>
          </div>
        </div>

        <div class="flex flex-col gap-md">
          <h3 class="text-primary m-0">Schwerpunkte</h3>
          <div class="flex flex-col gap-sm">
            <div v-for="focus in focusAreas" :key="focus.id" class="flex items-center">
              <div class="p-field-checkbox filter-checkbox-container">
                <Checkbox v-model="activeFilters.focusAreas" :value="focus.id" :inputId="'focus-' + focus.id" name="focus" />
                <label :for="'focus-' + focus.id" class="filter-checkbox-label">{{ focus.Name }}</label>
              </div>
            </div>
          </div>
        </div>

        <div class="flex flex-col gap-md">
          <h3 class="text-primary m-0">Spielerniveau</h3>
          <div class="flex flex-col gap-sm">
            <div v-for="level in playerLevels" :key="level.id" class="flex items-center">
              <div class="p-field-checkbox filter-checkbox-container">
                <Checkbox v-model="activeFilters.levels" :value="level.id" :inputId="'level-' + level.id" name="level" />
                <label :for="'level-' + level.id" class="filter-checkbox-label">{{ level.Name }}</label>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Panel>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from "vue";
import Panel from "primevue/panel";
import Checkbox from "primevue/checkbox";
import { api } from "~/services/api";

const props = defineProps({
  exercises: {
    type: Array,
    required: true,
  },
  searchQuery: {
    type: String,
    default: "",
  },
});

const emit = defineEmits(["update:filteredExercises", "update:searchQuery"]);

// Filter-Daten
const categories = ref([]);
const focusAreas = ref([]);
const playerLevels = ref([]);

// Aktive Filter
const activeFilters = ref({
  categories: [],
  focusAreas: [],
  levels: [],
});

// Computed für aktive Filter Status
const hasActiveFilters = computed(() => {
  return activeFilters.value.categories.length > 0 || activeFilters.value.focusAreas.length > 0 || activeFilters.value.levels.length > 0;
});

// Hilfsfunktionen für Filter-Tags
const getCategoryNames = (ids) => {
  return categories.value
    .filter((cat) => ids.includes(cat.id))
    .map((cat) => cat.Name)
    .join(", ");
};

const getFocusAreaNames = (ids) => {
  return focusAreas.value
    .filter((focus) => ids.includes(focus.id))
    .map((focus) => focus.Name)
    .join(", ");
};

const getLevelNames = (ids) => {
  return playerLevels.value
    .filter((level) => ids.includes(level.id))
    .map((level) => level.Name)
    .join(", ");
};

// Filter zurücksetzen
const clearSearch = () => {
  emit("update:searchQuery", "");
};

const clearCategoryFilters = () => {
  activeFilters.value.categories = [];
};

const clearFocusFilters = () => {
  activeFilters.value.focusAreas = [];
};

const clearLevelFilters = () => {
  activeFilters.value.levels = [];
};

const resetAllFilters = () => {
  activeFilters.value = {
    categories: [],
    focusAreas: [],
    levels: [],
  };
  emit("update:searchQuery", "");
};

// Debounce-Funktion für Textsuche
const debounce = (fn, delay) => {
  let timeout;
  return function (...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => fn.apply(this, args), delay);
  };
};

// Gefilterte Übungen
const filteredExercises = computed(() => {
  console.log("Filtering exercises with:", {
    exercises: props.exercises?.length || 0,
    activeFilters: activeFilters.value,
    searchQuery: props.searchQuery,
  });

  if (!props.exercises || props.exercises.length === 0) {
    console.log("No exercises to filter, returning empty array");
    return [];
  }

  let filtered = [...props.exercises];
  console.log("Starting with", filtered.length, "exercises");

  // Textsuche anwenden, wenn vorhanden
  if (props.searchQuery && props.searchQuery.trim().length > 0) {
    const searchTerms = props.searchQuery.toLowerCase().trim().split(/\s+/);

    filtered = filtered.filter((exercise) => {
      const name = (exercise.Name || "").toLowerCase();
      const description = (exercise.Description || "").toLowerCase();

      // Alle Suchbegriffe müssen in Name oder Beschreibung vorkommen
      return searchTerms.every((term) => name.includes(term) || description.includes(term));
    });
    console.log("Nach Textsuche:", filtered.length, "Übungen übrig");
  }

  // Kategoriefilter nur anwenden, wenn aktive Filter vorhanden sind
  if (hasActiveFilters.value) {
    filtered = filtered.filter((exercise) => {
      // Sicherstellen, dass die Arrays existieren
      const categories = exercise.categories || [];
      const focusareas = exercise.focusareas || [];
      const playerlevels = exercise.playerlevels || [];

      // Wenn keine Filter in einer Kategorie ausgewählt sind, gilt diese als erfüllt
      const categoryMatch = activeFilters.value.categories.length === 0 || categories.some((cat) => activeFilters.value.categories.includes(cat.id));

      const focusMatch = activeFilters.value.focusAreas.length === 0 || focusareas.some((focus) => activeFilters.value.focusAreas.includes(focus.id));

      const levelMatch = activeFilters.value.levels.length === 0 || playerlevels.some((level) => activeFilters.value.levels.includes(level.id));

      return categoryMatch && focusMatch && levelMatch;
    });
    console.log("Nach Kategoriefilter:", filtered.length, "Übungen übrig");
  }

  return filtered;
});

// Beobachte Änderungen der gefilterten Übungen
watch(
  filteredExercises,
  (newValue) => {
    emit("update:filteredExercises", newValue);
  },
  { immediate: true }
);

// Beobachte Änderungen der Props (Übungen oder Suchbegriff)
watch(
  [() => props.exercises, () => props.searchQuery],
  ([newExercises, newSearchQuery]) => {
    console.log("Props changed:", { exercises: newExercises?.length, searchQuery: newSearchQuery });
    if (newExercises && newExercises.length > 0) {
      emit("update:filteredExercises", filteredExercises.value);
    }
  },
  { immediate: true }
);

// Lade Filter-Optionen
const loadCategories = async () => {
  try {
    const response = await api.get("/categories");
    if (response?.data) {
      categories.value = response.data.map((cat) => ({
        documentId: cat.documentId,
        Name: cat.Name,
        id: cat.id,
      }));
    }
  } catch (error) {
    console.error("Error loading categories:", error);
  }
};

const loadFocusAreas = async () => {
  try {
    const response = await api.get("/focusareas");
    if (response?.data) {
      focusAreas.value = response.data.map((focus) => ({
        documentId: focus.documentId,
        Name: focus.Name,
        id: focus.id,
      }));
    }
  } catch (error) {
    console.error("Error loading focus areas:", error);
  }
};

const loadPlayerLevels = async () => {
  try {
    const response = await api.get("/playerlevels");
    if (response?.data) {
      playerLevels.value = response.data.map((level) => ({
        documentId: level.documentId,
        Name: level.Name,
        id: level.id,
      }));
    }
  } catch (error) {
    console.error("Error loading player levels:", error);
  }
};

// Initialisierung
onMounted(async () => {
  console.log("ExerciseFilter mounted, loading data...");
  await Promise.all([loadCategories(), loadFocusAreas(), loadPlayerLevels()]);
  console.log("Initial exercises:", props.exercises);
  console.log("Initial filtered exercises:", filteredExercises.value);
});
</script>

<style>
/* Filter Panel Styles */
.filter-section-container :deep(.p-panel) {
  background: rgba(255, 255, 255, 0.05);
  border-radius: var(--border-radius);
}

.filter-section-container :deep(.p-panel-header) {
  background: transparent;
  border: none;
  color: var(--text-color);
  padding: var(--spacing-md);
  cursor: pointer;
}

.filter-section-container :deep(.p-panel-content) {
  background: transparent;
  border: none;
  padding: 0;
  color: var(--text-color);
}

/* Checkbox Styles */
.filter-checkbox-container {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  cursor: pointer;
  width: 100%;
  padding: var(--spacing-xs);
  border-radius: var(--border-radius-sm);
  transition: background-color 0.2s;
}

.filter-checkbox-container:hover {
  background: rgba(255, 255, 255, 0.1);
}

.filter-checkbox-label {
  color: var(--text-color);
  cursor: pointer;
  user-select: none;
}

/* Active Filters Styles */
.active-filters {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--spacing-sm);
  padding: var(--spacing-sm);
  background: rgba(255, 255, 255, 0.05);
  border-radius: var(--border-radius);
}

.active-filters-content {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-sm);
  flex: 1;
}

.active-filter-tag {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  padding: var(--spacing-xs) var(--spacing-sm);
  background: rgba(255, 255, 255, 0.1);
  border-radius: var(--border-radius-sm);
}

.filter-tag-label {
  font-weight: bold;
  color: var(--primary-color);
}

.filter-tag-value {
  max-width: 200px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.clear-filter {
  cursor: pointer;
  padding: 2px;
  border-radius: 50%;
  transition: background-color 0.2s;
}

.clear-filter:hover {
  background-color: rgba(255, 255, 255, 0.1);
}

/* Grid Classes (nur falls die globalen noch nicht greifen) */
.md\:grid-cols-3 {
  @media (min-width: 768px) {
    grid-template-columns: repeat(3, 1fr);
  }
}
</style>
