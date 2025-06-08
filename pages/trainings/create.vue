<template>
  <div class="wizard-container">
    <h1 class="wizard-title">Training erstellen</h1>

    <!-- Steps Indicator -->
    <Steps :model="steps" :activeIndex="currentStep" />

    <!-- Step 1: Übungen -->
    <div v-if="currentStep === 0" class="step-content">
      <div class="exercises-selection">
        <div class="available-exercises">
          <ClientOnly>
            <ExerciseFilter :exercises="exercisesData || []" @update:filteredExercises="filteredExercises = $event" />
          </ClientOnly>
          <div class="exercises-grid">
            <div v-for="exercise in filteredExercises" :key="exercise.id" class="exercise-select-card" @click="selectExercise(exercise)">
              <div class="card-header">
                <div class="title-container">
                  <span class="card-title">{{ exercise.Name }}</span>
                </div>
                <div class="card-meta">
                  <span class="meta-tag time-badge">{{ exercise.Minutes }} Min.</span>
                  <i class="pi pi-info-circle info-icon" @click.stop="showDescription(exercise)" v-tooltip="'Beschreibung anzeigen'" />
                </div>
              </div>
              <div class="card-tags">
                <span v-for="category in exercise.categories" :key="category.id" class="meta-tag category-tag">
                  {{ category.Name }}
                </span>
                <span v-for="focus in exercise.focusareas" :key="focus.id" class="meta-tag focus-tag">
                  {{ focus.Name }}
                </span>
                <span v-for="level in exercise.playerlevels" :key="level.id" class="meta-tag level-tag">
                  {{ level.Name }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div class="selected-exercises">
          <h3>
            Ausgewählte Übungen
            <span class="time-info" :class="{ 'time-warning': totalTime > 120 }"> {{ totalTime }} Min <small v-if="totalTime > 120">(Hinweis: Übliche Trainingsdauer ist 120 Min)</small> </span>
          </h3>

          <Button label="Weiter" icon="pi pi-arrow-right" iconPos="right" class="next-button" :disabled="!canProceed" @click="currentStep++" />

          <div v-if="selectedExercises.length === 0" class="empty-selection">Klicke auf Übungen um sie hinzuzufügen</div>

          <div v-else class="selected-list">
            <draggable v-model="selectedExercises" item-key="id" handle=".handle" @end="updateOrder">
              <template #item="{ element, index }">
                <div class="selected-exercise">
                  <i class="pi pi-bars handle"></i>
                  <div class="exercise-info">
                    <span class="exercise-number">{{ index + 1 }}</span>
                    <span>{{ element.Name }}</span>
                  </div>
                  <span class="time-badge">{{ element.Minutes }} Min.</span>
                  <Button icon="pi pi-times" severity="danger" text @click="removeExercise(element)" aria-label="Übung entfernen" />
                </div>
              </template>
            </draggable>
          </div>
        </div>
      </div>
    </div>

    <!-- Step 2: Details -->
    <div v-if="currentStep === 1" class="step-content">
      <form @submit.prevent="saveTraining" class="training-form">
        <div class="form-group">
          <label for="name">Titel*</label>
          <InputText id="name" v-model="trainingDetails.name" required class="w-full" />
        </div>

        <div class="form-group">
          <label for="date">Datum*</label>
          <Calendar id="date" v-model="trainingDetails.date" required class="w-full" dateFormat="dd.mm.yy" />
        </div>

        <div class="form-group">
          <label for="description">Beschreibung</label>
          <Textarea id="description" v-model="trainingDetails.description" rows="5" class="w-full" autoResize />
        </div>
      </form>
    </div>

    <!-- Navigation -->
    <div class="wizard-actions">
      <Button v-if="currentStep > 0" label="Zurück" @click="currentStep--" class="p-button-secondary" />
      <Button v-if="currentStep === 1" label="Speichern" @click="saveTraining" :disabled="!canSave" />
    </div>

    <Dialog v-model:visible="descriptionDialog.visible" :header="descriptionDialog.exercise?.Name" modal class="description-dialog">
      <div class="dialog-content" v-html="descriptionDialog.exercise?.Description || 'Keine Beschreibung verfügbar'"></div>
    </Dialog>
  </div>
</template>

<script setup>
import Textarea from "primevue/textarea";
import draggable from "vuedraggable";
import { ref, computed, defineComponent, onMounted } from "vue";
import Steps from "primevue/steps";
import Button from "primevue/button";
import Panel from "primevue/panel";
import FilterSection from "~/components/filters/FilterSection.vue";
import InputText from "primevue/inputtext";
import Calendar from "primevue/calendar";
import Dialog from "primevue/dialog";
import { useAuthStore } from "~/stores/auth";

definePageMeta({
  middleware: 'trainer-auth'
})
import Tooltip from "primevue/tooltip";
import { api } from "~/services/api";
import { useToast } from "primevue/usetoast";
import ExerciseFilter from "~/components/exercises/ExerciseFilter.vue";

const vtooltip = Tooltip;

// Wizard Steps
const steps = [{ label: "Übungen auswählen" }, { label: "Details" }];
const currentStep = ref(0);
const authStore = useAuthStore();
const route = useRoute();

// Überprüfe Auth-Status
const checkAuth = () => {
  console.log("Training Create - Auth Store Status:", {
    isAuthenticated: authStore.isAuthenticated,
    token: authStore.token,
    user: authStore.user,
  });

  if (!authStore.isAuthenticated) {
    console.log("User not authenticated, redirecting to login");
    navigateTo("/login");
    return;
  }
};

// Lade Template-Training wenn vorhanden
const loadTemplateTraining = async () => {
  const templateId = route.query.template;
  if (!templateId) return;

  try {
    const response = await api.get(
      `/trainings/${templateId}?populate[exercises][populate][0]=Steps&populate[exercises][populate][1]=Steps.Image&populate[exercises][populate][2]=categories&populate[exercises][populate][3]=focusareas&populate[players]=*`
    );

    if (response.data) {
      // Setze die Übungen aus dem Template
      selectedExercises.value = response.data.exercises || [];

      // Setze den Namen als "Kopie von [Original]"
      trainingDetails.value.name = `Kopie von ${response.data.Name}`;

      // Setze das Datum auf heute
      trainingDetails.value.date = new Date();

      // Kopiere die Beschreibung
      trainingDetails.value.description = response.data.Description || "";
    }
  } catch (error) {
    console.error("Error loading template training:", error);
    toast.add({
      severity: "error",
      summary: "Fehler",
      detail: "Vorlage konnte nicht geladen werden",
      life: 3000,
    });
  }
};

// Initialisierung
onMounted(async () => {
  checkAuth();
  if (authStore.isAuthenticated) {
    await loadExercises();
    await loadTemplateTraining();
  }

  // Prüfe ob Übungen aus einer methodischen Reihe übergeben wurden
  const exercisesFromQuery = route.query.exercises;
  const fromMethodicalSeries = route.query.fromMethodicalSeries;

  if (exercisesFromQuery) {
    try {
      const exercises = JSON.parse(String(exercisesFromQuery));
      selectedExercises.value = exercises;

      // Setze den Namen des Trainings wenn es aus einer methodischen Reihe kommt
      if (fromMethodicalSeries) {
        trainingDetails.value.name = `Training aus ${fromMethodicalSeries}`;
      }

      toast.add({
        severity: "success",
        summary: "Übungen geladen",
        detail: `${exercises.length} Übungen aus der methodischen Reihe wurden übernommen`,
        life: 3000,
      });
    } catch (error) {
      console.error("Fehler beim Laden der Übungen aus Query:", error);
      toast.add({
        severity: "error",
        summary: "Fehler",
        detail: "Die Übungen konnten nicht geladen werden",
        life: 3000,
      });
    }
  }
});

// Übungen
const selectedExercises = ref([]);
const activeFilters = ref({
  categories: [],
  focusAreas: [],
  levels: [],
});

const exercisesData = ref(null);
const filteredExercises = ref([]);
const trainingDetails = ref({
  name: "",
  date: new Date(),
  description: "",
});

// Lade verfügbare Übungen
const loadExercises = async () => {
  try {
    const response = await api.get("/exercises?populate=*");
    console.log("Raw Exercises Response:", response);
    exercisesData.value = response.data
      .map((item) => ({
        ...item,
        id: item.id,
        documentId: item.documentId,
        Name: item.Name,
        Minutes: item.Minutes,
        Description: item.Description,
        categories: item.categories || [],
        focusareas: item.focusareas || [],
        playerlevels: item.playerlevels || [],
      }))
      .filter((exercise) => !exercise.deleted);

    // Initial die ungefilterten Übungen anzeigen
    filteredExercises.value = exercisesData.value;

    console.log("Processed Exercises:", exercisesData.value);
    console.log("Sample Exercise Categories:", exercisesData.value[0]?.categories);
    console.log("Sample Exercise Focus Areas:", exercisesData.value[0]?.focusareas);
    console.log("Sample Exercise Player Levels:", exercisesData.value[0]?.playerlevels);
  } catch (error) {
    console.error("Error loading exercises:", error);
  }
};

// Berechnete Gesamtzeit
const totalTime = computed(() => {
  return selectedExercises.value.reduce((total, exercise) => total + (exercise.Minutes || 0), 0);
});

// Validierung
const canProceed = computed(() => {
  return selectedExercises.value.length > 0;
});

const canSave = computed(() => {
  return trainingDetails.value.name && trainingDetails.value.date && selectedExercises.value.length > 0;
});

// Event Handler für Filter-Änderungen
const handleFilterChange = (filters) => {
  console.log("Empfangene Filter:", filters);
  activeFilters.value = {
    categories: filters.categories || [],
    focusAreas: filters.focusAreas || [],
    levels: filters.levels || [],
  };
  console.log("Aktive Filter nach Update:", activeFilters.value);
  console.log("Verfügbare Übungen:", exercisesData.value);
  console.log("Gefilterte Übungen:", filteredExercises.value);
};

const selectExercise = (exercise) => {
  if (!selectedExercises.value.find((e) => e.id === exercise.id)) {
    selectedExercises.value.push(exercise);
  }
};

const removeExercise = (exercise) => {
  selectedExercises.value = selectedExercises.value.filter((e) => e.id !== exercise.id);
};

// Implement updateOrder function that was missing
const updateOrder = () => {
  console.log("Reordering exercises:", selectedExercises.value);
};

const saveTraining = async () => {
  try {
    const authStore = useAuthStore();

    // Club-ID für API-Anfrage vorbereiten und prüfen
    let activeClubId = authStore.activeClub?.id;

    if (!authStore.activeClubDocumentId) {
      console.log("Club-Status:", {
        activeClubDocumentId: authStore.activeClubDocumentId,
        activeClub: authStore.activeClub,
        userClubs: authStore.userClubs,
      });

      // Prüfen, ob überhaupt Clubs verfügbar sind
      if (!authStore.userClubs || authStore.userClubs.length === 0) {
        // Versuche, die Clubs neu zu laden
        await authStore.loadUserClubs();

        // Prüfe erneut nach dem Laden
        if (authStore.userClubs.length === 0) {
          toast.add({
            severity: "error",
            summary: "Fehler",
            detail: "Es sind keine Clubs verfügbar. Bitte kontaktieren Sie den Administrator.",
            life: 5000,
          });
          return;
        }
      }

      // Automatisch den ersten Club auswählen, wenn vorhanden
      if (authStore.userClubs.length > 0) {
        const firstClub = authStore.userClubs[0];
        console.log("Wähle automatisch den ersten Club:", firstClub);

        // Club setzen ohne Seitenneuladen
        authStore.activeClubDocumentId = firstClub.documentId;
        localStorage.setItem("activeClubDocumentId", firstClub.documentId);

        // Club-ID für die aktuelle Anfrage setzen
        activeClubId = firstClub.id;

        toast.add({
          severity: "info",
          summary: "Club ausgewählt",
          detail: `Der Club "${firstClub.Name}" wurde automatisch ausgewählt.`,
          life: 3000,
        });
      } else {
        toast.add({
          severity: "error",
          summary: "Fehler",
          detail: "Bitte wählen Sie zuerst einen Club aus",
          life: 3000,
        });
        return;
      }
    }

    // Sicherstellen, dass activeClubId verfügbar ist
    if (!activeClubId && authStore.activeClub) {
      activeClubId = authStore.activeClub.id;
    }

    // Fehler ausgeben, wenn keine Club-ID verfügbar ist
    if (!activeClubId) {
      toast.add({
        severity: "error",
        summary: "Fehler",
        detail: "Keine Club-ID verfügbar. Bitte wählen Sie erneut einen Club aus.",
        life: 3000,
      });
      return;
    }

    // Korrekte Datenstruktur für Strapi v5
    const trainingData = {
      data: {
        Name: trainingDetails.value.name,
        Date: trainingDetails.value.date,
        Description: trainingDetails.value.description || "",
        training_status: "draft", // korrekte Feldbezeichnung laut API-Antwort
        clubs: activeClubId ? [activeClubId] : [], // leeres Array, falls keine Club-ID verfügbar ist
        exercises: selectedExercises.value.map((exercise) => exercise.id),
      },
    };

    console.log("Aktueller Club-Status:", {
      activeClubDocumentId: authStore.activeClubDocumentId,
      activeClub: authStore.activeClub,
      activeClubId: activeClubId,
      clubs: activeClubId ? [activeClubId] : [],
    });

    console.log("Speichere Training mit korrigierter Datenstruktur:", trainingData);

    const response = await api.post("/trainings", trainingData);
    if (response?.data) {
      toast.add({
        severity: "success",
        summary: "Erfolg",
        detail: "Training wurde erfolgreich erstellt",
        life: 3000,
      });
      navigateTo("/trainings");
    }
  } catch (error) {
    console.error("Error creating training:", error);
    toast.add({
      severity: "error",
      summary: "Fehler",
      detail: error.message || "Training konnte nicht erstellt werden",
      life: 5000,
    });
  }
};

const descriptionDialog = ref({
  visible: false,
  exercise: null,
});

const showDescription = (exercise) => {
  descriptionDialog.value = {
    visible: true,
    exercise,
  };
};

const toast = useToast();

// Hydration-Fix: Stelle sicher, dass clientseitige und serverseitige Renderung übereinstimmen
const mounted = ref(false);
onMounted(() => {
  mounted.value = true;
});
</script>

<style scoped>
.wizard-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1.5rem;
  color: var(--surface-0);
  min-height: calc(100vh - 80px);
}

