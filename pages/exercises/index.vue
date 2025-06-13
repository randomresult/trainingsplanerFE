<template>
  <div class="page-container">
    <ConfirmDialog />

    <div class="page-header">
      <h1 class="page-title">
        {{ authStore.isPlayer && authStore.user?.player ? 'Meine Übungen' : 'Übungen' }} 
        {{ filteredExercises?.length ? `(${filteredExercises.length})` : "" }}
      </h1>
      <Button 
        v-if="!authStore.isPlayer || !authStore.user?.player"
        icon="pi pi-plus" 
        class="p-button-rounded p-button-primary" 
        @click="navigateToCreate" 
        aria-label="Übung erstellen" 
      />
    </div>

    <div class="search-container mb-md">
      <InputText v-model="searchQuery" placeholder="Übungen durchsuchen..." class="w-full search-input" aria-label="Übungen durchsuchen" />
    </div>

    <ClientOnly>
      <ExerciseFilter :exercises="exercises || []" :search-query="searchQuery" @update:filteredExercises="filteredExercises = $event" @update:searchQuery="searchQuery = $event" />
    </ClientOnly>

    <div v-if="pending" class="flex flex-col items-center gap-md p-xl">
      <ProgressSpinner />
      <span>Lädt Übungen...</span>
    </div>

    <div v-else-if="error" class="flex flex-col items-center gap-md p-xl text-danger">
      <i class="pi pi-exclamation-triangle text-xl"></i>
      <span>Fehler beim Laden der Übungen: {{ error }}</span>
    </div>

    <div v-if="!filteredExercises?.length && !error && !pending" class="flex flex-col items-center gap-md p-xl text-secondary">
      <i class="pi pi-info-circle text-xl"></i>
      <span>Keine Übungen verfügbar</span>
    </div>

    <!-- Card Layout für Mobile (per CSS-Media Query) -->
    <div v-if="filteredExercises?.length" class="exercise-cards-mobile">
      <div v-for="exercise in filteredExercises" :key="exercise.id" class="exercise-card-mobile">
        <div class="exercise-card-header">
          <span class="exercise-card-title">{{ exercise.Name }}</span>
          <div>
            <Button icon="pi pi-ellipsis-v" class="p-button-text p-button-rounded action-menu-toggle" @click="(e) => toggleActionMenu(e, exercise)" aria-label="Aktionen" />
          </div>
        </div>

        <div class="exercise-card-content">
          <div class="exercise-info-row">
            <Tag :value="`${exercise.Minutes}min`" severity="info" class="exercise-duration" />
            <div class="exercise-categories">
              <Tag v-for="cat in exercise.categories" :key="cat.id" :value="cat.Name" severity="secondary" class="tag-compact" />
            </div>
          </div>

          <div class="exercise-info-row" v-if="exercise.focusareas && exercise.focusareas.length">
            <div class="exercise-focusareas">
              <Tag v-for="focus in exercise.focusareas" :key="focus.id" :value="focus.Name" severity="warning" class="tag-compact" />
            </div>
          </div>

          <div class="exercise-info-row flex justify-between items-center mt-xs">
            <i v-if="exercise.Description" class="pi pi-info-circle text-xs cursor-pointer text-primary" @click="showDescription(exercise)" />
            <i v-if="exercise.videos && exercise.videos.length > 0" class="pi pi-play text-xs cursor-pointer text-success" @click="showVideo(exercise)" />
          </div>
        </div>
      </div>
    </div>

    <!-- Desktop Table Layout -->
    <div v-if="filteredExercises?.length" class="table-container">
      <div class="data-table-responsive">
        <DataTable :value="filteredExercises" :loading="pending" stripedRows showGridlines :paginator="true" :rows="20" :rowsPerPageOptions="[10, 20, 50, 100]" responsiveLayout="stack" breakpoint="960px" class="mb-md">
          <Column header="Info" class="col-icon">
            <template #body="{ data }">
              <i class="pi pi-info-circle cursor-pointer" @click.stop="showDescription(data)" v-tooltip.top="'Beschreibung anzeigen'" />
            </template>
          </Column>

          <Column field="Name" header="Name" sortable class="col-name">
            <template #body="{ data }">
              <div class="flex items-center gap-sm">
                <span class="font-bold">{{ data.Name }}</span>
              </div>
            </template>
          </Column>

          <Column field="Minutes" header="Dauer" sortable class="col-duration">
            <template #body="{ data }">
              <Tag :value="`${data.Minutes} Min`" severity="info" />
            </template>
          </Column>

          <Column field="categories" header="Kategorien" class="col-tags">
            <template #body="{ data }">
              <div class="flex flex-wrap gap-xs">
                <Tag v-for="cat in data.categories" :key="cat.id" :value="cat.Name" severity="secondary" />
              </div>
            </template>
          </Column>

          <Column field="focusareas" header="Schwerpunkte" class="col-tags">
            <template #body="{ data }">
              <div class="flex flex-wrap gap-xs">
                <Tag v-for="focus in data.focusareas" :key="focus.id" :value="focus.Name" severity="warning" />
              </div>
            </template>
          </Column>

          <Column header="Aktionen" class="col-actions">
            <template #body="{ data }">
              <div class="flex flex-wrap gap-xs mobile-button-group">
                <Button icon="pi pi-list" class="p-button-primary p-button-sm" @click="navigateToDetails(data.documentId)" v-tooltip.top="'Details anzeigen'" />
                <Button 
                  v-if="!authStore.isPlayer || !authStore.user?.player"
                  icon="pi pi-pencil" 
                  class="p-button-secondary p-button-sm" 
                  @click="navigateToEdit(data.documentId)" 
                  v-tooltip.top="'Bearbeiten'" 
                />
                <Button 
                  v-if="!authStore.isPlayer || !authStore.user?.player"
                  icon="pi pi-copy" 
                  class="p-button-secondary p-button-sm" 
                  @click="copyExercise(data.documentId)" 
                  v-tooltip.top="'Kopieren'" 
                />
                <Button 
                  v-if="!authStore.isPlayer || !authStore.user?.player"
                  icon="pi pi-trash" 
                  class="p-button-danger p-button-sm" 
                  @click="deleteExercise(data.documentId)" 
                  v-tooltip.top="'Löschen'" 
                />
                <Button 
                  v-if="data.videos && data.videos.length > 0" 
                  icon="pi pi-play" 
                  class="p-button-success p-button-sm" 
                  @click="showVideo(data)" 
                  v-tooltip.top="'Videos ansehen'" 
                />
              </div>
            </template>
          </Column>
        </DataTable>
      </div>
    </div>

    <Dialog v-model:visible="showDescriptionDialog" modal header="Übungsbeschreibung" :style="{ width: '50vw' }" :breakpoints="{ '960px': '75vw', '641px': '90vw' }">
      <template v-if="selectedExercise">
        <h3 class="mb-md">{{ selectedExercise.Name }}</h3>
        <div v-if="selectedExercise.Description" class="description-content" v-html="selectedExercise.Description"></div>
        <div v-else class="text-secondary">Keine Beschreibung verfügbar</div>
      </template>
    </Dialog>

    <Dialog v-model:visible="showVideoDialog" modal :header="selectedExercise?.videos?.length > 1 ? 'Übungsvideos' : 'Übungsvideo'" :style="{ width: '80vw' }" :breakpoints="{ '960px': '75vw', '641px': '90vw' }">
      <div v-if="selectedExercise?.videos && selectedExercise.videos.length > 0" class="videos-container">
        <div v-for="(video, index) in selectedExercise.videos" :key="index" class="video-item">
          <h4 v-if="video.title" class="video-title">{{ video.title }}</h4>
          <div class="aspect-video w-full mb-md">
            <iframe :src="video.url?.replace('watch?v=', 'embed/')" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen class="w-full h-full"></iframe>
          </div>
        </div>
      </div>
    </Dialog>

    <!-- Action Menu für mobile Ansicht -->
    <Menu ref="actionMenu" :model="selectedExerciseForMenu ? getActionMenuItems(selectedExerciseForMenu) : []" :popup="true" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import Card from "primevue/card";
