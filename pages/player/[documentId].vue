<template>
  <div v-if="isLoading" class="flex flex-col items-center justify-center gap-md p-xl">
    <ProgressSpinner />
    <span>Lade Spielerdaten...</span>
  </div>
  
  <div v-else-if="player" class="page-container">
    <div class="page-header">
      <h1 class="page-title">{{ player.firstname }} {{ player.Name }}</h1>
      <NuxtLink to="/player/">
        <Button
          label="Zurück zur Liste"
          icon="pi pi-arrow-left"
          class="p-button-primary"
        />
      </NuxtLink>
    </div>

    <!-- Top Row with Player Info and Training Matrix -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-lg mb-lg">
      <!-- Basic Info Card -->
      <Card class="card-container h-full">
        <template #header>
          <div class="flex justify-between items-center p-md">
            <h3 class="text-lg font-semibold m-0">Spielerinfos</h3>
          </div>
        </template>
        <template #content>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-md">
            <div class="flex flex-col gap-sm">
              <div class="flex items-center gap-sm">
                <strong>Name:</strong> 
                <span>{{ player.firstname }} {{ player.Name }}</span>
              </div>
              <div class="flex items-center gap-sm">
                <strong>QTTR:</strong> 
                <span>{{ player.QTTR || '-' }}</span>
              </div>
              <div class="flex items-center gap-sm">
                <strong>Geburtsdatum:</strong> 
                <span>{{ formatDate(player.dateofbirth) }}</span>
              </div>
            </div>
            <div class="flex flex-col gap-sm">
              <div class="flex items-center gap-sm">
                <strong>Level:</strong> 
                <span>{{ player.playerlevel?.Name || '-' }}</span>
              </div>
              <div class="flex items-center gap-sm">
                <strong>Teams:</strong> 
                <span>{{ player.teams?.map(team => team.Name).join(', ') || '-' }}</span>
              </div>
              <div class="flex items-center gap-sm">
                <strong>Trainingsgruppen:</strong> 
                <span>{{ player.traininggroups?.map(group => group.Name).join(', ') || '-' }}</span>
              </div>
            </div>
          </div>
        </template>
      </Card>

      <!-- Training Matrix Card -->
      <Card class="card-container h-full">
        <template #header>
          <div class="flex justify-between items-center p-md">
            <h3 class="text-lg font-semibold m-0">Trainingsteilnahme</h3>
            <Tag :severity="getParticipationSeverity(participationRate)" 
                 :value="`Teilnahmequote: ${participationRate}%`" />
          </div>
        </template>
        <template #content>
          <div class="flex flex-col gap-md p-md">
            <div class="text-sm text-secondary">
              Teilnahme an allen Trainings
            </div>
            <div v-if="recentTrainings.length === 0" class="text-sm text-secondary text-center p-md">
              Keine Trainings verfügbar
            </div>
            <div v-else class="flex flex-wrap gap-xs justify-center items-center h-full">
              <div v-for="training in recentTrainings"
                   :key="training.id"
                   class="training-dot"
                   :class="{
                     'bg-primary-500 hover:bg-primary-400': hasParticipated(training),
                     'bg-surface-100 hover:bg-surface-200': !hasParticipated(training)
                   }"
                   :title="formatTrainingTooltip(training)">
              </div>
            </div>
          </div>
        </template>
      </Card>
    </div>

    <!-- Rest of the content in full width -->
    <div class="grid grid-cols-1 gap-lg">
      <!-- Trainertisch Card -->
      <Card v-if="trainerTableLogs.length > 0" class="card-container">
        <template #header>
          <div class="flex justify-between items-center p-md">
            <h3 class="text-lg font-semibold m-0">Trainertisch Einträge</h3>
          </div>
        </template>
        <template #content>
          <Accordion v-model:activeIndex="activeTrainerTableTabs" :multiple="true">
            <AccordionTab v-for="(log, index) in trainerTableLogs"
                         :key="`trainertable-${index}`"
                         :header="formatDate(log.Date)"
                         :active="index < 3">
              <div class="flex flex-col gap-md">
                <div class="text-sm" v-html="log.Note"></div>
                
                <div v-if="log.workedonfocusareas?.length || log.needfocusareas?.length" 
                     class="flex flex-col gap-md">
                  <div v-if="log.workedonfocusareas?.length" class="flex flex-col gap-sm">
                    <h4 class="text-sm font-semibold m-0">Gearbeitet an:</h4>
                    <div class="flex flex-wrap gap-xs">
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
                  
                  <div v-if="log.needfocusareas?.length" class="flex flex-col gap-sm">
                    <h4 class="text-sm font-semibold m-0">Bedarf an:</h4>
                    <div class="flex flex-wrap gap-xs">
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
            </AccordionTab>
          </Accordion>
        </template>
      </Card>

      <!-- Player History -->
      <Card class="card-container">
        <template #header>
          <div class="flex justify-between items-center p-md">
            <h3 class="text-lg font-semibold m-0">Spielerhistorie</h3>
          </div>
        </template>
        <template #content>
          <Accordion :multiple="true">
            <AccordionTab v-for="(log, index) in sortedPlayerlog"
                         :key="`log-${index}`"
                         :header="formatLogHeader(log)">
              <div class="flex flex-col gap-md">
                <div class="text-sm text-secondary">{{ formatDate(log.Date) }}</div>
                
                <div v-if="log.__component === 'playerlog.trainertable'" 
                     class="text-sm"
                     v-html="log.Note">
                </div>

                <div v-if="log.__component === 'playerlog.trainingscamp'" class="flex flex-col gap-sm">
                  <div class="flex items-center gap-sm">
                    <strong>Dauer:</strong>
                    <span>{{ log.Days }} Tage</span>
                  </div>
                  <div class="text-sm" v-html="log.Note"></div>
                </div>

                <div v-if="log.__component === 'playerlog.competition' && log.Note"
                     class="text-sm"
                     v-html="log.Note">
                </div>
              </div>
            </AccordionTab>
          </Accordion>
        </template>
      </Card>

      <!-- Battlebook Section -->
      <Card class="card-container">
        <template #header>
          <div class="flex justify-between items-center p-md">
            <h3 class="text-lg font-semibold m-0">Battlebook</h3>
          </div>
        </template>
        <template #content>
          <Accordion :multiple="true">
            <AccordionTab v-for="entry in battlebookEntries"
                         :key="entry.id"
                         :header="entry.Name">
              <div class="flex flex-col gap-md">
                <div v-if="entry.opponentDetails" class="flex flex-col gap-sm">
                  <div class="flex items-center gap-sm">
                    <strong>Spielstil:</strong>
                    <span>{{ entry.opponentDetails.Playstyle || '-' }}</span>
                  </div>
                  <div class="flex items-center gap-sm">
                    <strong>Beläge:</strong>
                    <span>
                      VH: {{ entry.opponentDetails.Forehandrubber || '-' }},
                      RH: {{ entry.opponentDetails.Backhandrubber || '-' }}
                    </span>
                  </div>
                  <div v-if="entry.opponentDetails.LinkMyTischtennis">
                    <a :href="entry.opponentDetails.LinkMyTischtennis"
                       target="_blank"
                       rel="noopener noreferrer"
                       class="text-primary hover:text-primary-600">
                      myTischtennis Profil
                    </a>
                  </div>
                </div>

                <div v-if="entry.Note" class="flex flex-col gap-sm">
                  <h4 class="text-md font-semibold m-0">Notizen:</h4>
                  <div class="text-sm" v-html="entry.Note"></div>
                </div>

                <div v-if="entry.opponentDetails?.Note" class="flex flex-col gap-sm">
                  <h4 class="text-md font-semibold m-0">Allgemeine Notizen zum Gegner:</h4>
                  <div class="text-sm" v-html="entry.opponentDetails.Note"></div>
                </div>
              </div>
            </AccordionTab>
          </Accordion>
        </template>
      </Card>

      <!-- Equipment Section -->
      <Card v-if="player.Material?.length" class="card-container">
        <template #header>
          <div class="flex justify-between items-center p-md">
            <h3 class="text-lg font-semibold m-0">Material & Ausrüstung</h3>
          </div>
        </template>
        <template #content>
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-md">
            <Card v-for="(material, index) in player.Material"
                  :key="`material-${index}`"
                  class="card-container">
              <template #header>
                <div class="flex justify-between items-center p-md">
                  <h4 class="text-md font-semibold m-0">Schläger {{ index + 1 }}</h4>
                </div>
              </template>
              <template #content>
                <div class="flex flex-col gap-md">
                  <div class="flex flex-col gap-sm">
                    <div class="text-sm font-semibold">Holz</div>
                    <div>{{ material.Racket }}</div>
                  </div>

                  <div class="flex flex-col gap-sm">
                    <div class="text-sm font-semibold">Beläge</div>
                    <div class="flex flex-col gap-xs">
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

      <!-- Methodische Reihen -->
      <Card class="card-container">
        <template #header>
          <div class="flex justify-between items-center p-md">
            <h3 class="text-lg font-semibold m-0">Methodische Reihen</h3>
          </div>
        </template>
        <template #content>
          <div v-if="!playerProgress?.length" class="flex flex-col items-center gap-md p-xl text-secondary">
            <i class="pi pi-info-circle text-xl"></i>
            <span>Keine methodischen Reihen begonnen</span>
          </div>
          <div v-else class="grid grid-cols-1 gap-md">
            <div v-for="progress in playerProgress" 
                 :key="progress.id"
                 class="methodical-series-progress">
              <div class="progress-header" @click="progress.showDetails = !progress.showDetails">
                <i :class="['pi', progress.showDetails ? 'pi-chevron-down' : 'pi-chevron-right']" />
                <div class="progress-info">
                  <h4 class="series-name">{{ progress.methodicalSeries?.name }}</h4>
                  <div class="progress-stats">
                    <span>
                      {{ progress.completedExercises?.length || 0 }} / {{ progress.methodicalSeries?.exercises?.length || 0 }} Übungen
                    </span>
                    <span v-if="progress.lastUpdated">
                      Zuletzt: {{ formatDate(progress.lastUpdated) }}
                    </span>
                  </div>
                </div>
                <div class="progress-actions">
                  <Button
                    :label="progress.mastered ? 'Beherrscht' : 'Als beherrscht markieren'"
                    :class="['p-button-sm', progress.mastered ? 'p-button-success' : 'p-button-secondary']"
                    @click.stop="toggleMastered(progress)"
                  />
                </div>
              </div>
              <div v-if="progress.showDetails" class="exercise-list">
                <div v-for="exercise in progress.methodicalSeries?.exercises" 
                     :key="exercise.id"
                     class="exercise-item">
                  <i :class="['pi', isExerciseCompleted(progress, exercise) ? 'pi-check-circle' : 'pi-circle']"
                     :style="{ color: isExerciseCompleted(progress, exercise) ? 'var(--green-500)' : 'var(--text-color-secondary)' }" />
                  <span>{{ exercise.Name }}</span>
                </div>
              </div>
            </div>
          </div>
        </template>
      </Card>

      <!-- Training History Section -->
      <Card class="card-container">
        <template #header>
          <div class="flex justify-between items-center p-md">
            <h3 class="text-lg font-semibold m-0">Trainingsübersicht</h3>
          </div>
        </template>
        <template #content>
          <div v-if="playerTrainings.length > 0">
            <Accordion :multiple="true">
              <AccordionTab v-for="training in sortedTrainings"
                           :key="training.id"
                           :header="formatTrainingHeader(training)">
                <div class="flex flex-col gap-md">
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-sm">
                    <div class="flex items-center gap-sm">
                      <strong>Datum:</strong>
                      <span>{{ formatDate(training.date) }}</span>
                    </div>
                    <div class="flex items-center gap-sm">
                      <strong>Status:</strong>
                      <Tag :value="getStatusText(training.status)"
                           :severity="getStatusSeverity(training.status)" />
                    </div>
                  </div>
                </div>
              </AccordionTab>
            </Accordion>
          </div>
          <div v-else class="flex flex-col items-center gap-md p-xl text-secondary">
            <i class="pi pi-info-circle text-xl"></i>
            <span>Keine Trainings verfügbar</span>
          </div>
        </template>
      </Card>
    </div>
  </div>

  <div v-else class="flex flex-col items-center justify-center gap-md p-xl text-danger">
    <i class="pi pi-exclamation-triangle text-xl"></i>
    <span>Spieler konnte nicht geladen werden</span>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Accordion from 'primevue/accordion';