.wizard-title {
  color: var(--primary-color);
  font-size: 1.75rem;
  font-weight: 600;
  margin-bottom: 2rem;
}

/* Steps Styling */
:deep(.p-steps) {
  background: var(--surface-0);
  margin-bottom: 2rem;
}

:deep(.p-steps .p-steps-item .p-menuitem-link) {
  background: var(--surface-0);
}

:deep(.p-steps .p-steps-item.p-highlight .p-steps-number) {
  background: var(--primary-color);
  color: var(--surface-0);
}

/* Content Layout */

.step-content {
  background: var(--surface-card);
  border-radius: var(--border-radius);
  padding: 1.5rem;
  margin-bottom: 2rem;
  border: 1px solid var(--surface-border);
}

.exercises-selection {
  display: flex;
  gap: 2rem;
}

.available-exercises {
  flex: 2;
}

.selected-exercises {
  flex: 1;
  background: var(--surface-section);
  border-radius: var(--border-radius);
  padding: 1rem;
  min-height: 400px;
  border: 1px solid var(--surface-border);
  position: sticky;
  top: 1rem;
  max-height: calc(100vh - 2rem);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.exercises-grid {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  margin-top: 0.5rem;
}

.exercise-select-card {
  background: var(--surface-800);
  padding: 0.75rem;
  cursor: pointer;
  transition: all 0.2s;
  border: 1px solid var(--surface-600);
  border-radius: var(--border-radius);
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.exercise-select-card:hover {
  background: var(--surface-700);
  border-color: var(--primary-400);
  transform: translateX(4px);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  padding: 0;
}

.title-container {
  display: flex;
  align-items: center;
  flex: 1;
  padding: 0;
}

.card-title {
  font-weight: 500;
  color: var(--surface-0);
  font-size: 0.95rem;
}

.card-meta {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0;
}

.card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  padding: 0;
  margin: 0;
}

.meta-tag {
  font-size: 0.75rem;
  padding: 0.15rem 0.5rem;
  border-radius: 0.25rem;
  white-space: nowrap;
}

.category-tag {
  background: var(--surface-600);
  color: var(--surface-0);
  border: 1px solid var(--surface-500);
}

.focus-tag {
  background: var(--primary-900);
  color: var(--primary-200);
  border: 1px solid var(--primary-400);
}

.level-tag {
  background: var(--teal-900);
  color: var(--teal-200);
  border: 1px solid var(--teal-400);
}

.info-icon {
  color: var(--surface-0);
  cursor: pointer;
  font-size: 0.85rem;
  transition: all 0.2s;
  opacity: 0.7;
  padding: 0.15rem;
  border-radius: 50%;
  background: var(--primary-600);
  width: 18px;
  height: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--primary-400);
  flex-shrink: 0;
  margin-left: 0.25rem;
}

