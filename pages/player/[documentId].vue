<template>
  <div v-if="player && !isLoading" class="page-container">
    <!-- Header Section -->
    <div class="player-header">
      <h1 class="page-title">{{ player.firstname }} {{ player.Name }}</h1>
      <NuxtLink to="/listplayer">
        <Button
            label="Zurück zur Liste"
            icon="pi pi-arrow-left"
            class="p-button-primary"
        />
      </NuxtLink>
    </div>

    <div class="content-wrapper">
      <!-- Basic Info Card -->
      <Card class="info-card">
        <template #title>
          <div class="card-section-title">Spielerinfos</div>
        </template>
        <template #content>
          <div class="info-grid">
            <div class="info-column">
              <div class="info-item"><strong>Name:</strong> {{ player.firstname }} {{ player.Name }}</div>
              <div class="info-item"><strong>QTTR:</strong> {{ player.QTTR || '-' }}</div>
              <div class="info-item"><strong>Geburtsdatum:</strong> {{ formatDate(player.dateofbirth) }}</div>
            </div>
            <div class="info-column">
              <div class="info-item"><strong>Level:</strong> {{ player.playerlevel?.Name || '-' }}</div>
              <div class="info-item"><strong>Teams:</strong> {{ player.teams?.map(team => team.Name).join(', ') || '-' }}</div>
              <div class="info-item"><strong>Trainingsgruppen:</strong> {{ player.traininggroups?.map(group => group.Name).join(', ') || '-' }}</div>
            </div>
          </div>
        </template>
      </Card>
      <!-- Training Matrix Card -->
      <Card class="matrix-card">
        <template #title>
          <div class="card-section-title">Trainingsteilnahme</div>
        </template>
        <template #subtitle>
          <div class="matrix-subtitle">
            Teilnahmequote: {{ participationRate }}%
          </div>
        </template>
        <template #content>
          <div class="matrix-container">
            <div class="dots-container">
              <div v-for="training in allTrainings"
                   :key="training.id"
                   :class="['training-dot', {
               'participated': playerTrainings.some(pt => pt.id === training.id),
               'missed': !playerTrainings.some(pt => pt.id === training.id)
             }]"
                   :title="formatDate(training.Date)">
              </div>
            </div>
          </div>
        </template>
      </Card>

      <!-- Player History -->
      <Card class="history-card">
        <template #title>
          <div class="card-section-title">Spielerhistorie</div>
        </template>
        <template #content>
          <Accordion :multiple="true">
            <AccordionTab v-for="(log, index) in sortedPlayerlog"
                          :key="`log-${index}`"
                          :header="formatLogHeader(log)">
              <div class="log-entry">
                <div class="log-date">{{ formatDate(log.Date) }}</div>

                <div v-if="log.__component === 'playerlog.trainingscamp'" class="log-details">
                  <div class="detail-item"><strong>Dauer:</strong> {{ log.Days }} Tage</div>
                </div>

                <div v-if="log.__component === 'playerlog.competition' && log.Note"
                     class="log-note"
                     v-html="log.Note">
                </div>
              </div>
            </AccordionTab>
          </Accordion>
        </template>
      </Card>

      <!-- Equipment Section -->
      <Card class="equipment-card" v-if="player.Material?.length">
        <template #title>
          <div class="card-section-title">Material & Ausrüstung</div>
        </template>
        <template #content>
          <div class="equipment-grid">
            <Card v-for="(material, index) in player.Material"
                  :key="`material-${index}`"
                  class="material-card">
              <template #title>
                <div class="material-title">Schläger {{ index + 1 }}</div>
              </template>
              <template #content>
                <div class="material-details">
                  <div class="material-section">
                    <div class="section-label">Holz</div>
                    <div class="section-content">{{ material.Racket }}</div>
                  </div>

                  <div class="material-section">
                    <div class="section-label">Beläge</div>
                    <div class="section-content">
                      <div><strong>VH:</strong> {{ material.Rubberfront }}</div>
                      <div><strong>RH:</strong> {{ material.Rubberback }}</div>
                    </div>
                  </div>
                </div>
              </template>
            </Card>
          </div>
        </template>
      </Card>


      <!-- Training History Section -->
      <Card class="history-card">
        <template #title>
          <div class="card-section-title">Trainingsübersicht</div>
        </template>
        <template #content>
          <div v-if="playerTrainings.length > 0">
            <Accordion :multiple="true" class="training-accordion">
              <AccordionTab v-for="training in sortedTrainings"
                            :key="training.id"
                            :header="formatTrainingHeader(training)">
                <div class="training-details">
                  <div class="training-info-grid">
                    <div class="training-info-item">
                      <strong>Datum:</strong> {{ formatDate(training.date) }}
                    </div>
                    <div class="training-info-item">
                      <strong>Status:</strong>
                      <Tag :severity="training.status === 'completed' ? 'success' : 'warning'">
                        {{ training.status === 'completed' ? 'Abgeschlossen' : 'Geplant' }}
                      </Tag>
                    </div>
                  </div>

                  <div v-if="training.description"
                       class="training-description"
                       v-html="training.description">
                  </div>

                  <div v-if="training.exercises?.length" class="training-exercises">
                    <h4>Übungen:</h4>
                    <ul>
                      <li v-for="exercise in training.exercises"
                          :key="exercise.id"
                          class="exercise-item">
                        <div class="exercise-header">
                          <div class="exercise-name">{{ exercise.name }}</div>
                          <div v-if="exercise.minutes" class="exercise-duration">
                            {{ exercise.minutes }} Min.
                          </div>
                        </div>
                        <div v-if="exercise.description"
                             class="exercise-description"
                             v-html="exercise.description">
                        </div>
                        <div v-if="exercise.hint" class="exercise-hint">
                          <strong>Hinweis:</strong>
                          <span v-html="exercise.hint"></span>
                        </div>
                      </li>
                    </ul>
                  </div>
                </div>
              </AccordionTab>
            </Accordion>
          </div>
          <div v-else class="no-trainings-message">
            Keine Trainings verfügbar
          </div>
        </template>
      </Card>
    </div>
  </div>
  <div v-else class="loading-state">
    <ProgressSpinner />
    <p>Lade Spielerdaten...</p>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import Accordion from 'primevue/accordion';
