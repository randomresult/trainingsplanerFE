<template>
  <div class="exercise-container">
    <Card class="exercise-card">
      <template #header>
        <div class="exercise-header">
          <h2 class="exercise-title">{{ exercise?.Name || 'Übungsdetails' }}</h2>
          <div class="header-actions">
            <Button
                icon="pi pi-print"
                class="p-button-primary"
                @click="printExercise"
                aria-label="Übung drucken"
            />
            <Button
                icon="pi pi-pencil"
                class="p-button-secondary"
                @click="navigateToEdit"
                aria-label="Übung bearbeiten"
            />
            <Button
                icon="pi pi-copy"
                class="p-button-secondary"
                @click="copyExercise"
                aria-label="Übung kopieren"
            />
          </div>
        </div>
      </template>

      <template #content>
        <div v-if="pending || loading" class="loading-state">
          <i class="pi pi-spin pi-spinner" style="font-size: 2rem"></i>
          <span>Lädt Übung...</span>
        </div>

        <div v-else-if="error" class="error-state">
          <i class="pi pi-times-circle"></i>
          <span>Fehler beim Laden: {{ error }}</span>
        </div>

        <div v-else-if="!exercise" class="error-state">
          <i class="pi pi-times-circle"></i>
          <span>Keine Übung gefunden</span>
        </div>

        <div v-else class="exercise-content">
          <!-- Duration -->
          <section v-if="exercise.Minutes" class="duration-section">
            <h3 class="section-title">Dauer</h3>
            <div class="duration-badge">
              <i class="pi pi-clock"></i>
              {{ exercise.Minutes }} Minuten
            </div>
          </section>

          <!-- Description -->
          <section v-if="exercise.Description" class="description-section">
            <h3 class="section-title">Beschreibung</h3>
            <div class="exercise-description" v-html="exercise.Description"></div>
            <!-- Videos Section -->
            <div v-if="displayVideos.length > 0" class="videos-section">
              <h4 class="videos-title">{{ displayVideos.length > 1 ? 'Videos' : 'Video' }}</h4>
              <div class="videos-grid">
                <div v-for="(video, index) in displayVideos" :key="index" class="video-card" @click="openVideo(video)">
                  <i class="pi pi-play-circle video-icon"></i>
                  <span class="video-title">{{ video.title }}</span>
                </div>
              </div>
            </div>
          </section>

          <!-- Exercise Steps -->
          <section v-if="exercise.Steps?.length" class="steps-section">
            <h3 class="section-title">Durchführung</h3>
            <div v-for="(step, index) in exercise.Steps"
                 :key="index"
                 class="step-item">
              <div class="step-header">
                <span class="step-number">{{ index + 1 }}</span>
                <span v-if="step.Name" class="step-name">{{ step.Name }}</span>
              </div>
              <div class="step-content">
                <div class="step-main-content">
                  <div v-if="step.Description"
                       class="step-description"
                       v-html="step.Description">
                  </div>
                </div>
                <!-- Thumbnail rechts -->
                <div v-if="step.Image" class="step-image-container">
                  <img
                    :src="step.Image?.formats?.thumbnail?.url 
                      ? `https://trainingsplaner-strapi.onrender.com${step.Image.formats.thumbnail.url}`
                      : step.Image?.url 
                      ? `https://trainingsplaner-strapi.onrender.com${step.Image.url}`
                      : ''"
                    :alt="step.Name"
                    class="step-thumbnail"
                    @click="openImageModal(step)"
                  />
                </div>
              </div>
            </div>
          </section>

          <!-- Exercise Hint -->
          <section v-if="exercise.Hint" class="hint-section">
            <h3 class="section-title">Hinweise</h3>
            <div class="exercise-hint">
              <i class="pi pi-info-circle"></i>
              <div v-html="exercise.Hint"></div>
            </div>
          </section>

          <!-- Categories -->
          <section v-if="exercise.categories?.length" class="categories-section">
            <h3 class="section-title">Kategorien</h3>
            <div class="categories-list">
              <span v-for="category in exercise.categories"
                    :key="category.id"
                    class="category-badge">
                {{ category.Name }}
              </span>
            </div>
          </section>

          <!-- Focus Areas -->
          <section v-if="exercise.focusareas?.length" class="focus-section">
            <h3 class="section-title">Schwerpunkte</h3>
            <div class="focus-badges">
              <span v-for="focus in exercise.focusareas"
                    :key="focus.id"
                    class="focus-badge">
                {{ focus.Name }}
              </span>
            </div>
          </section>
        </div>
      </template>

      <template #footer>
        <div class="footer-actions">
          <Button
              label="Zurück zur Übersicht"
              icon="pi pi-arrow-left"
              @click="navigateToIndex"
              class="p-button-secondary"
          />
        </div>
      </template>
    </Card>
  </div>
  <template>
    <ExerciseForm />
  </template>

  <!-- Modal-Komponente -->
  <ImageModal
    v-model:visible="showImageModal"
    :image-url="selectedImageUrl"
    :title="selectedImageTitle"
  />
  
  <!-- Video Modal -->
  <VideoModal
    v-if="selectedVideo"
    v-model:visible="showVideoModal"
    :url="selectedVideo.url"
    :title="selectedVideo.title"
  />
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import Card from 'primevue/card'
import Button from 'primevue/button'
import ExerciseForm from '~/components/exercises/ExerciseForm.vue'
import ImageModal from '~/components/common/ImageModal.vue'
import VideoModal from '~/components/VideoModal.vue'
import { api } from '~/services/api'