import AccordionTab from 'primevue/accordiontab';
import Card from 'primevue/card';
import Tag from 'primevue/tag';
import Button from 'primevue/button';
import ProgressSpinner from 'primevue/progressspinner';
import { useToast } from 'primevue/usetoast';
import { api } from '~/services/api'
import { useAuthStore } from '~/stores/auth'

// Route und Basis-Refs
const route = useRoute();
const router = useRouter();
const toast = useToast();
const player = ref(null);
const playerTrainings = ref([]);
const allTrainings = ref([]);
const opponentDetails = ref(new Map());
const isLoading = ref(true);
const activeTrainerTableTabs = ref([0, 1, 2]);
const playerProgress = ref([])
const authStore = useAuthStore()
const API_URL = 'https://trainingsplaner-strapi.onrender.com'

// Computed Properties
const sortedPlayerlog = computed(() => {
  if (!player.value?.Playerlog) return [];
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
  return [...(playerTrainings.value || [])].sort((a, b) => new Date(b.date) - new Date(a.date));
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
  if (!allTrainings.value?.length) return 0;
  
  const participatedCount = allTrainings.value.filter(training =>
    hasParticipated(training)
  ).length;
  
  return Math.round((participatedCount / allTrainings.value.length) * 100);
});

// Computed für alle Trainings
const recentTrainings = computed(() => {
  if (!allTrainings.value?.length) return [];
  
  return allTrainings.value
    .sort((a, b) => new Date(a.Date) - new Date(b.Date));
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
    documentId: training.documentId,
    date: training.Date,
    name: training.Name,
    status: training.training_status,
    description: training.Description,
    exercises: Array.isArray(training.exercises) 
      ? training.exercises.map(ex => ({
          id: ex.id,
          name: ex.Name,
          description: ex.Description,
          minutes: ex.Minutes,
          hint: ex.Hint
        })) 
      : []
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
    const response = await api.get('/trainings?populate=*&sort[0]=Date:desc');
    if (response?.data) {
      allTrainings.value = response.data.map(training => ({
        id: training.id,
        documentId: training.documentId,
        Date: training.Date,
        Name: training.Name,
        training_status: training.training_status
      }));
    }
  } catch (error) {
    console.error('Fehler beim Laden aller Trainings:', error);
    allTrainings.value = [];
  }
};

