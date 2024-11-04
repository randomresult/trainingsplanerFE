<template>
  <div v-if="player" class="page-container">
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

      <!-- Training History Section -->
      <Card class="history-card">
        <template #title>
          <div class="card-section-title">Trainingsübersicht</div>
        </template>
        <template #content>
          <DataTable :value="playerTrainings"
                     class="training-table"
                     :paginator="true"
                     :rows="5"
                     sortField="date"
                     :sortOrder="-1"
                     responsiveLayout="stack">
            <Column field="date" header="Datum" :sortable="true">
              <template #body="slotProps">
                {{ formatDate(slotProps.data.date) }}
              </template>
            </Column>
            <Column field="type" header="Typ" :sortable="true" />
            <Column field="duration" header="Dauer" :sortable="true">
              <template #body="slotProps">
                {{ slotProps.data.duration }} Min.
              </template>
            </Column>
            <Column field="intensity" header="Intensität" :sortable="true">
              <template #body="slotProps">
                <Tag :severity="getIntensityLevel(slotProps.data.intensity)">
                  {{ slotProps.data.intensity }}
                </Tag>
              </template>
            </Column>
          </DataTable>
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
    </div>
  </div>
  <div v-else class="loading-state">
    <ProgressSpinner />
    <p>Lade Spielerdaten...</p>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useRoute } from 'vue-router';
import Accordion from 'primevue/accordion';
import AccordionTab from 'primevue/accordiontab';
import Card from 'primevue/card';
import DataTable from 'primevue/datatable';
import Column from 'primevue/column';
import Tag from 'primevue/tag';
import Button from 'primevue/button';
import ProgressSpinner from 'primevue/progressspinner';

const route = useRoute();
const player = ref(null);
const playerTrainings = ref([
  // Beispieldaten - ersetzen Sie diese durch echte API-Daten
  { date: '2024-03-01', type: 'Einzeltraining', duration: 60, intensity: 'Hoch' },
  { date: '2024-02-28', type: 'Gruppentraining', duration: 90, intensity: 'Mittel' },
  { date: '2024-02-25', type: 'Techniktraining', duration: 45, intensity: 'Niedrig' }
]);

const sortedPlayerlog = computed(() => {
  if (!player.value?.Playerlog) return [];
  return [...player.value.Playerlog].sort((a, b) => new Date(b.Date) - new Date(a.Date));
});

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

const getIntensityLevel = (intensity) => {
  const levels = {
    'Hoch': 'danger',
    'Mittel': 'warning',
    'Niedrig': 'success'
  };
  return levels[intensity] || 'info';
};

const fetchPlayer = async () => {
  try {
    const documentId = route.params.documentId;
    const response = await fetch(
        `https://trainingsplaner-strapi.onrender.com/api/players/${documentId}?populate=*`
    );

    if (!response.ok) throw new Error('Spieler nicht gefunden');
    const result = await response.json();
    player.value = result.data;
  } catch (error) {
    console.error('Fehler beim Laden der Spielerdaten:', error);
  }
};

// Initial data fetch
fetchPlayer();
</script>

<style scoped>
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