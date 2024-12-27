<template>
  <div v-if="player && !isLoading" class="page-container">
    <!-- Header Section -->
    <div class="player-header">
      <h1 class="page-title">{{ player.firstname }} {{ player.Name }}</h1>
      <NuxtLink to="/player/">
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

      <!-- Trainertisch Card - Jetzt vor der Spielerhistorie -->
      <Card class="trainertable-card" v-if="trainerTableLogs.length > 0">
        <template #title>
          <div class="card-section-title">Trainertisch Einträge</div>
        </template>
        <template #content>
          <Accordion v-model:activeIndex="activeTrainerTableTabs" :multiple="true">
            <AccordionTab v-for="(log, index) in trainerTableLogs"
                          :key="`trainertable-${index}`"
                          :header="formatDate(log.Date)"
                          :active="index < 3">
              <div class="log-entry">
                <div class="log-date">{{ formatDate(log.Date) }}</div>
                <div class="log-details">
                  <div class="detail-item">
                    <div v-html="log.Note"></div>
                  </div>
                  
                  <!-- Neue Fokusbereich-Anzeigen -->
                  <div class="focus-areas" v-if="log.workedonfocusareas?.length || log.needfocusareas?.length">
                    <div class="focus-section" v-if="log.workedonfocusareas?.length">
                      <h4>Gearbeitet an:</h4>
                      <div class="focus-tags">
                        <Tag v-for="area in log.workedonfocusareas" 
                             :key="area.id"
                             severity="success"
                             :value="area.Name">
                          <template #icon>
                            <i class="pi pi-check"></i>
                          </template>
                        </Tag>
                      </div>
                    </div>
                    
                    <div class="focus-section" v-if="log.needfocusareas?.length">
                      <h4>Bedarf an:</h4>
                      <div class="focus-tags">
                        <Tag v-for="area in log.needfocusareas" 
                             :key="area.id"
                             severity="warning"
                             :value="area.Name">
                          <template #icon>
                            <i class="pi pi-exclamation-triangle"></i>
                          </template>
                        </Tag>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </AccordionTab>
          </Accordion>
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
                <div v-if="log.__component === 'playerlog.trainertable'" class="log-details">
                  <div class="detail-item"><strong>Notiz:</strong>
                      <div v-html="log.Note"></div>
                    </div>
                </div>

                <div v-if="log.__component === 'playerlog.trainingscamp'" class="log-details">
                  <div class="detail-item">
                    <span><strong>Dauer:</strong> {{ log.Days }} Tage </span>
                    <div v-html="log.Note"></div>
                  </div>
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
      <!-- Battlebook Section -->
      <Card class="battlebook-card">
        <template #title>
          <div class="card-section-title">Battlebook</div>
        </template>
        <template #content>
          <Accordion :multiple="true" class="battlebook-accordion">
            <AccordionTab v-for="entry in battlebookEntries"
                          :key="entry.id"
                          :header="entry.Name">
              <div class="battlebook-entry">
                <!-- Opponent Details wenn verfügbar -->
                <div v-if="entry.opponentDetails" class="opponent-details">
                  <div class="detail-row">
                    <strong>Spielstil:</strong> {{ entry.opponentDetails.Playstyle || '-' }}
                  </div>
                  <div class="detail-row">
                    <strong>Beläge:</strong>
                    VH: {{ entry.opponentDetails.Forehandrubber || '-' }},
                    RH: {{ entry.opponentDetails.Backhandrubber || '-' }}
                  </div>
                  <div v-if="entry.opponentDetails.LinkMyTischtennis" class="detail-row">
                    <a :href="entry.opponentDetails.LinkMyTischtennis"
                       target="_blank"
                       rel="noopener noreferrer"
                       class="mytt-link">
                      myTischtennis Profil
                    </a>
                  </div>
                </div>

                <!-- Notizen zum Gegner -->
                <div v-if="entry.Note" class="battlebook-notes">
                  <h4>Notizen:</h4>
                  <div v-html="entry.Note"></div>
                </div>

                <!-- Opponent Notes wenn verfügbar -->
                <div v-if="entry.opponentDetails?.Note" class="opponent-notes">
                  <h4>Allgemeine Notizen zum Gegner:</h4>
                  <div v-html="entry.opponentDetails.Note"></div>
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
import { api } from '~/services/api'

// Route und Basis-Refs
const route = useRoute();
const player = ref(null);
const playerTrainings = ref([]);
const allTrainings = ref([]);
const opponentDetails = ref(new Map()); // Für Battlebook Opponent Details
const isLoading = ref(true);
const activeTrainerTableTabs = ref([0, 1, 2]); // Die ersten drei Tabs sind standardmäßig geöffnet