import Button from "primevue/button";
import Panel from "primevue/panel";
import ProgressSpinner from "primevue/progressspinner";
import ExerciseForm from "~/components/exercises/ExerciseForm.vue";
import InputText from "primevue/inputtext";
import { useConfirm } from "primevue/useconfirm";
import ConfirmDialog from "primevue/confirmdialog";
import DataTable from "primevue/datatable";
import Column from "primevue/column";
import Tag from "primevue/tag";
import Dialog from "primevue/dialog";
import { useToast } from "primevue/usetoast";
import { api } from "~/services/api";
import ExerciseFilter from "~/components/exercises/ExerciseFilter.vue";
import Menu from "primevue/menu";
import { useAuthStore } from "~/stores/auth";

const confirm = useConfirm();
const authStore = useAuthStore();
const toast = useToast();
const exercises = ref([]);
const loading = ref(true);
const error = ref(null);
const pending = ref(false);
const actionMenu = ref(null);
const selectedExerciseForMenu = ref(null);

// Filter State
const activeFilters = ref({
  categories: [],
  focusAreas: [],
  levels: [],
});

const searchQuery = ref("");

const loadExercises = async () => {
  pending.value = true;
  try {
    console.log("Lade Übungen...");
    
    // If user is a player, load only their individual exercises
    if (authStore.isPlayer && authStore.user?.player) {
      console.log("Loading exercises for player:", authStore.user.player.documentId);
      
      // Use PWA API for offline-first experience
      const { pwaApi } = await import('~/services/pwa-api')
      const playerResponse = await pwaApi.getPlayer(authStore.user.player.documentId, 'populate[individualExercises][populate][Videos]=*&populate[individualExercises][populate][categories]=*&populate[individualExercises][populate][focusareas]=*');
      
      if (playerResponse?.data?.individualExercises) {
        const mappedExercises = playerResponse.data.individualExercises.map((exercise) => ({
          ...exercise,
          categories: exercise.categories || [],
          focusareas: exercise.focusareas || [],
          videos: exercise.Videos || [],
        }));
        
        exercises.value = mappedExercises.filter((exercise) => exercise.deleted !== true);
        console.log("Player exercises loaded:", exercises.value.length);
      } else {
        exercises.value = [];
        console.log("No individual exercises found for player");
      }
    } else {
      // Load all exercises for trainers/admins
      console.log("Loading all exercises for trainer/admin...");
      const { pwaApi } = await import('~/services/pwa-api')
      const response = await pwaApi.getExercises("populate[Videos]=*&populate[categories]=*&populate[focusareas]=*&pagination[pageSize]=100");
      console.log("API Antwort erhalten. Anzahl Übungen:", response.data.length);

      const mappedExercises = response.data.map((exercise) => ({
        ...exercise,
        categories: exercise.categories || [],
        focusareas: exercise.focusareas || [],
        videos: exercise.Videos || [],
      }));
      console.log("Übungen nach Mapping:", mappedExercises.length);

      exercises.value = mappedExercises.filter((exercise) => exercise.deleted !== true);
      console.log("Übungen nach deleted-Filter:", exercises.value.length);
    }

    // Liste aller IDs zur einfacheren Diagnose
    console.log("Übungs-IDs:", exercises.value.map((ex) => ex.id).join(", "));
  } catch (error) {
    console.error("Error loading exercises:", error);
    error.value = error.message;
    
    // Show different error messages for offline vs online
    const isOnline = navigator?.onLine ?? true
    
    if (!isOnline) {
      toast.add({
        severity: "info",
        summary: "Offline Modus",
        detail: "Du befindest dich im Offline-Modus. Melde dich zuerst online an um Daten zu laden.",
        life: 5000,
      });
    } else {
      toast.add({
        severity: "error", 
        summary: "Fehler",
        detail: "Fehler beim Laden der Übungen",
        life: 3000,
      });
    }
  } finally {
    loading.value = false;
    pending.value = false;
  }
};