const route = useRoute()
const documentId = route.params.id
const loading = ref(false)

// Exercise laden mit allen Relationen
const { data: exerciseData, pending, error } = await useAsyncData(
  'exercise',
  () => api.get(`/exercises/${documentId}?populate[Videos]=*&populate[Steps][populate]=*&populate[categories]=*&populate[focusareas]=*`)
)

// Exercise ref
const exercise = ref({
  id: null,
  Name: '',
  Description: '',
  Hint: '',
  Minutes: null,
  Steps: [],
  categories: [],
  focusareas: [],
  videos: [],
  VideoUrl: ''
})

// Computed für Video-Anzeige (unterstützt sowohl neue videos als auch altes VideoUrl)
const displayVideos = computed(() => {
  // Zuerst prüfen ob es neue Videos gibt
  if (exercise.value.videos && exercise.value.videos.length > 0) {
    console.log('Videos gefunden:', exercise.value.videos)
    return exercise.value.videos.map((video, index) => ({
      url: video.url,
      title: video.headline || `Video ${index + 1}`
    }))
  }
  
  // Fallback für alte VideoUrl Struktur
  if (exercise.value.VideoUrl) {
    console.log('Fallback auf VideoUrl:', exercise.value.VideoUrl)
    return [{
      url: exercise.value.VideoUrl,
      title: 'Video'
    }]
  }
  
  console.log('Keine Videos gefunden')
  return []
})

// Watch auf exerciseData und verarbeite die Daten
watch(exerciseData, (newData) => {
  if (newData?.data) {
    const data = newData.data

    exercise.value = {
      id: data.id,
      documentId: data.documentId,
      Name: data.Name,
      Description: data.Description,
      Hint: data.Hint,
      Minutes: data.Minutes,
      Steps: data.Steps?.map(step => ({
        id: step.id,
        Name: step.Name,
        Description: step.Description,
        Image: step.Image
      })) || [],
      categories: data.categories || [],
      focusareas: data.focusareas || [],
      videos: data.Videos || [],
      VideoUrl: data.VideoUrl || ''
    }
  }
}, { immediate: true })

// Navigation zurück zur Übersicht
const navigateToIndex = () => {
  navigateTo('/exercises')
}

// Navigation zur Edit-Seite
const navigateToEdit = () => {
  navigateTo(`/exercises/edit/${documentId}`)
}

// Übung kopieren
const copyExercise = () => {
  navigateTo(`/exercises/create?template=${documentId}`)
}

// Für das Modal
const showImageModal = ref(false)
const selectedImageUrl = ref('')
const selectedImageTitle = ref('')

const openImageModal = (step) => {
  if (step.Image?.formats?.medium?.url) {
    selectedImageUrl.value = `https://trainingsplaner-strapi.onrender.com${step.Image.formats.medium.url}`
    selectedImageTitle.value = step.Name
    showImageModal.value = true
  } else if (step.Image?.url) {
    // Fallback auf die Original-URL, falls keine Formate verfügbar sind
    selectedImageUrl.value = `https://trainingsplaner-strapi.onrender.com${step.Image.url}`
    selectedImageTitle.value = step.Name
    showImageModal.value = true
  }
}