import AccordionTab from 'primevue/accordiontab';
import Card from 'primevue/card';
import Tag from 'primevue/tag';
import Button from 'primevue/button';
import ProgressSpinner from 'primevue/progressspinner';

// Route und Basis-Refs
const route = useRoute();
const player = ref(null);
const playerTrainings = ref([]);
const allTrainings = ref([]);
const isLoading = ref(true);

// Computed Properties
const sortedPlayerlog = computed(() => {
  if (!player.value?.Playerlog) return [];
  return [...player.value.Playerlog].sort((a, b) => new Date(b.Date) - new Date(a.Date));
});

// Sortierte Trainings nach Datum
const sortedTrainings = computed(() => {
  if (!playerTrainings.value) return [];
  return [...playerTrainings.value].sort((a, b) => new Date(b.date) - new Date(a.date));
});

// Trainingsmatrix Computed Property
const trainingMatrix = computed(() => {
  if (!allTrainings.value || !playerTrainings.value) return [];

  // Gruppiere Trainings nach Monat
  const grouped = allTrainings.value.reduce((acc, training) => {
    if (!training) return acc;

    const date = new Date(training.Date || training.date);
    if (isNaN(date.getTime())) return acc;

    const monthYear = `${date.getMonth() + 1}-${date.getFullYear()}`;

    if (!acc[monthYear]) {
      acc[monthYear] = [];
    }

    // Prüfe ob der Spieler am Training teilgenommen hat
    const hasParticipated = playerTrainings.value.some(pt => pt.id === training.id);

    acc[monthYear].push({
      id: training.id,
      date: date,
      participated: hasParticipated
    });

    return acc;
  }, {});

  return Object.entries(grouped)
      .sort(([a], [b]) => {
        const [aMonth, aYear] = a.split('-').map(Number);
        const [bMonth, bYear] = b.split('-').map(Number);
        return (bYear - aYear) || (bMonth - aMonth);
      })
      .map(([monthYear, trainings]) => ({
        monthYear,
        label: new Date(trainings[0].date).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }),
        trainings: trainings.sort((a, b) => b.date - a.date)
      }));
});

const participationRate = computed(() => {
  if (!allTrainings.value?.length) return 0;
  return ((playerTrainings.value.length / allTrainings.value.length) * 100).toFixed(1);
});

// Hilfsfunktionen
const formatLogHeader = (log) => {
  const type = log.__component === 'playerlog.trainingscamp' ? 'Trainingslager' : 'Wettkampf';
  return `${type}: ${log.Name}`;
};

