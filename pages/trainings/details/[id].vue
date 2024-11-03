// pages/trainings/details/[id].vue
<template>
  <div class="p-grid">
    <div class="p-col-12">
      <Card>
        <template #header>
          <div class="p-d-flex p-jc-between p-ai-center">
            <h2>{{ training?.Name || 'Training Details' }}</h2>
            <span>{{ formatDate(training?.Date) }}</span>
          </div>
        </template>

        <template #content>
          <div v-if="pending">Lädt Training...</div>
          <div v-else-if="error">Fehler beim Laden: {{ error }}</div>
          <div v-else>
            <!-- Training Status -->
            <div class="status-section p-mb-4">
              <h3>Status</h3>
              <div class="status-badge">
                {{ training?.training_status || 'Nicht gesetzt' }}
              </div>
              <div>Gestartet am: {{ formatDate(training?.startedAt) }}</div>
            </div>

            <!-- Teilnehmer -->
            <div class="players-section p-mb-4">
              <h3>Teilnehmer</h3>
              <div v-if="training?.players?.length" class="player-list">
                <div v-for="player in training.players" :key="player.id" class="player-item">
                  {{ player.firstname }} {{ player.Name }}
                  <span v-if="player.QTTR" class="qttr">(TTR: {{ player.QTTR }})</span>
                </div>
              </div>
              <div v-else>Keine Teilnehmer zugewiesen</div>
            </div>

            <!-- Sequenzen -->
            <div class="sequences-section">
              <h3>Sequenzen</h3>
              <div v-if="training?.sequences?.length" class="sequence-list">
                <div v-for="sequence in training.sequences" :key="sequence.id" class="sequence-item">
                  {{ sequence.Name }}
                </div>
              </div>
              <div v-else>Keine Sequenzen vorhanden</div>
            </div>
          </div>
        </template>

        <template #footer>
          <div class="p-d-flex p-jc-between">
            <Button
                label="Zurück zur Übersicht"
                icon="pi pi-arrow-left"
                @click="navigateToIndex"
                class="p-button-secondary"
            />
            <Button
                v-if="training?.training_status === 'in_progress'"
                label="Training abschließen"
                icon="pi pi-check"
                @click="completeTraining"
                class="p-button-success"
            />
          </div>
        </template>
      </Card>
    </div>

    <!-- Confirmation Dialog -->
    <Dialog
        v-model:visible="showConfirmDialog"
        modal
        header="Training abschließen"
        :style="{ width: '350px' }"
    >
      <div class="confirmation-content">
        <i class="pi pi-exclamation-triangle p-mr-3" style="font-size: 2rem" />
        <span>Möchten Sie das Training wirklich abschließen?</span>
      </div>
      <template #footer>
        <Button
            label="Nein"
            icon="pi pi-times"
            @click="showConfirmDialog = false"
            class="p-button-text"
        />
        <Button
            label="Ja"
            icon="pi pi-check"
            @click="confirmComplete"
            class="p-button-text"
            autofocus
        />
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useToast } from 'primevue/usetoast'

const route = useRoute()
const documentId = route.params.id
const toast = useToast()
const showConfirmDialog = ref(false)

// Training laden
const { data: trainingData, pending, error } = await useFetch(
    `https://trainingsplaner-strapi.onrender.com/api/trainings/${documentId}?populate=*`
)

const training = computed(() => trainingData.value?.data)

// Datum formatieren
const formatDate = (dateString) => {
  if (!dateString) return '-'
  return new Date(dateString).toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// Navigation zurück zur Übersicht
const navigateToIndex = () => {
  navigateTo('/trainings')
}

// Dialog öffnen für Trainingsabschluss
const completeTraining = () => {
  showConfirmDialog.value = true
}

// Training abschließen bestätigen
const confirmComplete = async () => {
  try {
    const response = await useFetch(`https://trainingsplaner-strapi.onrender.com/api/trainings/${documentId}`, {
      method: 'PUT',
      body: {
        data: {
          training_status: 'completed'
        }
      },
      headers: {
        'Content-Type': 'application/json'
      }
    })

    if (response) {
      toast.add({
        severity: 'success',
        summary: 'Training abgeschlossen',
        detail: 'Das Training wurde erfolgreich abgeschlossen',
        life: 3000
      })
      showConfirmDialog.value = false

      // Seite neu laden um aktualisierten Status zu zeigen
      window.location.reload()
    }
  } catch (error) {
    console.error('Error completing training:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Beim Abschließen des Trainings ist ein Fehler aufgetreten',
      life: 3000
    })
  }
}
</script>

<style scoped>
.status-badge {
  display: inline-block;
  padding: 0.5rem 1rem;
  background-color: #e9ecef;
  border-radius: 4px;
  margin: 0.5rem 0;
}

.player-list, .sequence-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.player-item, .sequence-item {
  padding: 0.5rem;
  background-color: #f8f9fa;
  border-radius: 4px;
}

.qttr {
  color: #6c757d;
  margin-left: 0.5rem;
  font-size: 0.875rem;
}

.confirmation-content {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  padding: 1rem;
}

.p-mb-4 {
  margin-bottom: 1.5rem !important;
}

.p-d-flex {
  display: flex !important;
}

.p-jc-between {
  justify-content: space-between !important;
}

.p-jc-end {
  justify-content: flex-end !important;
}

.p-ai-center {
  align-items: center !important;
}

.p-mr-3 {
  margin-right: 1rem !important;
}
</style>