// Computed Properties
const sortedPlayerlog = computed(() => {
  if (!player.value?.Playerlog) return [];
  console.log('Playerlog Data:', player.value.Playerlog); // Debug
  return [...player.value.Playerlog]
    .filter(log => log.__component !== 'playerlog.trainertable')
    .sort((a, b) => new Date(b.Date) - new Date(a.Date));
});

const trainerTableLogs = computed(() => {
  if (!player.value?.Playerlog) return [];
  return [...player.value.Playerlog]
    .filter(log => log.__component === 'playerlog.trainertable')
    .sort((a, b) => new Date(b.Date) - new Date(a.Date));
});

// Sortierte Trainings nach Datum
const sortedTrainings = computed(() => {
  if (!playerTrainings.value) return [];
  return [...playerTrainings.value].sort((a, b) => new Date(b.date) - new Date(a.date));
});

// Gruppierte Battlebook Einträge
const battlebookEntries = computed(() => {
  if (!player.value?.Battlebook) return [];
  return player.value.Battlebook.map(entry => ({
    ...entry,
    opponentDetails: opponentDetails.value.get(entry.Name)
  }));
});

// Teilnahmequote berechnen
const participationRate = computed(() => {
  console.log('Calculating participation rate:', {
    allTrainings: allTrainings.value?.length,
    playerTrainings: playerTrainings.value?.length
  });
  
  if (!allTrainings.value?.length) return 0;
  const participatedCount = playerTrainings.value?.length || 0;
  return Math.round((participatedCount / allTrainings.value.length) * 100);
});

// Hilfsfunktionen
const formatLogHeader = (log) => {
  switch (log.__component) {
    case 'playerlog.trainingscamp':
      return `Trainingslager: ${log.Name}`;
    case 'playerlog.competition':
      return `Wettkampf: ${log.Name}`;
    case 'playerlog.trainertable':
      return 'Trainertisch';
    case 'playerlog.manual':
      return 'Notiz';
    default:
      return log.Name || 'Eintrag';
  }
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

// Datenverarbeitung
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
const fetchOpponentDetails = async (name) => {
  try {
    console.log('Fetching opponent details for:', name);
    
    // Angepasste URL mit besserer Filterung
    const searchResponse = await api.get(
        `/opponents?populate=*&filters[Name][$eq]=${encodeURIComponent(name)}`
    );

    console.log('Opponent search response:', searchResponse.data);

    if (searchResponse.data && Array.isArray(searchResponse.data)) {
      const opponent = searchResponse.data[0];
      if (opponent) {
        // Direkte Nutzung der Daten ohne .attributes
        opponentDetails.value.set(name, opponent);
      }
    }
  } catch (error) {
    console.error(`Fehler beim Laden der Opponent-Details für ${name}:`, {
      message: error.message,
      status: error.response?.status,
      data: error.response?.data
    });
    // Setze einen leeren Eintrag, um weitere Versuche zu vermeiden
    opponentDetails.value.set(name, {});
  }
};

const fetchAllTrainings = async () => {
  try {
    const response = await api.get('/trainings?populate=*');
    console.log('All Trainings Response:', response.data);
    
    // Direkte Nutzung der Daten
    allTrainings.value = response.data || [];
    console.log('Processed allTrainings:', allTrainings.value);
  } catch (error) {
    console.error('Fehler beim Laden aller Trainings:', error);
    allTrainings.value = [];
  }
};

const fetchPlayer = async () => {
  isLoading.value = true;
  try {
    const documentId = route.params.documentId;
    console.log('Suche Spieler mit documentId:', documentId);

    const populateQuery = [
      'playerlevel',
      'teams',
      'traininggroups',
      'Material',
      'Playerlog',
      'Battlebook',
      'trainings',
      'trainings.exercises',
      'Playerlog.workedonfocusareas',
      'Playerlog.needfocusareas'
    ].map((field, index) => `populate[${index}]=${field}`).join('&');

    const apiUrl = `/players?filters[documentId][$eq]=${documentId}&${populateQuery}`;
    console.log('API URL:', apiUrl);

    const response = await api.get(apiUrl);
    console.log('API Response:', response.data);

    // Angepasste Prüfung der Response
    if (!response.data) {
        throw new Error('Keine Daten in der API-Antwort');
    }

    // Prüfen ob response.data ein Array ist
    if (!Array.isArray(response.data)) {
        throw new Error('Ungültiges Datenformat: Array erwartet');
    }

    if (response.data.length === 0) {
        throw new Error(`Kein Spieler mit documentId ${documentId} gefunden`);
    }

    // Nehmen wir den ersten Spieler aus dem Array
    const playerData = response.data[0];
    console.log('Player Data:', playerData);

    // Setze die Spielerdaten - Angepasst an die neue Struktur
    player.value = {
      id: playerData.id,
      documentId: playerData.documentId,
      firstname: playerData.firstname,
      Name: playerData.Name,
      QTTR: playerData.QTTR,
      dateofbirth: playerData.dateofbirth,
      playerlevel: playerData.playerlevel,
      teams: playerData.teams || [],
      traininggroups: playerData.traininggroups || [],
      Material: playerData.Material || [],
      Playerlog: playerData.Playerlog || [],
      Battlebook: playerData.Battlebook || []
    };

    // Lade alle Trainings für die Matrix
    await fetchAllTrainings();

    // Verarbeite Trainings - Angepasst an die neue Struktur
    if (playerData.trainings?.length) {
      playerTrainings.value = playerData.trainings
        .map(training => processTrainingData(training))
        .filter(Boolean);
    } else {
      playerTrainings.value = [];
    }

    // Lade Opponent Details für Battlebook Einträge
    if (playerData.Battlebook?.length) {
      await Promise.all(
          playerData.Battlebook.map(entry =>
              fetchOpponentDetails(entry.Name)
          )
      );
    }

    console.log('Loaded Playerlog:', player.value.Playerlog);
    console.log('Loaded Battlebook:', player.value.Battlebook);

  } catch (error) {
    console.error('Detaillierter Fehler beim Laden der Spielerdaten:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
    });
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
.page-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem 1.5rem;
}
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
  color: var(--primary-color);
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
  background: var(--surface-800);
  border: 1px solid var(--surface-700);
  border-radius: var(--border-radius);
  margin-bottom: 1rem;
  color: var(--surface-0);
}

