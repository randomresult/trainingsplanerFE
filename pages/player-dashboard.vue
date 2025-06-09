<template>
  <div v-if="isLoading" class="flex flex-col items-center justify-center gap-md p-xl">
    <ProgressSpinner />
    <span>Lade deine Daten...</span>
  </div>

  <div v-else-if="playerData" class="player-dashboard">
    <!-- Header -->
    <div class="dashboard-header">
      <div class="player-info">
        <h1 class="player-name">Hallo {{ playerData.firstname }}!</h1>
        <p class="welcome-text">Hier findest du deine persönlichen Trainingsübungen und Informationen</p>
      </div>
      <div class="header-actions">
        <NuxtLink to="/player-trainings">
          <Button label="Meine Trainings" icon="pi pi-calendar" class="p-button-primary" />
        </NuxtLink>
        <NuxtLink to="/player-exercises">
          <Button label="Übungen verwalten" icon="pi pi-cog" class="p-button-outlined" />
        </NuxtLink>
        <Button label="Abmelden" icon="pi pi-sign-out" class="p-button-outlined p-button-secondary" @click="handleLogout" />
      </div>
    </div>

    <!-- Player Profile Card -->
    <Card class="profile-card">
      <template #header>
        <div class="card-header">
          <h2 class="card-title">Mein Profil</h2>
          <Button :icon="showProfile ? 'pi pi-chevron-up' : 'pi pi-chevron-down'" class="p-button-text p-button-sm" @click="showProfile = !showProfile" />
        </div>
      </template>
      <template #content v-if="showProfile">
        <div class="profile-grid">
          <div class="profile-item">
            <span class="profile-label">Name:</span>
            <span class="profile-value">{{ playerData.firstname }} {{ playerData.Name }}</span>
          </div>
          <div class="profile-item">
            <span class="profile-label">QTTR:</span>
            <span class="profile-value">{{ playerData.QTTR || "-" }}</span>
          </div>
          <div class="profile-item">
            <span class="profile-label">Geburtsdatum:</span>
            <span class="profile-value">{{ formatDate(playerData.dateofbirth) }}</span>
          </div>
          <div class="profile-item">
            <span class="profile-label">Level:</span>
            <span class="profile-value">{{ playerData.playerlevel?.Name || "-" }}</span>
          </div>
          <div class="profile-item">
            <span class="profile-label">Teams:</span>
            <span class="profile-value">{{ playerData.teams?.map((team) => team.Name).join(", ") || "-" }}</span>
          </div>
          <div class="profile-item">
            <span class="profile-label">Trainingsgruppen:</span>
            <span class="profile-value">{{ playerData.traininggroups?.map((group) => group.Name).join(", ") || "-" }}</span>
          </div>
        </div>
      </template>
    </Card>

    <!-- Individual Exercises -->
    <Card class="exercises-card">
      <template #header>
        <div class="card-header">
          <h2 class="card-title">Meine Übungen</h2>
          <span class="exercise-count">{{ exerciseCount }} Übungen</span>
        </div>
      </template>
      <template #content>
        <div v-if="playerData.individualExercises?.length > 0" class="exercises-grid">
          <div v-for="exercise in playerData.individualExercises" :key="exercise.id" class="exercise-card" @click="viewExercise(exercise)">
            <div class="exercise-header">
              <h3 class="exercise-title">{{ exercise.Name }}</h3>
              <i class="pi pi-arrow-right exercise-arrow"></i>
            </div>

            <div v-if="exercise.Description" class="exercise-description" v-html="exercise.Description"></div>

            <div class="exercise-meta">
              <div v-if="exercise.Minutes" class="exercise-duration">
                <i class="pi pi-clock"></i>
                <span>{{ exercise.Minutes }} Min</span>
              </div>
              <div v-if="exercise.categories?.length" class="exercise-categories">
                <Tag v-for="category in exercise.categories.slice(0, 2)" :key="category.id" :value="category.Name" severity="info" class="category-tag" />
                <span v-if="exercise.categories.length > 2" class="more-categories"> +{{ exercise.categories.length - 2 }} </span>
              </div>
            </div>
          </div>
        </div>

        <div v-else class="no-exercises">
          <i class="pi pi-info-circle no-exercises-icon"></i>
          <h3>Keine Übungen zugewiesen</h3>
          <p>Du hast aktuell keine individuellen Trainingsübungen. Sprich mit deinem Trainer!</p>
        </div>
      </template>
    </Card>

    <!-- Recent Trainings -->
    <Card class="trainings-card">
      <template #header>
        <div class="card-header">
          <h2 class="card-title">Meine letzten Trainings</h2>
          <div class="header-actions">
            <span class="training-count">{{ trainingCount }} Trainings</span>
            <NuxtLink to="/player-trainings">
              <Button label="Alle anzeigen" icon="pi pi-arrow-right" class="p-button-text p-button-sm" />
            </NuxtLink>
          </div>
        </div>
      </template>
      <template #content>
        <div v-if="recentTrainings.length > 0" class="trainings-list">
          <div v-for="training in recentTrainings" :key="training.documentId" class="training-item">
            <div class="training-item-header">
              <div class="training-info">
                <h4 class="training-name">{{ training.Name }}</h4>
                <div class="training-date">{{ formatDate(training.Date) }}</div>
              </div>
              <Tag :value="getStatusLabel(training.training_status)" :severity="getStatusSeverity(training.training_status)" />
            </div>
            
            <div v-if="training.Description" class="training-description" v-html="training.Description"></div>
            
            <div class="training-meta">
              <div v-if="training.exercises?.length" class="meta-item">
                <i class="pi pi-list"></i>
                <span>{{ training.exercises.length }} Übungen</span>
              </div>
              <div v-if="training.players?.length" class="meta-item">
                <i class="pi pi-users"></i>
                <span>{{ training.players.length }} Teilnehmer</span>
              </div>
            </div>
          </div>
        </div>

        <div v-else class="no-trainings">
          <i class="pi pi-calendar no-trainings-icon"></i>
          <h3>Keine Trainings</h3>
          <p>Du hast noch an keinen Trainings teilgenommen.</p>
        </div>
      </template>
    </Card>

    <!-- Material -->
    <Card class="material-card">
      <template #header>
        <div class="card-header">
          <h2 class="card-title">Mein Material</h2>
          <span class="material-count">{{ materialCount }} Schläger</span>
        </div>
      </template>
      <template #content>
        <div v-if="playerData.Material?.length > 0" class="material-grid">
          <div v-for="(material, index) in playerData.Material" :key="index" class="material-item">
            <div class="material-header">
              <i class="pi pi-circle material-icon"></i>
              <h4 class="material-title">Schläger {{ index + 1 }}</h4>
            </div>
            
            <div class="material-details">
              <div v-if="material.Racket" class="material-detail">
                <span class="detail-label">Holz:</span>
                <span class="detail-value">{{ material.Racket }}</span>
              </div>
              <div v-if="material.Rubberfront" class="material-detail">
                <span class="detail-label">Belag Vorhand:</span>
                <span class="detail-value">{{ material.Rubberfront }}</span>
              </div>
              <div v-if="material.Rubberback" class="material-detail">
                <span class="detail-label">Belag Rückhand:</span>
                <span class="detail-value">{{ material.Rubberback }}</span>
              </div>
            </div>
          </div>
        </div>

        <div v-else class="no-material">
          <i class="pi pi-info-circle no-material-icon"></i>
          <h3>Kein Material erfasst</h3>
          <p>Du hast noch keine Schläger-Informationen hinterlegt.</p>
        </div>
      </template>
    </Card>

    <!-- Exercise Detail Modal -->
    <Dialog v-model:visible="showExerciseModal" modal :style="{ width: '90vw', maxWidth: '800px' }" :header="selectedExercise?.Name">
      <div v-if="selectedExercise" class="exercise-detail">
        <div v-if="selectedExercise.Description" class="exercise-description-full" v-html="selectedExercise.Description"></div>

        <div v-if="selectedExercise.Steps?.length" class="exercise-steps">
          <h4>Ablauf:</h4>
          <div class="steps-list">
            <div v-for="(step, index) in selectedExercise.Steps" :key="index" class="step-item">
              <div class="step-number">{{ index + 1 }}</div>
              <div class="step-content" v-html="step.Description"></div>
            </div>
          </div>
        </div>

        <div v-if="selectedExercise.Hint" class="exercise-hint">
          <h4>Trainer-Hinweise:</h4>
          <div class="hint-content" v-html="selectedExercise.Hint"></div>
        </div>

        <div class="exercise-meta-detail">
          <div v-if="selectedExercise.Minutes" class="meta-item"><strong>Dauer:</strong> {{ selectedExercise.Minutes }} Minuten</div>
          <div v-if="selectedExercise.categories?.length" class="meta-item">
            <strong>Kategorien:</strong>
            <div class="categories-list">
              <Tag v-for="category in selectedExercise.categories" :key="category.id" :value="category.Name" severity="info" />
            </div>
          </div>
          <div v-if="selectedExercise.focusareas?.length" class="meta-item">
            <strong>Schwerpunkte:</strong>
            <div class="focus-areas-list">
              <Tag v-for="focusarea in selectedExercise.focusareas" :key="focusarea.id" :value="focusarea.Name" severity="secondary" />
            </div>
          </div>
        </div>
      </div>
    </Dialog>
  </div>

  <div v-else class="error-state">
    <i class="pi pi-exclamation-triangle error-icon"></i>
    <h2>Keine Spielerdaten gefunden</h2>
    <p>Dein Account ist nicht mit einem Spielerprofil verknüpft.</p>
    <Button label="Neu anmelden" @click="handleLogout" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useToast } from "primevue/usetoast";