// Video öffnen
const selectedVideo = ref(null)
const showVideoModal = ref(false)

const openVideo = (video) => {
  selectedVideo.value = video
  showVideoModal.value = true
}

const printExercise = () => {
  // Erstelle ein neues Fenster für den Druck
  const printWindow = window.open('', '_blank')
  if (!printWindow) return

  // HTML für den Druck erstellen
  const printContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>${exercise.value?.Name || 'Übung'}</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          line-height: 1.6;
          color: #000;
          margin: 2cm;
        }
        .header {
          text-align: center;
          margin-bottom: 1cm;
        }
        .header h1 {
          font-size: 24pt;
          margin: 0;
        }
        .meta {
          margin-top: 0.5cm;
          font-size: 12pt;
          color: #666;
        }
        .section {
          margin-bottom: 1cm;
        }
        .section h2 {
          font-size: 14pt;
          border-bottom: 1px solid #ccc;
          padding-bottom: 0.2cm;
        }
        .step {
          margin-bottom: 0.5cm;
          page-break-inside: avoid;
        }
        .step-header {
          display: flex;
          align-items: center;
          gap: 0.5cm;
          margin-bottom: 0.2cm;
        }
        .step-number {
          background: #f0f0f0;
          width: 1.5cm;
          height: 1.5cm;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          font-weight: bold;
        }
        .step-title {
          font-weight: bold;
        }
        .step-description {
          margin-left: 2cm;
        }
        .tags {
          margin-top: 0.5cm;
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
        <h1>${exercise.value?.Name || 'Übung'}</h1>
        <div class="meta">
          ${exercise.value?.Minutes ? `Dauer: ${exercise.value.Minutes} Minuten` : ''}
        </div>
      </div>

      ${exercise.value?.Description ? `
        <div class="section">
          <h2>Beschreibung</h2>
          <div>${exercise.value.Description}</div>
        </div>
      ` : ''}

      ${exercise.value?.Steps?.length ? `
        <div class="section">
          <h2>Durchführung</h2>
          ${exercise.value.Steps.map((step, index) => `
            <div class="step">
              <div class="step-header">
                <div class="step-number">${index + 1}</div>
                ${step.Name ? `<div class="step-title">${step.Name}</div>` : ''}
              </div>
              ${step.Description ? `
                <div class="step-description">${step.Description}</div>
              ` : ''}
            </div>
          `).join('')}
        </div>
      ` : ''}

      ${exercise.value?.Hint ? `
        <div class="section">
          <h2>Hinweise</h2>
          <div>${exercise.value.Hint}</div>
        </div>
      ` : ''}

      <div class="tags">
        ${(exercise.value?.categories || []).map(category => `
          <span class="tag">${category.Name}</span>
        `).join('')}
        ${(exercise.value?.focusareas || []).map(focus => `
          <span class="tag">${focus.Name}</span>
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
</script>

<style scoped>
.exercise-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1.5rem;
}

.exercise-card {
  background: var(--surface-card);
  border-radius: var(--border-radius);
  box-shadow: var(--card-shadow);
}

.exercise-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  background: var(--surface-800);
}

.exercise-title {
  color: var(--surface-0);
  font-size: 1.5rem;
  margin: 0;
}

.header-actions {
  display: flex;
  gap: 0.5rem;
}

.exercise-content {
  display: flex;
  flex-direction: column;
  gap: 2rem;
  padding: 1.5rem;
}

.section-title {
  color: var(--text-color);
  font-size: 1.25rem;
  margin: 0 0 1rem 0;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--surface-border);
}

.duration-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background: var(--primary-color);
  color: var(--surface-0);
  border-radius: 2rem;
  font-size: 1rem;
}

.exercise-description,
.step-description {
  color: var(--text-color);
  line-height: 1.6;
}

.steps-section {
  background: var(--surface-ground);
  border-radius: var(--border-radius);
  padding: 1.5rem;
}

.step-item {
  margin-bottom: 1.5rem;
  padding-bottom: 1.5rem;
  border-bottom: 1px solid var(--surface-border);
}

.step-item:last-child {
  margin-bottom: 0;
  padding-bottom: 0;
  border-bottom: none;
}

.step-header {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 0.75rem;
}

.step-number {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  background: var(--primary-color);
  color: var(--surface-0);
  border-radius: 50%;
  font-weight: 600;
}

.step-name {
  color: var(--text-color);
  font-weight: 600;
  font-size: 1.1rem;
}

.exercise-hint {
  display: flex;
  gap: 1rem;
  padding: 1rem;
  background: #fff3cd;
  border: 1px solid #ffeaa7;
  border-radius: var(--border-radius);
  color: #856404;
  font-weight: 500;
}

.exercise-hint i {
  color: #856404;
  font-size: 1.25rem;
}

.categories-list,
.focus-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.category-badge {
  padding: 0.5rem 1rem;
  background: var(--surface-200);
  color: var(--surface-900);
  border-radius: 2rem;
  font-size: 0.875rem;
}

.focus-badge {
  padding: 0.5rem 1rem;
  background: var(--blue-100);
  color: var(--blue-900);
  border-radius: 2rem;
  font-size: 0.875rem;
}

.footer-actions {
  display: flex;
  justify-content: space-between;
  padding: 1rem;
  background: var(--surface-800);
  border-top: 1px solid var(--surface-700);
}

.loading-state,
.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 2rem;
  text-align: center;
  color: var(--text-color-secondary);
}

/* Responsive Styles */
@media (max-width: 640px) {
  .exercise-container {
    padding: 1rem;
  }

  .exercise-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }

  .header-actions {
    width: 100%;
  }

  .header-actions .p-button {
    flex: 1;
  }

  .footer-actions {
    flex-direction: column;
    gap: 1rem;
  }

  .footer-actions .p-button {
    width: 100%;
  }
}

.step-image {
    max-width: 100%;
    height: auto;
    border-radius: 8px;
    margin-top: 1rem;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

/* Optional: Responsive Bildgrößen */
@media (max-width: 768px) {
    .step-image {
        max-width: 100%;
    }
}

.step-content {
  display: flex;
  gap: 1rem;
  align-items: flex-start;
}

.step-main-content {
  flex: 1;
}

.step-image-container {
  flex-shrink: 0;
  width: 150px;
}

.step-thumbnail {
  width: 100%;
  height: auto;
  border-radius: 8px;
  cursor: pointer;
  transition: opacity 0.2s ease;
}

.step-thumbnail:hover {
  opacity: 0.9;
}

.video-section {
  display: flex;
  align-items: center;
  margin: 1rem 0;
}

.video-link {
  color: var(--primary-color);
  text-decoration: none;
}

.video-link:hover {
  text-decoration: underline;
}

.text-xl {
  font-size: 1.25rem;
}

.ml-2 {
  margin-left: 0.5rem;
}

.video-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background: var(--primary-color);
  color: var(--surface-0);
  border-radius: 2rem;
  font-size: 1rem;
  cursor: pointer;
  transition: opacity 0.2s ease;
}

.video-badge:hover {
  opacity: 0.9;
}

.video-badge i {
  font-size: 1.2rem;
}

.video-hint {
  margin-top: 1rem;
}

.videos-section {
  margin-top: 1rem;
  padding: 1rem;
  background: var(--surface-ground);
  border-radius: var(--border-radius);
}

.videos-title {
  margin: 0 0 1rem 0;
  color: var(--text-color);
  font-size: 1.1rem;
  font-weight: 600;
}

.videos-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1rem;
}

.video-card {
  position: relative;
  background: var(--surface-card);
  border: 1px solid var(--surface-border);
  border-radius: var(--border-radius);
  padding: 1rem;
  transition: all 0.2s ease;
  cursor: pointer;
}

.video-card:hover {
  box-shadow: var(--card-shadow);
  transform: translateY(-2px);
}

.video-icon {
  font-size: 2rem;
  color: var(--primary-color);
  margin-bottom: 0.5rem;
}

.video-title {
  color: var(--text-color);
  font-size: 1rem;
  font-weight: 600;
  text-align: center;
}

.video-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  min-height: 100px;
  justify-content: center;
}
</style>