.info-icon:hover {
  opacity: 1;
  background: var(--primary-500);
  border-color: var(--primary-300);
}

/* Selected Exercises Styling */
.selected-exercises h3 {
  color: var(--text-color);
  font-size: 1.2rem;
  margin: 0;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--surface-700);
  position: sticky;
  top: 0;
  background: var(--surface-section);
  z-index: 1;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.next-button {
  align-self: flex-end;
  margin: 0.5rem 0;
}

.time-info {
  font-size: 0.9rem;
  color: var(--text-color);
  white-space: nowrap;
}

.time-info small {
  opacity: 0.8;
}

.time-warning small {
  color: var(--yellow-200);
}

.empty-selection {
  color: var(--text-color);
  text-align: center;
  padding: 2rem;
  font-style: italic;
}

.selected-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  flex: 1;
  overflow-y: auto;
  min-height: 100px;
  margin: 0.5rem 0;
}

.selected-exercise {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: var(--surface-700);
  padding: 0.75rem;
  border-radius: var(--border-radius);
  gap: 1rem;
  border: 1px solid var(--surface-600);
  color: var(--surface-0);
}

.exercise-info {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex: 1;
  color: var(--surface-0);
}

.exercise-number {
  background: var(--primary-color);
  color: var(--primary-color-text);
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9rem;
  font-weight: 600;
}