// Gefilterte Exercises
const filteredExercises = ref([]);

// Action Menu Items
const getActionMenuItems = (exercise) => {
  const items = [
    {
      label: "Details anzeigen",
      icon: "pi pi-list",
      command: () => navigateToDetails(exercise.documentId),
    },
    {
      label: "Bearbeiten",
      icon: "pi pi-pencil",
      command: () => navigateToEdit(exercise.documentId),
    },
    {
      label: "Kopieren",
      icon: "pi pi-copy",
      command: () => copyExercise(exercise.documentId),
    },
    {
      label: "Löschen",
      icon: "pi pi-trash",
      class: "text-danger",
      command: () => deleteExercise(exercise.documentId),
    },
  ];

  if (exercise.videos && exercise.videos.length > 0) {
    items.push({
      label: exercise.videos.length > 1 ? "Videos ansehen" : "Video ansehen",
      icon: "pi pi-play",
      class: "text-success",
      command: () => showVideo(exercise),
    });
  }

  return items;
};

// Toggle Action Menu
const toggleActionMenu = (event, exercise) => {
  selectedExerciseForMenu.value = exercise;
  actionMenu.value.toggle(event);
};

const deleteExercise = async (documentId) => {
  try {
    await api.delete(`/exercises/${documentId}`);
    await loadExercises();
    toast.add({
      severity: "success",
      summary: "Erfolg",
      detail: "Übung erfolgreich gelöscht",
      life: 3000,
    });
  } catch (error) {
    console.error("Error deleting exercise:", error);
    toast.add({
      severity: "error",
      summary: "Fehler",
      detail: "Fehler beim Löschen der Übung",
      life: 3000,
    });
  }
};