const formatDate = (date) => {
  if (!date) return '-';
  return new Date(date).toLocaleDateString('de-DE', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
};

const formatTrainingHeader = (training) => {
  const date = formatDate(training.date);
  const exercises = training.exercises?.map(ex => ex.name).join(', ') || 'Keine Übungen';
  return `${date} | ${training.name} | ${exercises}`;
};

const processTrainingData = (training) => {
  if (!training) return null;

  return {
    id: training.id,
    date: training.Date,
    name: training.Name,
    status: training.training_status,
    description: training.Description,
    exercises: Array.isArray(training.exercises) ? training.exercises.map(ex => ({
      id: ex.id,
      name: ex.Name,
      description: ex.Description,
      minutes: ex.Minutes,
      hint: ex.Hint
    })) : []
  };
};

// API-Funktionen
const fetchAllTrainings = async () => {
  try {
    const response = await fetch(
        `https://trainingsplaner-strapi.onrender.com/api/trainings?populate=*`
    );
    if (!response.ok) throw new Error('Fehler beim Laden der Trainings');
    const result = await response.json();

    // Extrahiere die Trainingsdaten korrekt
    allTrainings.value = result.data.map(t => ({
      id: t.id,
      ...t.attributes
    }));
  } catch (error) {
    console.error('Fehler beim Laden aller Trainings:', error);
    allTrainings.value = [];
  }
};

const fetchPlayer = async () => {
  isLoading.value = true;
  try {
    const documentId = route.params.documentId;
    console.log('Loading player with documentId:', documentId);

    // Lade alle Trainings für die Matrix
    await fetchAllTrainings();

    const response = await fetch(
        `https://trainingsplaner-strapi.onrender.com/api/players/${documentId}?populate[0]=trainings&populate[1]=trainings.exercises&populate[2]=playerlevel&populate[3]=teams&populate[4]=traininggroups&populate[5]=Material&populate[6]=Playerlog`
    );

    if (!response.ok) throw new Error('Spieler nicht gefunden');

    const result = await response.json();
    console.log('Player data:', result);

    // Setze Player-Daten
    player.value = result.data;

    // Verarbeite Trainings
    if (result.data?.trainings?.length) {
      playerTrainings.value = result.data.trainings
          .map(training => processTrainingData(training))
          .filter(Boolean);
    } else {
      playerTrainings.value = [];
    }

  } catch (error) {
    console.error('Fehler beim Laden der Spielerdaten:', error);
    player.value = null;
    playerTrainings.value = [];
  } finally {
    isLoading.value = false;
  }
};

// Lifecycle Hooks
onMounted(() => {
  fetchPlayer();
});
</script>

<style scoped>
.matrix-card {
  margin-bottom: 2rem;
}

.matrix-subtitle {
  color: var(--surface-200);
  margin-top: 0.5rem;
}

.dots-container {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding: 1rem 0;
}

.training-dot {
  width: 16px;
  height: 16px;
  border-radius: 4px;  /* für Vierecke - für Kreise auf 50% setzen */
  cursor: help;
  transition: transform 0.2s ease;
}

.training-dot:hover {
  transform: scale(1.2);
}

.training-dot.participated {
  background-color: var(--green-500);
  border: 2px solid var(--green-400);
}

.training-dot.missed {
  background-color: var(--surface-700);
  border: 2px solid var(--surface-600);
}

/* Optional: Medienabfragen für responsive Anpassungen */
@media (max-width: 640px) {
  .training-dot {
    width: 12px;
    height: 12px;
  }
}

.matrix-container {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.matrix-month {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.month-label {
  min-width: 150px;
  color: var(--surface-200);
}

.dots-container {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}

.page-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem 1.5rem;
  color: var(--surface-0);
}

.player-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

.page-title {
  font-size: 2.25rem;
  font-weight: 700;
  margin: 0;
}

.content-wrapper {
  display: grid;
  gap: 2rem;
}

.card-section-title {
  color: var(--surface-0);
  font-size: 1.25rem;
  font-weight: 600;
}

.info-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1.5rem;
}

@media (min-width: 640px) {
  .info-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

.info-column {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.info-item {
  color: var(--surface-200);
}

.info-item strong {
  color: var(--surface-0);
  margin-right: 0.5rem;
}

.equipment-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1.5rem;
}

.material-card {
  background: var(--surface-800);
}

.material-title {
  color: var(--surface-0);
  font-weight: 600;
}

.material-details {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.material-section {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.section-label {
  color: var(--surface-0);
  font-weight: 500;
}

.section-content {
  color: var(--surface-200);
  margin-left: 1rem;
}

.log-entry {
  padding: 1rem;
  background: var(--surface-800);
  border-radius: 4px;
}

.log-date {
  color: var(--surface-200);
  margin-bottom: 0.5rem;
}

.log-details {
  margin-top: 0.5rem;
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 2rem;
  color: var(--surface-200);
}

/* PrimeVue Component Overrides */
:deep(.p-card) {
  background: var(--surface-900);
  color: var(--surface-200);
}

:deep(.p-accordion .p-accordion-header:not(.p-disabled).p-highlight .p-accordion-header-link) {
  background: var(--surface-800);
  border-color: var(--surface-700);
}

:deep(.p-accordion .p-accordion-header:not(.p-disabled) .p-accordion-header-link) {
  background: var(--surface-900);
  color: var(--surface-0);
  border-color: var(--surface-700);
}

:deep(.p-accordion .p-accordion-content) {
  background: var(--surface-900);
  color: var(--surface-200);
  border-color: var(--surface-700);
}

:deep(.p-datatable) {
  background: var(--surface-900);
  color: var(--surface-200);
}

:deep(.p-datatable .p-datatable-thead > tr > th) {
  background: var(--surface-800);
  color: var(--surface-0);
  border-color: var(--surface-700);
}

:deep(.p-datatable .p-datatable-tbody > tr) {
  background: var(--surface-900);
  color: var(--surface-200);
  border-color: var(--surface-700);
}

:deep(.p-datatable .p-paginator) {
  background: var(--surface-900);
  color: var(--surface-200);
  border-color: var(--surface-700);
}

@media (max-width: 640px) {
  .page-container {
    padding: 1rem;
  }

  .player-header {
    flex-direction: column;
    gap: 1rem;
    align-items: flex-start;
  }

  .equipment-grid {
    grid-template-columns: 1fr;
  }
}
</style>