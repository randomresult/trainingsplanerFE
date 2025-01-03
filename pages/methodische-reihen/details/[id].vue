<template>
  <div class="page-container">
    <Toast position="top-right" />
    
    <div class="header-section">
      <h1 class="page-title">{{ methodicalSeries?.name || 'Methodische Reihe' }}</h1>
      <div class="button-group">
        <Button 
          icon="pi pi-print" 
          label="Drucken"
          class="p-button-primary"
          @click="printExercises"
        />
        <Button 
          icon="pi pi-copy" 
          label="In Training kopieren" 
          @click="copyToTraining" 
          class="p-button-secondary"
        />
        <Button 
          icon="pi pi-pencil" 
          label="Bearbeiten"
          class="p-button-secondary"
          @click="navigateToEdit"
        />
        <Button 
          icon="pi pi-trash" 
          label="Löschen"
          class="p-button-danger"
          @click="confirmDelete"
        />
        <NuxtLink to="/methodische-reihen">
          <Button 
            label="Zurück zur Übersicht" 
            icon="pi pi-arrow-left" 
            class="p-button-secondary"
          />
        </NuxtLink>
      </div>
    </div>

    <div class="content-grid" v-if="methodicalSeries">
      <!-- Grundinformationen -->
      <Card class="info-section">
        <template #title>
          Grundinformationen
        </template>
        <template #content>
          <div class="info-grid">
            <div class="info-item">
              <label>Kategorie</label>
              <Tag :value="methodicalSeries.category" :severity="getCategorySeverity(methodicalSeries.category)" />
            </div>
            
            <div class="info-item col-span-2" v-if="methodicalSeries.goal">
              <label>Ziel</label>
              <p class="goal-text">{{ methodicalSeries.goal }}</p>
            </div>

            <div class="info-item col-span-2" v-if="methodicalSeries.description">
              <label>Beschreibung</label>
              <div class="description-content" v-html="methodicalSeries.description"></div>
            </div>
          </div>
        </template>
      </Card>

      <!-- Übungen -->
      <Card class="exercises-section">
        <template #title>
          Übungen
        </template>
        <template #content>
          <div class="exercises-container">
            <div v-if="methodicalSeries.exercises?.length === 0" class="no-exercises">
              Keine Übungen zugeordnet
            </div>
            <div v-else class="exercise-list">
              <div v-for="(exercise, index) in methodicalSeries.exercises" 
                   :key="exercise.id"
                   class="exercise-item">
                <div class="exercise-header">
                  <div class="exercise-number">{{ index + 1 }}</div>
                  <div class="exercise-title">
                    <h3>{{ exercise.name }}</h3>
                    <div class="exercise-meta">
                      <span class="exercise-type" v-if="exercise.type">{{ exercise.type }}</span>
                      <span class="exercise-duration" v-if="exercise.minutes">{{ exercise.minutes }} Min</span>
                    </div>
                    <div class="exercise-categories" v-if="exercise.categories?.length > 0 || exercise.focusareas?.length > 0">
                      <Tag 
                        v-for="category in exercise.categories" 
                        :key="category.id"
                        :value="category.name"
                        class="category-tag"
                      />
                      <Tag 
                        v-for="focus in exercise.focusareas" 
                        :key="focus.id"
                        :value="focus.name"
                        severity="info"
                        class="focus-tag"
                      />
                    </div>
                  </div>
                  <Button
                    icon="pi pi-info-circle"
                    class="p-button-rounded p-button-text"
                    @click="showExerciseDetails(exercise)"
                    :title="'Details anzeigen'"
                  />
                </div>
              </div>
            </div>
          </div>
        </template>
      </Card>

      <!-- Spieler Fortschritt -->
      <Card class="progress-section">
        <template #title>
          Spieler Fortschritt
        </template>
        <template #content>
          <div class="progress-container">
            <div v-if="!playerProgress?.length" class="no-progress">
              Noch keine Spieler haben Übungen aus dieser Reihe absolviert
            </div>
            <div v-else class="progress-list">
              <div v-for="progress in playerProgress" 
                   :key="progress.id"
                   class="player-progress-item">
                <div class="player-row">
                  <div class="player-info" @click="progress.showDetails = !progress.showDetails">
                    <i :class="['pi', progress.showDetails ? 'pi-chevron-down' : 'pi-chevron-right']" />
                    <div class="player-details">
                      <h3>{{ progress.player.firstname }} {{ progress.player.Name }}</h3>
                      <div class="progress-stats">
                        <span class="completed-exercises">
                          {{ progress.completedExercises?.length || 0 }} / {{ methodicalSeries.exercises.length }} Übungen
                        </span>
                        <span class="last-updated" v-if="progress.lastUpdated">
                          Zuletzt: {{ formatDate(progress.lastUpdated) }}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div class="progress-actions">
                    <Button
                      :label="progress.mastered ? 'Beherrscht' : 'Als beherrscht markieren'"
                      :class="['p-button-sm', progress.mastered ? 'p-button-success' : 'p-button-secondary']"
                      @click="toggleMastered(progress)"
                    />
                  </div>
                </div>
                <div v-if="progress.showDetails" class="exercise-progress-list">
                  <div v-for="exercise in methodicalSeries.exercises" 
                       :key="exercise.id"
                       class="exercise-progress-item">
                    <i :class="['pi', isExerciseCompleted(progress, exercise) ? 'pi-check-circle' : 'pi-circle']"
                       :style="{ color: isExerciseCompleted(progress, exercise) ? 'var(--green-500)' : 'var(--text-color-secondary)' }" />
                    <span>{{ exercise.name }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </template>
      </Card>
    </div>

    <!-- Lösch-Dialog -->
    <Dialog
      v-model:visible="deleteDialog"
      modal
      header="Methodische Reihe löschen"
      :style="{ width: '450px' }"
    >
      <div class="confirmation-content">
        <i class="pi pi-exclamation-triangle mr-3" style="font-size: 2rem; color: var(--red-500);" />
        <span>Möchten Sie diese methodische Reihe wirklich löschen?</span>
      </div>
      <template #footer>
        <Button
          label="Nein"
          icon="pi pi-times"
          class="p-button-text"
          @click="deleteDialog = false"
        />
        <Button
          label="Ja"
          icon="pi pi-check"
          class="p-button-danger"
          @click="deleteMethodicalSeries"
          :loading="isDeleting"
        />
      </template>
    </Dialog>

    <!-- Übungs-Details Dialog -->
    <Dialog
      v-model:visible="exerciseDialog.visible"
      :header="exerciseDialog.exercise?.name"
      modal
      class="exercise-details-dialog"
    >
      <div class="exercise-details-content">
        <div class="detail-item" v-if="exerciseDialog.exercise?.type">
          <label>Typ:</label>
          <span>{{ exerciseDialog.exercise.type }}</span>
        </div>
        <div class="detail-item" v-if="exerciseDialog.exercise?.minutes">
          <label>Dauer:</label>
          <span>{{ exerciseDialog.exercise.minutes }} Minuten</span>
        </div>
        <div class="detail-item description" v-if="exerciseDialog.exercise?.description">
          <label>Beschreibung:</label>
          <div v-html="exerciseDialog.exercise.description"></div>
        </div>
      </div>
    </Dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Card from 'primevue/card'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Tag from 'primevue/tag'
import Tooltip from 'primevue/tooltip'
import { useToast } from 'primevue/usetoast'
import { useAuthStore } from '~/stores/auth'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()
const API_URL = 'https://trainingsplaner-strapi.onrender.com'

const methodicalSeries = ref(null)
const deleteDialog = ref(false)
const isDeleting = ref(false)
const exerciseDialog = ref({
  visible: false,
  exercise: null
})
const playerProgress = ref([])

const vTooltip = Tooltip;

const getCategorySeverity = (category) => {
  const severityMap = {
    'Technik': 'success',
    'Taktik': 'info',
    'Kondition': 'warning',
    'Mental': 'help'
  }
  return severityMap[category] || 'info'
}

const formatDate = (date) => {
  return new Date(date).toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

const toggleMastered = async (progress) => {
  try {
    console.log('Progress object:', progress);
    
    if (!progress?.documentId) {
      throw new Error('Progress DocumentId ist nicht verfügbar');
    }

    // Prüfe ob alle Übungen abgeschlossen sind
    const allExercisesCompleted = methodicalSeries.value.exercises.every(exercise => 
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

    // Verwende die documentId für den API-Aufruf
    const response = await fetch(
      `${API_URL}/api/player-progresses/${progress.documentId}`,
      {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${authStore.token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          data: {
            mastered: !progress.mastered,
            lastUpdated: new Date().toISOString()
          }
        })
      }
    );

    if (!response.ok) {
      throw new Error('Fehler beim Aktualisieren des Fortschritts');
    }

    // Aktualisiere den lokalen Status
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

const fetchMethodicalSeries = async () => {
  try {
    const response = await fetch(
      `${API_URL}/api/methodische-reihen?filters[documentId][$eq]=${route.params.id}&populate[exercises][populate]=*&populate[playerProgresses][populate][player][populate]=*`,
      {
        headers: {
          'Authorization': `Bearer ${authStore.token}`,
          'Content-Type': 'application/json'
        }
      }
    );

    if (!response.ok) {
      throw new Error('Fehler beim Laden der methodischen Reihe');
    }

    const result = await response.json();
    console.log('API Response:', result);

    if (!result.data || result.data.length === 0) {
      throw new Error('Methodische Reihe nicht gefunden');
    }

    const item = result.data[0];
    
    if (!item) {
      throw new Error('Keine Daten in der Antwort gefunden');
    }

    methodicalSeries.value = {
      id: item.id,
      documentId: item.documentId,
      name: item.name,
      category: item.category,
      goal: item.goal,
      description: item.description,
      exercises: item.exercises?.map(exercise => ({
        id: exercise.id,
        documentId: exercise.documentId,
        name: exercise.Name,
        type: exercise.Type,
        minutes: exercise.Minutes,
        description: exercise.Description,
        categories: exercise.categories?.map(cat => ({
          id: cat.id,
          name: cat.Name
        })) || [],
        focusareas: exercise.focusareas?.map(focus => ({
          id: focus.id,
          name: focus.Name
        })) || []
      })) || []
    };

    // Verarbeite den Spielerfortschritt
    playerProgress.value = item.playerProgresses?.map(progress => {
      const player = progress.player;
      
      return {
        id: progress.id,
        documentId: progress.documentId,
        player: player ? {
          id: player.id,
          firstname: player.firstname,
          Name: player.Name
        } : null,
        completedExercises: progress.completedExercises || [],
        lastUpdated: progress.lastUpdated,
        mastered: progress.mastered || false,
        showDetails: false
      };
    }) || [];

    console.log('Processed methodical series:', methodicalSeries.value);
    console.log('Player progress:', playerProgress.value);
  } catch (error) {
    console.error('Error fetching methodical series:', error);
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: error.message,
      life: 3000
    });
  }
};

const navigateToEdit = () => {
  router.push(`/methodische-reihen/edit/${route.params.id}`)
}

const confirmDelete = () => {
  deleteDialog.value = true
}

const deleteMethodicalSeries = async () => {
  isDeleting.value = true
  try {
    const response = await fetch(
      `${API_URL}/api/methodische-reihen/${route.params.id}`,
      {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${authStore.token}`,
          'Content-Type': 'application/json'
        }
      }
    )

    if (!response.ok) {
      throw new Error('Fehler beim Löschen der methodischen Reihe')
    }

    toast.add({
      severity: 'success',
      summary: 'Erfolg',
      detail: 'Methodische Reihe wurde gelöscht',
      life: 3000
    })

    router.push('/methodische-reihen')
  } catch (error) {
    console.error('Error deleting methodical series:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: error.message,
      life: 3000
    })
  } finally {
    isDeleting.value = false
    deleteDialog.value = false
  }
}

const showExerciseDetails = (exercise) => {
  exerciseDialog.value = {
    visible: true,
    exercise
  }
}

const isExerciseCompleted = (progress, exercise) => {
  return progress.completedExercises?.includes(exercise.id) || false
}

const copyToTraining = () => {
  // Übungen in den Store speichern und zur Trainings-Erstellung navigieren
  const exercises = methodicalSeries.value.exercises?.map(exercise => ({
    id: exercise.id,
    documentId: exercise.documentId,
    Name: exercise.name,
    Minutes: exercise.minutes,
    Description: exercise.description,
    categories: exercise.categories,
    focusareas: exercise.focusareas,
    playerlevels: exercise.playerlevels
  })) || []

  // Zur Trainings-Erstellung navigieren mit den Übungen als Query-Parameter
  router.push({
    path: '/trainings/create',
    query: { 
      exercises: JSON.stringify(exercises),
      fromMethodicalSeries: methodicalSeries.value.name 
    }
  })
}

const printExercises = () => {
  // Erstelle ein neues Fenster für den Druck
  const printWindow = window.open('', '_blank')
  if (!printWindow) return

  // HTML für den Druck erstellen
  const printContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>${methodicalSeries.value?.name || 'Methodische Reihe'}</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          line-height: 1.6;
          color: #000;
          margin: 2cm;
        }
        .header {
          text-align: center;
          margin-bottom: 2cm;
        }
        .header h1 {
          font-size: 24pt;
          margin: 0;
        }
        .header .category {
          font-size: 12pt;
          color: #666;
          margin-top: 0.5cm;
        }
        .section {
          margin-bottom: 1cm;
        }
        .section h2 {
          font-size: 14pt;
          border-bottom: 1px solid #ccc;
          padding-bottom: 0.2cm;
        }
        .exercise {
          margin-bottom: 0.5cm;
          page-break-inside: avoid;
        }
        .exercise-header {
          display: flex;
          justify-content: space-between;
          margin-bottom: 0.2cm;
        }
        .exercise-title {
          font-weight: bold;
        }
        .exercise-meta {
          color: #666;
          font-size: 10pt;
        }
        .exercise-description {
          margin-left: 0.5cm;
        }
        .tags {
          margin-top: 0.2cm;
        }
        .tag {
          display: inline-block;
          padding: 0.1cm 0.3cm;
          margin-right: 0.2cm;
          margin-bottom: 0.2cm;
          background: #f0f0f0;
          border-radius: 0.2cm;
          font-size: 9pt;
        }
        @media print {
          @page {
            size: A4;
            margin: 2cm;
          }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>${methodicalSeries.value?.name || 'Methodische Reihe'}</h1>
        <div class="category">Kategorie: ${methodicalSeries.value?.category || '-'}</div>
      </div>

      ${methodicalSeries.value?.goal ? `
        <div class="section">
          <h2>Ziel</h2>
          <div>${methodicalSeries.value.goal}</div>
        </div>
      ` : ''}

      ${methodicalSeries.value?.description ? `
        <div class="section">
          <h2>Beschreibung</h2>
          <div>${methodicalSeries.value.description}</div>
        </div>
      ` : ''}

      <div class="section">
        <h2>Übungen</h2>
        ${(methodicalSeries.value?.exercises || []).map((exercise, index) => `
          <div class="exercise">
            <div class="exercise-header">
              <div class="exercise-title">${index + 1}. ${exercise.name}</div>
              <div class="exercise-meta">${exercise.minutes || 0} Min.</div>
            </div>
            ${exercise.description ? `
              <div class="exercise-description">${exercise.description}</div>
            ` : ''}
            <div class="tags">
              ${(exercise.categories || []).map(cat => `
                <span class="tag">${cat.name}</span>
              `).join('')}
              ${(exercise.focusareas || []).map(focus => `
                <span class="tag">${focus.name}</span>
              `).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    </body>
    </html>
  `

  // Inhalt in das neue Fenster schreiben und drucken
  printWindow.document.write(printContent)
  printWindow.document.close()

  // Warte bis das Dokument geladen ist und drucke dann
  printWindow.onload = () => {
    printWindow.print()
    // Optional: Schließe das Fenster nach dem Drucken
    // printWindow.close()
  }
}

onMounted(() => {
  fetchMethodicalSeries()
})
</script>

<style scoped>
.page-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem 1.5rem;
}

.header-section {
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

.button-group {
  display: flex;
  gap: 1rem;
}

.content-grid {
  display: grid;
  gap: 2rem;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1.5rem;
}

.col-span-2 {
  grid-column: span 2;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.info-item label {
  font-weight: 600;
  color: var(--text-color-secondary);
}

.goal-text {
  margin: 0;
  white-space: pre-line;
}

.description-content {
  line-height: 1.6;
}

.exercises-container {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.no-exercises {
  text-align: center;
  padding: 2rem;
  color: var(--text-color-secondary);
  font-style: italic;
}

.exercise-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.exercise-item {
  background: var(--surface-ground);
  border-radius: var(--border-radius);
  padding: 1rem;
  border: 1px solid var(--surface-border);
}

.exercise-header {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.exercise-number {
  background: var(--primary-color);
  color: var(--primary-color-text);
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
}

.exercise-title {
  flex: 1;
}

.exercise-title h3 {
  margin: 0;
  font-size: 1.1rem;
}

.exercise-type {
  font-size: 0.875rem;
  color: var(--text-color-secondary);
}

.confirmation-content {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  padding: 1rem 0;
}

.exercise-details-dialog {
  max-width: 600px;
}

.exercise-details-content {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.detail-item {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.detail-item label {
  font-weight: 600;
  color: var(--text-color-secondary);
}

.detail-item.description {
  margin-top: 1rem;
}

.progress-container {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.no-progress {
  text-align: center;
  padding: 2rem;
  color: var(--text-color-secondary);
  font-style: italic;
}

.progress-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.player-progress-item {
  display: flex;
  flex-direction: column;
  background: var(--surface-ground);
  border-radius: var(--border-radius);
  padding: 1rem;
  border: 1px solid var(--surface-border);
}

.player-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.player-info {
  display: flex;
  align-items: center;
  gap: 1rem;
  cursor: pointer;
}

.player-details {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.player-details h3 {
  margin: 0;
  font-size: 1.1rem;
}

.progress-stats {
  display: flex;
  gap: 1rem;
  color: var(--text-color-secondary);
  font-size: 0.9rem;
}

.progress-actions {
  display: flex;
  gap: 0.5rem;
}

.exercise-progress-list {
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid var(--surface-border);
  width: 100%;
}

.exercise-progress-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0;
  margin-left: 2rem;
}

.exercise-progress-item i {
  font-size: 1.1rem;
}

@media (max-width: 768px) {
  .header-section {
    flex-direction: column;
    gap: 1rem;
    align-items: flex-start;
  }

  .button-group {
    width: 100%;
    flex-wrap: wrap;
  }

  .button-group .p-button {
    flex: 1;
    min-width: 150px;
  }

  .info-grid {
    grid-template-columns: 1fr;
  }

  .col-span-2 {
    grid-column: auto;
  }

  .player-row {
    flex-direction: column;
    gap: 1rem;
    align-items: flex-start;
  }

  .progress-actions {
    width: 100%;
  }

  .progress-actions .p-button {
    width: 100%;
  }
}
</style> 