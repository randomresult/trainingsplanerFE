<template>
  <div class="trainings-container">
    <!-- Header mit Titel und Plus-Button -->
    <div class="page-header">
      <h1 class="header-title">
        Meine Trainings {{ trainings?.length ? `(${trainings.length})` : '' }}
      </h1>
      <Button
          icon="pi pi-plus"
          class="p-button-rounded p-button-primary create-button"
          @click="navigateToCreate"
          aria-label="Training erstellen"
      />
    </div>

    <!-- Loading State -->
    <div v-if="pending" class="loading-state">
      <ProgressSpinner />
      <span>Lädt Trainings...</span>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="error-state">
      <i class="pi pi-exclamation-triangle"></i>
      <span>Fehler beim Laden der Trainings: {{ error }}</span>
    </div>

    <!-- Trainings Grid -->
    <div v-else-if="trainings?.length" class="trainings-grid">
      <Card v-for="training in trainings"
            :key="training.id"
            class="training-card">
        <template #header>
          <div class="card-header">
            <h3 class="card-title">{{ training.Name || 'Kein Name' }}</h3>
            <span class="date-badge">{{ formatDate(training.Date) }}</span>
          </div>
        </template>

        <template #content>
          <div class="training-content">
            <!-- Training Description -->
            <div v-if="training.Description" class="training-description">
              <p v-html="training.Description"></p>
            </div>

            <!-- Übungen Counter -->
            <div v-if="training?.exercises?.length" class="exercises-counter">
              <i class="pi pi-list"></i>
              <span>{{ training.exercises.length }} Übungen</span>
            </div>

            <!-- Status Badge -->
            <div class="status-badge" :class="`status-${training.training_status || 'draft'}`">
              {{ getStatusText(training.training_status) }}
            </div>
          </div>
        </template>

        <template #footer>
          <div class="card-actions">
            <!-- Training im Status "draft" -->
            <template v-if="training.training_status === 'draft'">
              <Button
                  icon="pi pi-play"
                  class="p-button-success"
                  aria-label="Training starten"
                  @click="openPlayerSelection(training)"
              />
              <Button
                  icon="pi pi-list"
                  class="p-button-primary"
                  aria-label="Training Details"
                  @click="navigateToDetails(training.documentId)"
              />
              <Button
                  icon="pi pi-trash"
                  class="p-button-danger"
                  aria-label="Training löschen"
                  @click="confirmDelete(training)"
              />
            </template>

            <!-- Training im Status "in_progress" -->
            <template v-else-if="training.training_status === 'in_progress'">
              <Button
                  icon="pi pi-spin pi-spinner"
                  class="p-button-info"
                  aria-label="Training läuft"
                  disabled
              />
              <Button
                  icon="pi pi-list"
                  class="p-button-primary"
                  aria-label="Training Details"
                  @click="navigateToDetails(training.documentId)"
              />
            </template>

            <!-- Training im Status "completed" -->
            <template v-else-if="training.training_status === 'completed'">
              <Button
                  icon="pi pi-check-circle"
                  class="p-button-secondary"
                  aria-label="Training beendet"
                  disabled
              />
              <Button
                  icon="pi pi-list"
                  class="p-button-primary"
                  aria-label="Training Details"
                  @click="navigateToDetails(training.documentId)"
              />
            </template>

            <!-- "Als Vorlage verwenden" Button -->
            <Button
                icon="pi pi-copy"
                class="p-button-secondary"
                aria-label="Als Vorlage verwenden"
                @click="useAsTemplate(training.documentId)"
            />
          </div>
        </template>
      </Card>
    </div>

    <!-- No Data State -->
    <div v-else class="no-data-state">
      <i class="pi pi-info-circle"></i>
      <span>Keine Trainings verfügbar</span>
    </div>

    <!-- Player Selection Dialog -->
    <PlayerSelectionDialog
        v-model="showPlayerSelection"
        :training-id="selectedTrainingId"
        :document-id="selectedDocumentId"
        @confirm="onTrainingStarted"
        @cancel="showPlayerSelection = false"
    />

    <!-- Neuer Confirm Dialog -->
    <ConfirmDialog></ConfirmDialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import PlayerSelectionDialog from './components/PlayerSelectionDialog.vue'
import Card from 'primevue/card'
import Button from 'primevue/button'
import ProgressSpinner from 'primevue/progressspinner'
import ConfirmDialog from 'primevue/confirmdialog'
import { useConfirm } from "primevue/useconfirm";

const showPlayerSelection = ref(false)
const selectedTrainingId = ref(null)
const selectedDocumentId = ref(null)

const confirm = useConfirm();

// Daten laden mit Error und Loading Status
const { data: trainingsData, pending, error } = await useFetch('https://trainingsplaner-strapi.onrender.com/api/trainings?populate=*')

// Computed property für die Trainings mit Null-Check
const trainings = computed(() => {
  if (!trainingsData.value?.data) return []
  return [...trainingsData.value.data].sort((a, b) => {
    const dateA = a.date || a.Date || a.createdAt || new Date(0)
    const dateB = b.date || b.Date || b.createdAt || new Date(0)
    return new Date(dateB) - new Date(dateA)
  })
})