const fetchPlayerProgress = async (playerId) => {
  try {
    console.log('Fetching progress for player documentId:', player.value.documentId);
    const response = await api.get(
      `/player-progresses?populate[methodicalSeries][populate][exercises]=*&populate[player]=*&filters[player][documentId][$eq]=${player.value.documentId}`
    );
    
    console.log('Raw API Response:', response.data);
    
    if (response?.data?.data) {
      playerProgress.value = response.data.data.map(progress => {
        console.log('Processing progress data:', {
          id: progress.id,
          documentId: progress.attributes?.documentId,
          attributes: progress.attributes
        });
        
        const methodicalSeriesData = progress.attributes?.methodicalSeries?.data;
        const playerData = progress.attributes?.player?.data;
        
        return {
          id: progress.id,
          documentId: progress.attributes?.documentId, // Verwende die documentId aus den Attributen
          player: playerData ? {
            id: playerData.id,
            documentId: playerData.attributes?.documentId
          } : null,
          methodicalSeries: methodicalSeriesData ? {
            id: methodicalSeriesData.id,
            documentId: methodicalSeriesData.attributes?.documentId,
            name: methodicalSeriesData.attributes?.name,
            exercises: methodicalSeriesData.attributes?.exercises?.data?.map(ex => ({
              id: ex.id,
              documentId: ex.attributes?.documentId,
              name: ex.attributes?.Name,
              type: ex.attributes?.Type,
              minutes: ex.attributes?.Minutes,
              description: ex.attributes?.Description
            })) || []
          } : null,
          completedExercises: progress.attributes?.completedExercises || [],
          lastUpdated: progress.attributes?.lastUpdated,
          mastered: progress.attributes?.mastered || false,
          showDetails: false
        };
      });
    } else {
      console.warn('No progress data found in response');
      playerProgress.value = [];
    }
  } catch (error) {
    console.error('Fehler beim Laden der Fortschritte:', error);
    playerProgress.value = [];
  }
};