.handle {
  cursor: move;
  color: var(--surface-200);
}

/* Form Styling */
.training-form {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.form-group label {
  color: var(--surface-0);
  font-weight: 500;
}

:deep(.p-inputtext),
:deep(.p-calendar),
:deep(.p-textarea) {
  background: var(--surface-overlay) !important;
  border: 1px solid var(--surface-border) !important;
  color: var(--text-color) !important;
}

:deep(.p-inputtext:enabled:focus) {
  border-color: var(--primary-color) !important;
  box-shadow: 0 0 0 1px var(--primary-color) !important;
}

:deep(.p-calendar .p-datepicker) {
  background: var(--surface-800);
  border-color: var(--surface-700);
}

/* Navigation */
.wizard-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  margin-top: 2rem;
}

/* Filter Panel Overrides */
:deep(.p-panel) {
  background: var(--surface-800);
  border: 1px solid var(--surface-600);
  margin-bottom: 1rem;
}

:deep(.p-panel .p-panel-header) {
  background: var(--surface-900);
  color: var(--surface-0);
  border-bottom: 1px solid var(--surface-600);
  padding: 1rem;
}

:deep(.p-panel .p-panel-content) {
  background: var(--surface-800);
  color: var(--surface-0);
  padding: 1rem;
}

/* MultiSelect Styling */
:deep(.p-multiselect) {
  background: var(--surface-900);
  border: 1px solid var(--surface-600);
}

