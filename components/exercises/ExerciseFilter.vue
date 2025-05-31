<template>
  <div class="filter-section-container mb-lg">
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

/* Grid Classes (nur falls die globalen noch nicht greifen) */
.md\:grid-cols-3 {
  @media (min-width: 768px) {
    grid-template-columns: repeat(3, 1fr);
  }
}
</style>