:deep(.p-card .p-card-title) {
  color: var(--surface-0);
  font-size: 1.5rem;
  font-weight: 600;
  margin-bottom: 0.5rem;
}

:deep(.p-card .p-card-subtitle) {
  color: var(--surface-0);
  font-weight: 400;
}

:deep(.p-card .p-card-content) {
  padding: 1.25rem 0;
  color: var(--surface-0);
}

:deep(.p-card .p-card-footer) {
  padding: 1.25rem 0 0 0;
  border-top: 1px solid var(--surface-border);
}

/* Accordion innerhalb der Cards */
:deep(.p-accordion .p-accordion-header .p-accordion-header-link) {
  background: var(--surface-900);
  color: var(--surface-0);
  border: 1px solid var(--surface-700);
  transition: background-color 0.2s, border-color 0.2s, color 0.2s;
}

:deep(.p-accordion .p-accordion-header:not(.p-disabled).p-highlight .p-accordion-header-link) {
  background: var(--surface-ground);
  border-color: var(--primary-color);
  color: var(--primary-color);
}

:deep(.p-accordion .p-accordion-content) {
  background: var(--surface-800);
  color: var(--surface-0);
  border: 1px solid var(--surface-700);
  border-top: 0;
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


.battlebook-entry {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.opponent-details {
  background: var(--surface-800);
  padding: 1rem;
  border-radius: 4px;
}

.detail-row {
  margin-bottom: 0.5rem;
}

.detail-row strong {
  color: var(--surface-0);
  margin-right: 0.5rem;
}

.mytt-link {
  color: var(--primary-color);
  text-decoration: none;
}

.mytt-link:hover {
  text-decoration: underline;
}

.battlebook-notes,
.opponent-notes {
  background: var(--surface-800);
  padding: 1rem;
  border-radius: 4px;
}

.battlebook-notes h4,
.opponent-notes h4 {
  color: var(--surface-0);
  margin-top: 0;
  margin-bottom: 0.5rem;
}

/* Training Matrix Dots */
.dots-container {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding: 1rem 0;
}

.training-dot {
  width: 16px;
  height: 16px;
  border-radius: 4px;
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

/* Playerlog Styles Erweiterung */
.log-entry {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.log-date {
  color: var(--surface-200);
  font-size: 0.9rem;
}

.detail-item {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.detail-note {
  background: var(--surface-800);
  padding: 1rem;
  border-radius: 4px;
}

@media (max-width: 640px) {
  .page-container {
    padding: 1rem;
  }

  .training-dot {
    width: 12px;
    height: 12px;
  }
}

.trainertable-card {
  margin-bottom: 2rem;
}

.info-item, 
.detail-row,
.material-details,
.section-content,
.battlebook-entry,
.training-details {
  color: var(--surface-0);
}

.focus-areas {
  margin-top: 1rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.focus-section h4 {
  color: var(--surface-0);
  margin: 0.5rem 0;
  font-size: 1rem;
}

.focus-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

:deep(.p-tag) {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
}

:deep(.p-tag.p-tag-success) {
  background: var(--green-500);
}

:deep(.p-tag.p-tag-warning) {
  background: var(--yellow-500);
}

</style>


