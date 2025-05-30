<template>
  <div class="exercise-filter">
    <Panel header="Filter" :toggleable="true" :collapsed="true">
      <div class="filter-section">
        <div class="filter-group">
          <h3>Kategorien</h3>
          <div class="filter-options">
            <div v-for="category in categories" :key="category.id" class="filter-option">
              <div class="p-field-checkbox">
                <Checkbox v-model="activeFilters.categories" :value="category.id" :inputId="'category-' + category.id" name="category" />
                <label :for="'category-' + category.id" class="p-checkbox-label">{{ category.Name }}</label>
              </div>
            </div>
          </div>
        </div>

        <div class="filter-group">
          <h3>Schwerpunkte</h3>
          <div class="filter-options">
            <div v-for="focus in focusAreas" :key="focus.id" class="filter-option">
              <div class="p-field-checkbox">
                <Checkbox v-model="activeFilters.focusAreas" :value="focus.id" :inputId="'focus-' + focus.id" name="focus" />
                <label :for="'focus-' + focus.id" class="p-checkbox-label">{{ focus.Name }}</label>
              </div>
            </div>
          </div>
        </div>

        <div class="filter-group">
          <h3>Spielerniveau</h3>
          <div class="filter-options">
            <div v-for="level in playerLevels" :key="level.id" class="filter-option">
              <div class="p-field-checkbox">
                <Checkbox v-model="activeFilters.levels" :value="level.id" :inputId="'level-' + level.id" name="level" />
                <label :for="'level-' + level.id" class="p-checkbox-label">{{ level.Name }}</label>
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
});

const emit = defineEmits(["update:filteredExercises"]);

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

// Gefilterte Übungen
const filteredExercises = computed(() => {
  console.log("Filtering exercises with:", {
    exercises: props.exercises?.length || 0,
    activeFilters: activeFilters.value,
  });

  if (!props.exercises || props.exercises.length === 0) {
    console.log("No exercises to filter, returning empty array");
    return [];
  }

  let filtered = [...props.exercises];
  console.log("Starting with", filtered.length, "exercises");

  const hasActiveFilters = activeFilters.value.categories.length > 0 || activeFilters.value.focusAreas.length > 0 || activeFilters.value.levels.length > 0;

  if (!hasActiveFilters) {
    console.log("No active filters, returning all exercises:", filtered.length);
    return filtered;
  }

  // Debug: Liste aller Übungs-IDs vor der Filterung
  console.log("Übungs-IDs vor Filter:", filtered.map((ex) => ex.id).join(", "));

  filtered = filtered.filter((exercise) => {
    // Sicherstellen, dass die Arrays existieren
    const categories = exercise.categories || [];
    const focusareas = exercise.focusareas || [];
    const playerlevels = exercise.playerlevels || [];

    // Wenn keine Filter in einer Kategorie ausgewählt sind, gilt diese als erfüllt
    const categoryMatch = activeFilters.value.categories.length === 0 || categories.some((cat) => activeFilters.value.categories.includes(cat.id));

    const focusMatch = activeFilters.value.focusAreas.length === 0 || focusareas.some((focus) => activeFilters.value.focusAreas.includes(focus.id));

    const levelMatch = activeFilters.value.levels.length === 0 || playerlevels.some((level) => activeFilters.value.levels.includes(level.id));

    const result = categoryMatch && focusMatch && levelMatch;

    // Detailliertes Logging für gefilterte Übungen
    if (!result) {
      console.log(`Übung ${exercise.Name} (ID: ${exercise.id}) wurde HERAUSGEFILTERT`, {
        categoryMatch,
        focusMatch,
        levelMatch,
        categories: categories.map((c) => c.id),
        focusareas: focusareas.map((f) => f.id),
        playerlevels: playerlevels?.map((p) => p.id),
        activeFilters: {
          categories: activeFilters.value.categories,
          focusAreas: activeFilters.value.focusAreas,
          levels: activeFilters.value.levels,
        },
      });
    }

    return result;
  });

  console.log("Nach Filter:", filtered.length, "Übungen übrig");
  console.log("Übungs-IDs nach Filter:", filtered.map((ex) => ex.id).join(", "));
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

// Beobachte Änderungen der Props
watch(
  () => props.exercises,
  (newValue) => {
    console.log("Exercises prop changed:", newValue);
    if (newValue && newValue.length > 0) {
      console.log("Sample Exercise:", newValue[0]);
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

<style scoped>
.exercise-filter {
  margin-bottom: 1rem;
}

:deep(.p-panel) {
  background: rgb(255, 255, 255, 0.1);
  border-radius: var(--border-radius);
}

:deep(.p-panel .p-panel-header) {
  background: transparent;
  border: none;
  color: var(--text-color);
  padding: 1rem;
  cursor: pointer;
}

:deep(.p-panel-header-icon) {
  color: var(--text-color);
}

:deep(.p-panel-title) {
  color: var(--text-color);
}

:deep(.p-panel .p-panel-content) {
  background: transparent;
  border: none;
  padding: 0 1rem 1rem 1rem;
  color: var(--text-color) !important;
}

:deep(.p-panel-header-text) {
  color: var(--surface-0) !important;
}

:deep(.p-panel-icons) {
  color: var(--surface-0) !important;
}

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
  color: var(--text-color) !important;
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

.p-field-checkbox {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
  width: 100%;
  padding: 0.5rem;
  border-radius: var(--border-radius);
  transition: background-color 0.2s;
}

.p-field-checkbox:hover {
  background: rgba(255, 255, 255, 0.1);
}

.filter-label {
  color: var(--text-color) !important;
  cursor: pointer;
  user-select: none;
  margin-left: 0.5rem;
  font-size: 0.9rem;
}

:deep(.p-checkbox) {
  cursor: pointer !important;
  width: 20px !important;
  height: 20px !important;
  margin-right: 0.5rem;
}

:deep(.p-checkbox .p-checkbox-box) {
  width: 20px !important;
  height: 20px !important;
  border-radius: 4px !important;
  border: 2px solid var(--surface-300) !important;
  cursor: pointer !important;
  background: var(--surface-900) !important;
}

:deep(.p-checkbox .p-checkbox-box.p-highlight) {
  border-color: var(--primary-color) !important;
  background: var(--primary-color) !important;
}

:deep(.p-checkbox .p-checkbox-box .p-checkbox-icon) {
  font-size: 14px !important;
  color: var(--surface-0) !important;
}

:deep(.p-checkbox-label) {
  cursor: pointer !important;
  color: var(--text-color) !important;
}

:deep(.p-checkbox-box) {
  cursor: pointer !important;
}

:deep(.p-checkbox-input) {
  cursor: pointer !important;
}

@media (max-width: 768px) {
  .filter-section {
    grid-template-columns: 1fr;
  }
}
</style>
