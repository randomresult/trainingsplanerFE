<template>
  <div v-if="isLoading" class="flex flex-col items-center justify-center gap-md p-xl">
    <ProgressSpinner />
    <span>Lade deine Trainings...</span>
  </div>

  <div v-else-if="playerData" class="player-trainings">
    <!-- Header -->
    <div class="trainings-header">
      <div class="header-info">
        <h1 class="page-title">Meine Trainings</h1>
        <p class="subtitle">{{ trainings.length }} Trainings gefunden</p>
      </div>
      <div class="header-actions">
        <NuxtLink to="/player-dashboard">
          <Button label="Zurück zum Dashboard" icon="pi pi-arrow-left" class="p-button-outlined" />
        </NuxtLink>
      </div>
    </div>

    <!-- Trainings List -->
    <div v-if="trainings.length > 0" class="trainings-list">
      <Card v-for="training in trainings" :key="training.documentId" class="training-card">
        <template #header>
          <div class="training-card-header" @click="toggleTrainingDetails(training.documentId)">
            <div class="training-info">
              <h3 class="training-title">{{ training.Name }}</h3>
              <div class="training-date">{{ formatDate(training.Date) }}</div>
            </div>
            <div class="header-right">
              <Tag :value="getStatusLabel(training.training_status)" :severity="getStatusSeverity(training.training_status)" />
              <Button 
                :icon="isTrainingExpanded(training.documentId) ? 'pi pi-chevron-up' : 'pi pi-chevron-down'" 
                class="p-button-text p-button-sm expand-button" 
                @click.stop="toggleTrainingDetails(training.documentId)"
              />
            </div>
          </div>
        </template>

        <template #content>
          <div class="training-content">
            <!-- Training Description -->
            <div v-if="training.Description" class="training-description" v-html="training.Description"></div>
            
            <!-- Training Meta Info -->
            <div class="training-meta">
              <div v-if="training.exercises?.length" class="meta-item">
                <i class="pi pi-list"></i>
                <span>{{ training.exercises.length }} Übungen</span>
              </div>
              <div v-if="training.clubs?.length" class="meta-item">
                <i class="pi pi-building"></i>
                <span>{{ training.clubs.map(club => club.Name).join(', ') }}</span>
              </div>
              <div v-if="training.players?.length" class="meta-item">
                <i class="pi pi-users"></i>
                <span>{{ training.players.length }} Teilnehmer</span>
              </div>
            </div>

            <!-- Expandable Details -->
            <div v-if="isTrainingExpanded(training.documentId)" class="training-details">
              <!-- Exercises Section -->
              <div v-if="training.exercises?.length" class="exercises-section">
                <h4 class="section-title">
                  <i class="pi pi-list"></i>
                  Übungen ({{ training.exercises.length }})
                </h4>
                <div class="exercises-list">
                  <div v-for="exercise in training.exercises" :key="exercise.documentId" class="exercise-item">
                    <div class="exercise-header">
                      <h5 class="exercise-name">{{ exercise.Name }}</h5>
                      <div class="exercise-meta">
                        <span v-if="exercise.Minutes" class="duration-badge">
                          <i class="pi pi-clock"></i>
                          {{ exercise.Minutes }} Min
                        </span>
                      </div>
                    </div>
                    
                    <div v-if="exercise.Description" class="exercise-description" v-html="exercise.Description"></div>
                    
                    <!-- Exercise Steps -->
                    <div v-if="exercise.Steps?.length" class="exercise-steps">
                      <h6 class="steps-title">Durchführung:</h6>
                      <div class="steps-list">
                        <div v-for="(step, index) in exercise.Steps" :key="index" class="step-item">
                          <div class="step-number">{{ index + 1 }}</div>
                          <div class="step-content">
                            <div v-if="step.Description" class="step-description" v-html="step.Description"></div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <!-- Exercise Hint -->
                    <div v-if="exercise.Hint" class="exercise-hint">
                      <i class="pi pi-info-circle"></i>
                      <div class="hint-content" v-html="exercise.Hint"></div>
                    </div>

                    <!-- Exercise Tags -->
                    <div v-if="exercise.categories?.length || exercise.focusareas?.length" class="exercise-tags">
                      <Tag v-for="category in exercise.categories" :key="category.documentId" :value="category.Name" severity="info" class="tag" />
                      <Tag v-for="focusarea in exercise.focusareas" :key="focusarea.documentId" :value="focusarea.Name" severity="secondary" class="tag" />
                    </div>
                  </div>
                </div>
              </div>

              <!-- Participants Section -->
              <div v-if="training.players?.length" class="participants-section">
                <h4 class="section-title">
                  <i class="pi pi-users"></i>
                  Teilnehmer ({{ training.players.length }})
                </h4>
                <div class="participants-list">
                  <div v-for="player in training.players" :key="player.documentId" class="participant-item">
                    <i class="pi pi-user"></i>
                    <span class="participant-name">{{ player.firstname }} {{ player.Name }}</span>
                    <span v-if="player.QTTR" class="participant-qttr">TTR: {{ player.QTTR }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </template>
      </Card>
    </div>

    <div v-else class="no-trainings">
      <i class="pi pi-calendar no-trainings-icon"></i>
      <h3>Keine Trainings gefunden</h3>
      <p>Du hast noch an keinen Trainings teilgenommen.</p>
    </div>
  </div>

  <div v-else class="error-state">
    <i class="pi pi-exclamation-triangle error-icon"></i>
    <h2>Fehler beim Laden</h2>
    <p>Deine Trainingsdaten konnten nicht geladen werden.</p>
    <Button label="Zurück zum Dashboard" @click="$router.push('/player-dashboard')" />
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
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
const trainings = ref([]);
const expandedTrainings = ref(new Set());
const loadPlayerTrainings = async () => {
  try {
    if (!authStore.user?.player?.documentId) {
      throw new Error("No player profile linked to user");
    }

    console.log('🔄 Loading player trainings for:', authStore.user.player.documentId)
    console.log('📶 Online status:', navigator?.onLine ?? 'unknown')

    // Use PWA API for offline-first experience
    const { pwaApi } = await import('~/services/pwa-api')
    const playerResponse = await pwaApi.getPlayer(authStore.user.player.documentId, 'populate[trainings][populate][exercises][populate][categories]=true&populate[trainings][populate][exercises][populate][focusareas]=true&populate[trainings][populate][exercises][populate][Steps]=true&populate[trainings][populate][clubs]=true&populate[trainings][populate][players]=true&populate[trainings][sort][0]=Date:desc');
    
    console.log('📦 PWA API Response for trainings:', playerResponse)

    if (playerResponse?.data) {
      playerData.value = playerResponse.data;
      trainings.value = playerResponse.data.trainings || [];
      
      console.log('✅ Player trainings loaded:', {
        trainings: trainings.value.length,
        offline: playerResponse.data._offline || false,
        noCache: playerResponse.data._noCache || false
      })
      
      // Show offline indicator if data comes from cache
      if (playerResponse.data._offline || playerResponse.data._noCache) {
        toast.add({
          severity: playerResponse.data._noCache ? "warn" : "info",
          summary: playerResponse.data._noCache ? "Keine Offline-Daten" : "Offline Modus",
          detail: playerResponse.data._noCache ? 
            "Keine gespeicherten Trainings gefunden. Verbinde dich mit dem Internet um deine Daten zu laden." :
            "Trainings werden aus dem lokalen Speicher geladen.",
          life: 5000,
        });
      }
    } else {
      throw new Error("Player data not found");
    }

  } catch (error) {
    console.error("Error loading player trainings:", error);
    
    // Show different error messages for offline vs online
    const isOnline = navigator?.onLine ?? true;
    
    if (!isOnline) {
      toast.add({
        severity: "warn",
        summary: "Offline Modus", 
        detail: "Du befindest dich im Offline-Modus. Melde dich zuerst online an um deine Trainings zu laden.",
        life: 5000,
      });
    } else {
      toast.add({
        severity: "error",
        summary: "Fehler",
        detail: "Fehler beim Laden der Trainings",
        life: 3000,
      });
    }
  } finally {
    isLoading.value = false;
  }
};

const formatDate = (date) => {
  if (!date) return "-";
  return new Date(date).toLocaleDateString("de-DE", {
    weekday: "long", 
    year: "numeric",
    month: "long",
    day: "numeric",
  });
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

const toggleTrainingDetails = (trainingId) => {
  const expanded = expandedTrainings.value;
  if (expanded.has(trainingId)) {
    expanded.delete(trainingId);
  } else {
    expanded.add(trainingId);
  }
  expandedTrainings.value = new Set(expanded);
};

const isTrainingExpanded = (trainingId) => {
  return expandedTrainings.value.has(trainingId);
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

  loadPlayerTrainings();
});
</script>

<style scoped>
.player-trainings {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.trainings-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem;
  background: var(--surface-card);
  border-radius: var(--border-radius);
  box-shadow: var(--card-shadow);
}

.header-info {
  flex: 1;
}

.page-title {
  margin: 0 0 0.5rem 0;
  font-size: 1.75rem;
  font-weight: 600;
  color: var(--primary-color);
}

.subtitle {
  margin: 0;
  color: var(--text-color-secondary);
  font-size: 1rem;
}

.header-actions {
  display: flex;
  gap: 0.5rem;
}

.trainings-list {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.training-card {
  transition: all 0.2s ease;
  border: 1px solid var(--surface-border);
}

.training-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.training-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem;
  background: var(--surface-ground);
  border-bottom: 1px solid var(--surface-border);
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.training-card-header:hover {
  background: var(--surface-hover);
}

.header-right {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.expand-button {
  color: var(--primary-color) !important;
}

.training-info {
  flex: 1;
}

.training-title {
  margin: 0 0 0.5rem 0;
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--text-color);
}

.training-date {
  font-weight: 500;
  color: var(--text-color-secondary);
  font-size: 0.9rem;
}

.training-content {
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.training-description {
  color: var(--text-color-secondary);
  font-size: 0.95rem;
  line-height: 1.5;
}

.training-meta {
  display: flex;
  gap: 1.5rem;
  flex-wrap: wrap;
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

.training-details {
  margin-top: 1.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--surface-border);
  animation: slideDown 0.3s ease-out;
}

@keyframes slideDown {
  from {
    opacity: 0;
    max-height: 0;
  }
  to {
    opacity: 1;
    max-height: 1000px;
  }
}

.section-title {
  margin: 0 0 1rem 0;
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--primary-color);
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.section-title i {
  font-size: 1rem;
}

.exercises-section {
  background: var(--surface-ground);
  padding: 1.5rem;
  border-radius: var(--border-radius);
  border: 1px solid var(--surface-border);
}

.exercises-list {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.exercise-item {
  background: var(--surface-card);
  padding: 1.25rem;
  border-radius: var(--border-radius);
  border: 1px solid var(--surface-border);
}

.exercise-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.exercise-name {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 600;
  color: var(--text-color);
}

.exercise-meta {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.duration-badge {
  background: var(--primary-color);
  color: white;
  padding: 0.25rem 0.5rem;
  border-radius: var(--border-radius);
  font-size: 0.75rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.exercise-description {
  margin: 0.75rem 0;
  color: var(--text-color-secondary);
  line-height: 1.5;
  font-size: 0.9rem;
}

.exercise-steps {
  margin: 1rem 0;
}

.steps-title {
  margin: 0 0 0.75rem 0;
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--text-color);
}

.steps-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.step-item {
  display: flex;
  gap: 0.75rem;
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
  font-size: 0.75rem;
  font-weight: 600;
  flex-shrink: 0;
}

.step-content {
  flex: 1;
}

.step-description {
  line-height: 1.4;
  font-size: 0.9rem;
  color: var(--text-color-secondary);
}

.exercise-hint {
  background: #fff3cd;
  border: 1px solid #ffeaa7;
  border-radius: var(--border-radius);
  padding: 1rem;
  margin: 1rem 0;
  display: flex;
  gap: 0.5rem;
  align-items: flex-start;
}

.exercise-hint i {
  color: #856404;
  margin-top: 0.125rem;
  flex-shrink: 0;
}

.hint-content {
  flex: 1;
  line-height: 1.4;
  font-size: 0.9rem;
  color: #856404;
  font-weight: 500;
}

.exercise-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1rem;
}

.tag {
  font-size: 0.75rem !important;
}

.participants-section {
  background: var(--surface-ground);
  padding: 1.5rem;
  border-radius: var(--border-radius);
  border: 1px solid var(--surface-border);
}

.participants-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 0.75rem;
}

.participant-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem;
  background: var(--surface-card);
  border-radius: var(--border-radius);
  border: 1px solid var(--surface-border);
}

.participant-item i {
  color: var(--primary-color);
}

.participant-name {
  font-weight: 500;
  color: var(--text-color);
}

.participant-qttr {
  font-size: 0.8rem;
  color: var(--text-color-secondary);
  margin-left: auto;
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
  .trainings-header {
    flex-direction: column;
    gap: 1rem;
    text-align: center;
  }

  .training-card-header {
    flex-direction: column;
    gap: 0.75rem;
    align-items: flex-start;
  }

  .header-right {
    width: 100%;
    justify-content: space-between;
  }

  .training-meta {
    flex-direction: column;
    gap: 0.5rem;
  }

  .exercise-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
  }

  .participants-list {
    grid-template-columns: 1fr;
  }

  .training-details {
    margin-top: 1rem;
    padding-top: 1rem;
  }
}
</style>