:deep(.p-multiselect:not(.p-disabled):hover) {
  border-color: var(--primary-400);
}

:deep(.p-multiselect.p-focus) {
  border-color: var(--primary-color);
  box-shadow: 0 0 0 1px var(--primary-color);
}

:deep(.p-multiselect-label) {
  color: var(--surface-0);
}

:deep(.p-multiselect-trigger) {
  color: var(--surface-0);
}

/* MultiSelect Panel/Dropdown */
:deep(.p-multiselect-panel) {
  background: var(--surface-800);
  border: 1px solid var(--surface-600);
}

:deep(.p-multiselect-items) {
  padding: 0.5rem 0;
}

:deep(.p-multiselect-item) {
  color: var(--surface-0);
  padding: 0.75rem 1rem;
}

:deep(.p-multiselect-item:hover) {
  background: var(--surface-700);
}

:deep(.p-multiselect-item.p-highlight) {
  background: var(--primary-700);
  color: var(--surface-0);
}

/* Filter Labels */
:deep(.filter-section label) {
  color: var(--surface-0);
  font-weight: 500;
  margin-bottom: 0.5rem;
  display: block;
}

/* Filter Groups */
:deep(.filter-group) {
  margin-bottom: 1rem;
}

/* Selected Items */
:deep(.p-multiselect-token) {
  background: var(--primary-700);
  color: var(--surface-0);
}