import { useAuthStore } from "~/stores/auth";
import { api } from "~/services/api";
import Card from "primevue/card";
import Button from "primevue/button";
import Tag from "primevue/tag";
import Dialog from "primevue/dialog";
import ProgressSpinner from "primevue/progressspinner";

definePageMeta({
  middleware: "player-auth",
});

const router = useRouter();
const toast = useToast();
const authStore = useAuthStore();

const isLoading = ref(true);
const playerData = ref(null);
const showProfile = ref(false);
const showExerciseModal = ref(false);
const selectedExercise = ref(null);

const exerciseCount = computed(() => {
  return playerData.value?.individualExercises?.length || 0;
});

const trainingCount = computed(() => {
  return playerData.value?.trainings?.length || 0;
});

const recentTrainings = computed(() => {
  return playerData.value?.trainings?.slice(0, 3) || [];
});

const materialCount = computed(() => {
  return playerData.value?.Material?.length || 0;
});

const loadPlayerData = async () => {
  try {
    if (!authStore.user?.player?.documentId) {
      throw new Error("No player profile linked to user");
    }

    // Get player data with populated trainings and material
    const response = await api.get(`/players/${authStore.user.player.documentId}?populate[trainings][populate][exercises][populate][categories]=true&populate[trainings][populate][exercises][populate][focusareas]=true&populate[trainings][populate][exercises][populate][Steps]=true&populate[trainings][populate][clubs]=true&populate[trainings][populate][players]=true&populate[trainings][sort][0]=Date:desc&populate[Material]=true&populate[playerlevel]=true&populate[teams]=true&populate[traininggroups]=true&populate[individualExercises][populate][categories]=true&populate[individualExercises][populate][focusareas]=true`);

    if (response?.data) {
      playerData.value = response.data;
    } else {
      throw new Error("Player data not found");
    }
  } catch (error) {
    console.error("Error loading player data:", error);
    toast.add({
      severity: "error",
      summary: "Fehler",
      detail: "Fehler beim Laden deiner Daten",
      life: 3000,
    });
  } finally {
    isLoading.value = false;
  }
};