const fetchPlayer = async () => {
  isLoading.value = true;
  try {
    const documentId = route.params.documentId;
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
      'Playerlog.needfocusareas',
      'playerProgresses',
      'playerProgresses.methodicalSeries',
      'playerProgresses.methodicalSeries.exercises'
    ].map((field, index) => `populate[${index}]=${field}`).join('&');

    const response = await api.get(`/players?filters[documentId][$eq]=${documentId}&${populateQuery}`);
    
    if (!response?.data?.length) {
      throw new Error('Spieler nicht gefunden');
    }

    const playerData = response.data[0];
    
    // Setze die Spielerdaten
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

    // Lade die Fortschritte des Spielers mit documentId
    await fetchPlayerProgress(player.value.documentId);

    // Lade alle Trainings für die Matrix
    await fetchAllTrainings();

    // Verarbeite Trainings
    playerTrainings.value = playerData.trainings
      ? playerData.trainings.map(processTrainingData).filter(Boolean)
      : [];

    // Lade Opponent Details für Battlebook Einträge
    if (playerData.Battlebook?.length) {
      await Promise.all(
        playerData.Battlebook.map(entry => fetchOpponentDetails(entry.Name))
      );
    }

    // Verarbeite methodische Reihen
    playerProgress.value = playerData.playerProgresses?.map(progress => {
      console.log('Processing player progress:', progress);
      return {
        id: progress.id,
        documentId: progress.documentId, // Verwende die tatsächliche documentId
        methodicalSeries: {
          id: progress.methodicalSeries?.id,
          documentId: progress.methodicalSeries?.documentId,
          name: progress.methodicalSeries?.name,
          exercises: progress.methodicalSeries?.exercises || []
        },
        completedExercises: progress.completedExercises || [],
        lastUpdated: progress.lastUpdated,
        mastered: progress.mastered || false,
        notes: progress.notes,
        showDetails: false
      };
    }) || [];

    console.log('Player progress after mapping:', playerProgress.value);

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

// Status Text Funktion
const getStatusText = (status) => {
  switch (status) {
    case 'completed':
      return 'Abgeschlossen'
    case 'in_progress':
      return 'In Bearbeitung'
    case 'draft':
      return 'Entwurf'
    default:
      return 'Nicht gesetzt'
  }
}

// Neue Hilfsfunktion für Status-Farben
const getStatusSeverity = (status) => {
  switch (status) {
    case 'completed':
      return 'success'
    case 'in_progress':
      return 'info'
    case 'draft':
      return 'warning'
    default:
      return 'secondary'
  }
}

// Hilfsfunktion für Tooltip-Text
const formatTrainingTooltip = (training) => {
  const date = formatDate(training.Date);
  const participated = hasParticipated(training);
  return `${date} - ${training.Name || 'Training'}\n${participated ? 'Teilgenommen' : 'Nicht teilgenommen'}`;
};

// Hilfsfunktion für Teilnahmequote-Farbe
const getParticipationSeverity = (rate) => {
  if (rate >= 80) return 'success';
  if (rate >= 60) return 'warning';
  return 'danger';
};

// Hilfsfunktion für Teilnahmeprüfung
const hasParticipated = (training) => {
  if (!training || !playerTrainings.value) return false;
  return playerTrainings.value.some(pt => 
    pt.id === training.id || pt.documentId === training.documentId
  );
};

const getProgressStatus = (progress) => {
  const total = progress.methodicalSeries?.exercises?.length || 0
  const completed = progress.completedExercises?.length || 0
  
  if (completed === 0) return 'Nicht begonnen'
  if (completed === total) return 'Abgeschlossen'
  return `${completed}/${total} Übungen`
}

const getProgressSeverity = (progress) => {
  const total = progress.methodicalSeries?.exercises?.length || 0
  const completed = progress.completedExercises?.length || 0
  
  if (completed === 0) return 'danger'
  if (completed === total) return 'success'
  return 'info'
}

const navigateToSeries = (documentId) => {
  if (documentId) {
    router.push(`/methodische-reihen/details/${documentId}`)
  }
}

const isExerciseCompleted = (progress, exercise) => {
  return progress.completedExercises?.includes(exercise.id) || false
}

// Modifiziere die Verarbeitung der playerProgresses
const processPlayerData = (data) => {
  // ... existing code ...
  if (data.playerProgresses?.data) {
    player.value.playerProgresses = data.playerProgresses.data.map(progress => ({
      id: progress.id,
      documentId: progress.attributes.documentId,
      methodicalSeries: progress.attributes.methodicalSeries?.data?.attributes,
      completedExercises: progress.attributes.completedExercises || [],
      mastered: progress.attributes.mastered || false,
      showDetails: false
    }))
  }
  // ... existing code ...
}

const toggleMastered = async (progress) => {
  try {
    console.log('Toggle Mastered called with progress:', progress);
    
    if (!progress?.documentId) {
      console.error('DocumentId fehlt:', progress);
      throw new Error('DocumentId ist nicht verfügbar');
    }

    const allExercisesCompleted = progress.methodicalSeries?.exercises?.every(exercise => 
      progress.completedExercises?.includes(exercise.id)
    );

    if (!allExercisesCompleted && !progress.mastered) {
      toast.add({
        severity: 'warn',
        summary: 'Hinweis',
        detail: 'Alle Übungen müssen erst abgeschlossen sein, bevor die Reihe als beherrscht markiert werden kann',
        life: 3000
      });
      return;
    }

    const updateData = {
      data: {
        mastered: !progress.mastered,
        lastUpdated: new Date().toISOString(),
        completedExercises: progress.completedExercises
      }
    };

    if (progress.player?.documentId) {
      updateData.data.player = {
        connect: [progress.player.documentId]
      };
    }

    if (progress.methodicalSeries?.documentId) {
      updateData.data.methodicalSeries = {
        connect: [progress.methodicalSeries.documentId]
      };
    }
    
    console.log('Sending update request:', {
      endpoint: `/player-progresses/${progress.documentId}`,
      data: updateData
    });

    const response = await api.put(
      `/player-progresses/${progress.documentId}`,
      updateData
    );

    if (response.error) {
      throw new Error(response.error);
    }

    progress.mastered = !progress.mastered;
    
    toast.add({
      severity: 'success',
      summary: 'Erfolg',
      detail: `Status wurde ${progress.mastered ? 'als beherrscht' : 'als nicht beherrscht'} markiert`,
      life: 3000
    });
  } catch (error) {
    console.error('Error updating progress:', error);
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Status konnte nicht aktualisiert werden',
      life: 3000
    });
  }
};
</script>

<style>
/* Keine individuellen Styles mehr nötig, da alles über globale Klassen gesteuert wird */
.training-dot {
  width: 1rem;
  height: 1rem;
  border-radius: 9999px;
  cursor: help;
  transition: all 0.2s ease;
}

.training-dot:hover {
  transform: scale(1.25);
}

.methodical-series-progress {
  background: var(--surface-ground);
  border-radius: var(--border-radius);
  padding: 1rem;
  border: 1px solid var(--surface-border);
  margin-bottom: 1rem;
}

.progress-header {
  display: flex;
  align-items: center;
  gap: 1rem;
  cursor: pointer;
}

.progress-info {
  flex: 1;
}

.series-name {
  font-weight: 600;
  font-size: 1.1rem;
}

.progress-stats {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-top: 0.5rem;
  color: var(--text-color-secondary);
  font-size: 0.9rem;
}

.exercise-list {
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid var(--surface-border);
  margin-left: 2rem;
}

.exercise-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0;
}

.exercise-item i {
  font-size: 1.1rem;
}
</style>