:deep(.p-multiselect-token-icon) {
  color: var(--surface-0);
}

/* Empty Message */
:deep(.p-multiselect-empty-message) {
  color: var(--surface-200);
  padding: 0.75rem 1rem;
}

/* Header der Filter */
:deep(.p-panel-header-icon) {
  color: white;
}

:deep(.p-panel-header-icon:hover) {
  background: var(--surface-700);
  color: var(--primary-400);
}

/* Responsive */
@media (max-width: 768px) {
  .exercises-selection {
    flex-direction: column;
  }

  .selected-exercises {
    min-height: 200px;
  }

  .wizard-actions {
    flex-direction: column;
  }

  .wizard-actions .p-button {
    width: 100%;
  }
}

.title-container {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.info-icon {
  color: var(--surface-0);
  cursor: pointer;
  font-size: 1.1rem;
  transition: all 0.2s;
  opacity: 1;
  padding: 0.3rem;
  border-radius: 50%;
  background: var(--primary-600);
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--primary-400);
}

.info-icon:hover {
  background: var(--primary-500);
  border-color: var(--primary-300);
  color: var(--surface-0);
}

:deep(.description-dialog) {
  max-width: 500px;
}

:deep(.description-dialog .p-dialog-header) {
  background: var(--surface-800);
  color: var(--surface-0);
  border-bottom: 1px solid var(--surface-600);
}

:deep(.description-dialog .p-dialog-content) {
  background: var(--surface-800);
  color: var(--surface-0);
  padding: 1.5rem;
}

.dialog-content {
  color: white;
  white-space: pre-line;
  line-height: 1.6;
}

:deep(.dialog-content p) {
  color: var(--surface-0);
  margin-bottom: 1rem;
}

:deep(.dialog-content ul, .dialog-content ol) {
  color: var(--surface-0);
  margin: 1rem 0;
  padding-left: 1.5rem;
}

:deep(.dialog-content li) {
  color: var(--surface-0);
  margin-bottom: 0.5rem;
}

.time-warning {
  color: var(--red-400);
}

/* Filter Layout */
:deep(.filter-section) {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
}

:deep(.p-multiselect) {
  display: flex;
  align-items: center;
  min-height: 40px;
}

:deep(.filter-group) {
  margin-bottom: 0;
}

:deep(.filter-group label) {
  margin-bottom: 0.25rem;
}

:deep(.p-multiselect-label-container) {
  flex: 1;
}

:deep(.p-multiselect-items-wrapper) {
  max-height: 200px !important;
}