const formatDate = (date) => {
  if (!date) return "-";
  return new Date(date).toLocaleDateString("de-DE", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
};

const viewExercise = (exercise) => {
  selectedExercise.value = exercise;
  showExerciseModal.value = true;
};

const getStatusLabel = (status) => {
  const statusMap = {
    draft: "Geplant",
    in_progress: "Läuft",
    completed: "Abgeschlossen"
  };
  return statusMap[status] || status;
};

const getStatusSeverity = (status) => {
  const severityMap = {
    draft: "info",
    in_progress: "warning", 
    completed: "success"
  };
  return severityMap[status] || "info";
};

const handleLogout = () => {
  authStore.logout();
};

onMounted(() => {
  // Check if user is actually a player
  if (!authStore.user?.player) {
    toast.add({
      severity: "error",
      summary: "Zugriff verweigert",
      detail: "Du hast kein Spielerprofil",
      life: 3000,
    });
    router.push("/player-login");
    return;
  }

  loadPlayerData();
});
</script>

<style scoped>
.player-dashboard {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem;
  background: var(--surface-card);
  border-radius: var(--border-radius);
  box-shadow: var(--card-shadow);
}

.player-info {
  flex: 1;
}

.player-name {
  margin: 0 0 0.5rem 0;
  font-size: 1.75rem;
  font-weight: 600;
  color: var(--primary-color);
}

.welcome-text {
  margin: 0;
  color: var(--text-color-secondary);
  font-size: 1rem;
}

.header-actions {
  display: flex;
  gap: 0.5rem;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  border-bottom: 1px solid var(--surface-border);
}

.card-title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
}