// Datum formatieren mit Null-Check
const formatDate = (dateString) => {
  if (!dateString) return '-'
  return new Date(dateString).toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

// Status Text formatieren
const getStatusText = (status) => {
  switch (status) {
    case 'completed':
      return 'Abgeschlossen';
    case 'in_progress':
      return 'In Bearbeitung';
    case 'draft':
      return 'Entwurf';
    default:
      return 'Nicht gesetzt';
  }
};

// Navigation zur Create-Seite
const navigateToCreate = () => {
  navigateTo('/trainings/create')
}

// Navigation zur Detail-Seite
const navigateToDetails = (documentId) => {
  navigateTo(`/trainings/details/${documentId}`)
}

// Training starten Dialog öffnen
const openPlayerSelection = (training) => {
  selectedTrainingId.value = training.id
  selectedDocumentId.value = training.documentId
  showPlayerSelection.value = true
}

// Nach erfolgreichem Start
const onTrainingStarted = (selectedPlayers) => {
  const documentId = selectedDocumentId.value
  navigateTo(`/trainings/details/${documentId}`)
}

// Training als Vorlage verwenden
const useAsTemplate = (documentId) => {
  navigateTo(`/trainings/create?template=${documentId}`)
}

// Client-seitige Initialisierung der Tooltips
onMounted(() => {
  if (process.client) {
    // Tooltips können hier initialisiert werden, falls nötig
  }
})

const confirmDelete = (training) => {
  confirm.require({
    message: 'Möchten Sie dieses Training wirklich löschen?',
    header: 'Löschen bestätigen',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Ja, löschen',
    rejectLabel: 'Abbrechen',
    accept: () => deleteTraining(training),
  });
};

const deleteTraining = async (training) => {
  try {
    const response = await fetch(`https://trainingsplaner-strapi.onrender.com/api/trainings/${training.documentId}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      throw new Error('Fehler beim Löschen des Trainings');
    }

    // UI aktualisieren
    trainingsData.value.data = trainingsData.value.data.filter(t => t.documentId !== training.documentId);
    
  } catch (error) {
    console.error('Fehler beim Löschen:', error);
  }
};
</script>

<style scoped>
.trainings-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1.5rem;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

.header-title {
  color: var(--primary-color);
  font-size: 1.75rem;
  font-weight: 600;
  margin: 0;
}

.create-button {
  width: 3rem;
  height: 3rem;
  transition: transform 0.2s;
}

.create-button:hover {
  transform: scale(1.1);
}

.trainings-grid {
  display: grid;
  gap: 1.5rem;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
}

.training-card {
  transition: transform 0.2s;
}

.training-card:hover {
  transform: translateY(-2px);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  background: var(--surface-800);
}

.card-title {
  color: var(--surface-0);
  font-size: 1.25rem;
  margin: 0;
}

.date-badge {
  background: var(--surface-700);
  color: var(--surface-0);
  padding: 0.25rem 0.75rem;
  border-radius: 1rem;
  font-size: 0.875rem;
}

.training-content {
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.training-description {
  color: var(--surface-200);
  font-size: 0.9rem;
  line-height: 1.5;
}

.training-description :deep(p) {
  margin: 0;
}

.exercises-counter {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--surface-200);
  font-size: 0.9rem;
}

.status-badge {
  display: inline-flex;
  align-self: flex-start;
  padding: 0.25rem 0.75rem;
  border-radius: 1rem;
  font-size: 0.875rem;
}

.status-completed {
  background: var(--green-900);
  color: var(--green-100);
}

.status-in_progress {
  background: var(--blue-900);
  color: var(--blue-100);
}

.status-draft {
  background: var(--surface-700);
  color: var(--surface-0);
}

.card-actions {
  display: flex;
  gap: 0.5rem;
  justify-content: flex-end;
  padding: 1rem;
  background: var(--surface-800);
  border-top: 1px solid var(--surface-700);
}

.loading-state,
.error-state,
.no-data-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 2rem;
  color: var(--surface-200);
  text-align: center;
}

.loading-state :deep(.p-progress-spinner) {
  width: 50px;
  height: 50px;
}

.error-state i,
.no-data-state i {
  font-size: 2rem;
}

.error-state i {
  color: var(--red-500);
}

.no-data-state i {
  color: var(--surface-400);
}

/* PrimeVue Component Overrides */
:deep(.p-card) {
  background: var(--surface-900);
  border: 1px solid var(--surface-700);
}

:deep(.p-card-content) {
  padding: 0 !important;
  background: var(--surface-900);
}

:deep(.p-button) {
  width: 2.5rem;
  height: 2.5rem;
  padding: 0;
}

:deep(.p-button .p-button-icon) {
  font-size: 1rem;
}

:deep(.p-button:disabled) {
  opacity: 0.6;
}

/* Hover Effekte für Buttons mit aria-label */
:deep(.p-button[aria-label]:hover)::after {
  content: attr(aria-label);
  position: absolute;
  bottom: 100%;
  left: 50%;
  transform: translateX(-50%);
  background: var(--surface-800);
  color: var(--surface-0);
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  font-size: 0.875rem;
  white-space: nowrap;
  pointer-events: none;
  margin-bottom: 0.5rem;
  z-index: 1000;
}

/* Responsive Adjustments */
@media (max-width: 640px) {
  .trainings-container {
    padding: 1rem;
  }

  .trainings-grid {
    grid-template-columns: 1fr;
  }

  .card-actions {
    flex-wrap: wrap;
    gap: 0.75rem;
  }

  :deep(.p-button) {
    flex: 1;
  }
}

@media (max-width: 480px) {
  .card-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
  }

  .date-badge {
    align-self: flex-start;
  }
}
</style>