// Filter Change Handler
const handleFilterChange = (filters) => {
  console.log("Filter Changed:", filters);
  activeFilters.value = {
    categories: filters.categories.map((id) => Number(id)) || [],
    focusAreas: filters.focusAreas.map((id) => Number(id)) || [],
    levels: filters.levels.map((id) => Number(id)) || [],
  };
};

// Helpers
const truncateDescription = (description, length) => {
  if (!description) return "";
  const strippedText = description.replace(/<[^>]*>/g, "");
  if (strippedText.length <= length) return strippedText;
  return strippedText.slice(0, length) + "...";
};

// Navigation
const navigateToCreate = () => navigateTo("/exercises/create");
const navigateToDetails = (documentId) => navigateTo(`/exercises/details/${documentId}`);
const navigateToEdit = (documentId) => navigateTo(`/exercises/edit/${documentId}`);
const copyExercise = (documentId) => navigateTo(`/exercises/create?template=${documentId}`);

const duplicateExercise = (exercise) => {
  const duplicatedExercise = { ...exercise };
  delete duplicatedExercise.documentId;
  duplicatedExercise.Name = `Kopie von ${exercise.Name}`;

  console.log("Saving to localStorage:", duplicatedExercise);
  localStorage.setItem("duplicatedExercise", JSON.stringify(duplicatedExercise));
  navigateTo("/exercises/create");
};

const showDescriptionDialog = ref(false);
const selectedExercise = ref(null);

const showDescription = (exercise) => {
  selectedExercise.value = exercise;
  showDescriptionDialog.value = true;
};

const showVideoDialog = ref(false);

const showVideo = (exercise) => {
  selectedExercise.value = exercise;
  showVideoDialog.value = true;
};

onMounted(() => {
  loadExercises();
  
  // Listen for PWA data refresh events
  if (typeof window !== 'undefined') {
    window.addEventListener('pwa-data-refresh', () => {
      console.log('🔄 PWA data refresh - reloading exercises')
      loadExercises()
    })
  }
});
</script>

<style>
/* Search Styles */
.search-container {
  margin-bottom: var(--spacing-md);
  max-width: 100%;
}

.search-input {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--surface-border);
  border-radius: var(--border-radius);
  padding: var(--spacing-sm) var(--spacing-md);
  color: var(--text-color);
  transition: all 0.2s;
  height: 40px; /* Feste Höhe für bessere Ausrichtung */
  width: 100%;
  font-size: 1rem;
}

.search-input:focus {
  border-color: var(--primary-color);
  box-shadow: 0 0 0 1px var(--primary-color);
}

.search-input:hover:not(:focus) {
  border-color: var(--surface-hover);
}

/* Mobile Exercise Cards */
.exercise-cards-mobile {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
  margin-bottom: var(--spacing-lg);
}

/* Verstecke Cards auf Desktop */
@media (min-width: 960px) {
  .exercise-cards-mobile {
    display: none;
  }
}

/* Verstecke DataTable auf Mobilgeräten */
@media (max-width: 959px) {
  .table-container {
    display: none;
  }
}

.exercise-card-mobile {
  background: var(--surface-card);
  border-radius: var(--border-radius);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
  overflow: hidden;
  padding: var(--spacing-sm);
  border: 1px solid var(--surface-border);
  margin-bottom: var(--spacing-xs);
}

.exercise-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--spacing-xs);
}

.exercise-card-title {
  font-weight: bold;
  font-size: 1rem;
}

.exercise-card-content {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.exercise-info-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-xs);
  align-items: center;
}

.exercise-categories,
.exercise-focusareas {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-xs);
}

.action-menu-toggle {
  width: 2rem;
  height: 2rem;
  padding: 0;
}

.tag-compact {
  padding: 0.15rem 0.5rem;
  font-size: 0.75rem;
}

.exercise-duration {
  font-size: 0.75rem;
  padding: 0.15rem 0.5rem;
}

/* Video Dialog Styles */
.videos-container {
  max-height: 70vh;
  overflow-y: auto;
}

.video-item {
  margin-bottom: 1.5rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--surface-border);
}

.video-item:last-child {
  border-bottom: none;
  margin-bottom: 0;
}

.video-title {
  margin-bottom: 0.5rem;
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--text-color);
}
</style>
