<template>
  <div v-if="opponent && !isLoading" class="page-container">
    <!-- Header Section -->
    <div class="player-header">
      <h1 class="page-title">{{ opponent.Name }}</h1>
      <NuxtLink to="/opponent/">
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
              <div class="info-item"><strong>Name:</strong> {{ opponent.Name }}</div>
              <div class="info-item"><strong>Last edit</strong><span class="date-badge">{{ formatDate(opponent.updatedAt) }}</span></div>
              <div class="info-item"><strong>Playstyle</strong><span class="date-badge">{{ opponent.Playstyle }}</span></div>
              <div class="info-item"><strong>Playhand</strong><span class="date-badge">{{ opponent.Playhand }}</span></div>
              <div class="info-item"><strong>Forehand Rubber</strong><span class="date-badge">{{ opponent.Forehandrubber }}</span></div>
              <div class="info-item"><strong>Backhand Rubber</strong><span class="date-badge">{{ opponent.Backhandrubber }}</span></div>

            </div>
            <div class="info-column">
              <div class="info-item">
                <strong>Note:</strong>
                <div v-html="opponent.Note"></div>
              </div>
            </div>
          </div>
        </template>
      </Card>
      <!-- Training Matrix Card -->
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
const opponent = ref(null);

const isLoading = ref(true);
const formatDate = (dateString) => {
  if (!dateString) return '-'
  return new Date(dateString).toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

const fetchOpponent = async () => {
  isLoading.value = true;
  try {
    const documentId = route.params.documentId;


    const response = await fetch(
        `https://trainingsplaner-strapi.onrender.com/api/opponents/${documentId}?populate=*`
    );

    if (!response.ok) throw new Error('Opponent nicht gefunden');

    const result = await response.json();
    opponent.value = result.data;





  } catch (error) {
    console.error('Fehler beim Laden der Spielerdaten:', error);
    opponent.value = null;
  } finally {
    isLoading.value = false;
  }
};

// Lifecycle Hooks
onMounted(() => {
  fetchOpponent();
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


</style>