:deep(.p-multiselect-item) {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

:deep(.p-checkbox) {
  margin-right: 0.5rem;
  display: flex;
  align-items: center;
}

:deep(.p-checkbox .p-checkbox-box) {
  display: flex;
  align-items: center;
  justify-content: center;
}

:deep(.p-checkbox .p-checkbox-input) {
  display: none;
}

:deep(.p-multiselect-label) {
  display: flex;
  align-items: center;
}

/* Responsive */
@media (max-width: 768px) {
  :deep(.filter-section) {
    grid-template-columns: 1fr;
  }
}

.exercise-details {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.exercise-name {
  color: var(--surface-0);
}

.exercise-time {
  background: var(--primary-600);
  color: var(--surface-0);
  padding: 0.25rem 0.75rem;
  border-radius: 1rem;
  font-size: 0.875rem;
  white-space: nowrap;
  font-weight: 500;
}

/* Optional: Hover-Effekt für bessere Konsistenz */
.selected-exercise:hover .exercise-time {
  background: var(--primary-500);
}

/* Filter Panel Styles */
:deep(.p-panel) {
  margin-bottom: 2rem;
  background: rgb(255, 255, 255, 0.1);
  border-radius: var(--border-radius);
}

:deep(.p-panel .p-panel-header) {
  background: transparent;
  border: none;
  color: var(--surface-0);
  padding: 1rem;
}

:deep(.p-panel-header-text) {
  color: var(--surface-0);
}

:deep(.filter-title) {
  color: var(--surface-0);
  font-size: 1rem;
  font-weight: 500;
  margin-bottom: 1rem;
}

:deep(.filter-label) {
  color: var(--surface-0);
  cursor: pointer;
}

:deep(.p-checkbox-label) {
  color: var(--surface-0) !important;
}

/* MultiSelect Anpassungen falls verwendet */
:deep(.p-multiselect-label),
:deep(.p-multiselect-trigger),
:deep(.p-multiselect-item) {
  color: var(--surface-0);
}

/* Filter Panel Styles */
:deep(.p-panel) {
  margin-bottom: 2rem;
  background: rgb(255, 255, 255, 0.1);
  border-radius: var(--border-radius);
}

:deep(.p-panel .p-panel-header) {
  background: transparent;
  border: none;
  color: white;
  padding: 1rem;
}

:deep(.p-panel .p-panel-content) {
  background: transparent;
  border: none;
  padding: 0 1rem 1rem 1rem;
}

:deep(.p-panel-icons) {
  color: white;
}

.exercise-filters {
  width: 100%;
}

/* Filter Section Layout */
:deep(.filter-section) {
  display: flex;
  gap: 2rem;
  justify-content: space-between;
}

:deep(.filter-group) {
  flex: 1;
  min-width: 200px;
}

:deep(.filter-title) {
  color: var(--surface-0);
  font-size: 1rem;
  font-weight: 500;
  margin-bottom: 1rem;
}

:deep(.filter-options) {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

:deep(.filter-option) {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

:deep(.filter-label) {
  color: var(--surface-0);
  cursor: pointer;
}

/* Checkbox Styling */
:deep(.p-checkbox) {
  width: 1.25rem;
  height: 1.25rem;
}

:deep(.p-checkbox .p-checkbox-box) {
  background: var(--surface-900);
  border: 1px solid var(--surface-400);
}

:deep(.p-checkbox .p-checkbox-box.p-highlight) {
  background: var(--primary-500);
  border-color: var(--primary-500);
}

/* Responsive */
@media (max-width: 768px) {
  :deep(.filter-section) {
    flex-direction: column;
    gap: 1.5rem;
  }

  :deep(.filter-group) {
    min-width: 100%;
  }
}

/* Filter Panel Styles */
:deep(.filter-section) {
  color: var(--surface-0); /* Basis-Textfarbe auf Weiß */
}

:deep(.filter-group h3) {
  color: white; /* Weiße Überschriften */
  font-weight: 700;
}

:deep(.filter-option label) {
  color: white !important; /* Weiße Labels mit höherer Spezifität */
}

:deep(.p-panel-header-text) {
  color: var(--surface-0); /* Weißer Panel-Header-Text */
}

:deep(.p-checkbox-label) {
  color: var(--surface-0) !important; /* Weiße Checkbox-Labels */
}

/* Falls MultiSelect verwendet wird */
:deep(.p-multiselect-label),
:deep(.p-multiselect-trigger),
:deep(.p-multiselect-item) {
  color: var(--surface-0);
}

.navigation-buttons {
  display: none;
}
</style>