.exercise-count {
  color: var(--text-color-secondary);
  font-size: 0.875rem;
}

.profile-card,
.exercises-card,
.trainings-card,
.material-card {
  background: var(--surface-card);
  border-radius: var(--border-radius);
  box-shadow: var(--card-shadow);
}

.profile-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1rem;
  padding: 1rem;
}

.profile-item {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.profile-label {
  font-weight: 600;
  color: var(--text-color-secondary);
  font-size: 0.875rem;
}

.profile-value {
  color: var(--text-color);
  font-size: 1rem;
}

.exercises-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 1rem;
  padding: 1rem;
}

.exercise-card {
  background: var(--surface-ground);
  border: 1px solid var(--surface-border);
  border-radius: var(--border-radius);
  padding: 1.25rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.exercise-card:hover {
  box-shadow: var(--card-shadow);
  transform: translateY(-2px);
  border-color: var(--primary-color);
}

.exercise-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.75rem;
}

.exercise-title {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--text-color);
}

.exercise-arrow {
  color: var(--primary-color);
  font-size: 1rem;
}

.exercise-description {
  color: var(--text-color-secondary);
  font-size: 0.9rem;
  line-height: 1.4;
  margin-bottom: 1rem;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.exercise-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.exercise-duration {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--text-color-secondary);
  font-size: 0.875rem;
}

.exercise-duration i {
  color: var(--primary-color);
}

.exercise-categories {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  flex-wrap: wrap;
}

.category-tag {
  font-size: 0.75rem !important;
}

.more-categories {
  font-size: 0.75rem;
  color: var(--text-color-secondary);
}

.no-exercises {
  text-align: center;
  padding: 3rem 1rem;
  color: var(--text-color-secondary);
}

.no-exercises-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
  color: var(--text-color-secondary);
}

.no-exercises h3 {
  margin: 0 0 0.5rem 0;
  font-size: 1.25rem;
}

.no-exercises p {
  margin: 0;
  font-size: 1rem;
}

/* Trainings Section */
.header-actions {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.training-count {
  color: var(--text-color-secondary);
  font-size: 0.875rem;
}

.trainings-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1rem;
}

.training-item {
  background: var(--surface-ground);
  border: 1px solid var(--surface-border);
  border-radius: var(--border-radius);
  padding: 1rem;
  transition: all 0.2s ease;
}

.training-item:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.training-item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.75rem;
}

.training-info {
  flex: 1;
}

.training-name {
  margin: 0 0 0.25rem 0;
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--text-color);
}

.training-date {
  font-size: 0.875rem;
  color: var(--text-color-secondary);
}

.training-description {
  color: var(--text-color-secondary);
  font-size: 0.9rem;
  line-height: 1.4;
  margin: 0.5rem 0;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.training-meta {
  display: flex;
  gap: 1rem;
  margin-top: 0.75rem;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--text-color-secondary);
  font-size: 0.875rem;
}

.meta-item i {
  color: var(--primary-color);
}

.no-trainings {
  text-align: center;
  padding: 3rem 1rem;
  color: var(--text-color-secondary);
}

.no-trainings-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
  color: var(--text-color-secondary);
}

.no-trainings h3 {
  margin: 0 0 0.5rem 0;
  font-size: 1.25rem;
}

.no-trainings p {
  margin: 0;
  font-size: 1rem;
}

/* Material Section */
.material-count {
  color: var(--text-color-secondary);
  font-size: 0.875rem;
}

.material-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1rem;
  padding: 1rem;
}

.material-item {
  background: var(--surface-ground);
  border: 1px solid var(--surface-border);
  border-radius: var(--border-radius);
  padding: 1.25rem;
  transition: all 0.2s ease;
}

.material-item:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.material-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.material-icon {
  color: var(--primary-color);
  font-size: 1.25rem;
}

.material-title {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--text-color);
}

.material-details {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.material-detail {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem 0;
  border-bottom: 1px solid var(--surface-border);
}

.material-detail:last-child {
  border-bottom: none;
}

.detail-label {
  font-weight: 600;
  color: var(--text-color-secondary);
  font-size: 0.9rem;
}

.detail-value {
  color: var(--text-color);
  font-size: 0.9rem;
  font-weight: 500;
}

.no-material {
  text-align: center;
  padding: 3rem 1rem;
  color: var(--text-color-secondary);
}

.no-material-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
  color: var(--text-color-secondary);
}

.no-material h3 {
  margin: 0 0 0.5rem 0;
  font-size: 1.25rem;
}

.no-material p {
  margin: 0;
  font-size: 1rem;
}

.exercise-detail {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.exercise-description-full {
  line-height: 1.6;
}

.exercise-steps h4,
.exercise-hint h4 {
  margin: 0 0 1rem 0;
  color: var(--primary-color);
  font-size: 1.1rem;
}

.steps-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.step-item {
  display: flex;
  gap: 1rem;
  align-items: flex-start;
}

.step-number {
  background: var(--primary-color);
  color: white;
  border-radius: 50%;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.875rem;
  font-weight: 600;
  flex-shrink: 0;
}

.step-content {
  flex: 1;
  line-height: 1.5;
}

.hint-content {
  background: #fff3cd;
  border: 1px solid #ffeaa7;
  border-radius: var(--border-radius);
  padding: 1rem;
  line-height: 1.5;
  color: #856404;
  font-weight: 500;
}

.exercise-meta-detail {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding-top: 1rem;
  border-top: 1px solid var(--surface-border);
}

.meta-item {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.categories-list,
.focus-areas-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 3rem;
  color: var(--text-color-secondary);
}

.error-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
  color: var(--red-500);
}

.error-state h2 {
  margin: 0 0 0.5rem 0;
  color: var(--text-color);
}

.error-state p {
  margin: 0 0 2rem 0;
  font-size: 1rem;
}

@media (max-width: 768px) {
  .dashboard-header {
    flex-direction: column;
    gap: 1rem;
    text-align: center;
  }

  .exercises-grid {
    grid-template-columns: 1fr;
  }

  .profile-grid {
    grid-template-columns: 1fr;
  }

  .exercise-meta {
    flex-direction: column;
    align-items: flex-start;
  }

  .header-actions {
    flex-direction: column;
    gap: 0.5rem;
  }

  .training-item-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
  }

  .training-meta {
    flex-direction: column;
    gap: 0.5rem;
  }

  .material-grid {
    grid-template-columns: 1fr;
  }

  .material-detail {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.25rem;
  }
}
</style>
