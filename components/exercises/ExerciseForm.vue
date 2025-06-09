<template>
  <div class="exercise-form-container">
    <Card class="exercise-form-card">
      <template #header>
        <div class="form-header">
          <h2 class="form-title">
            {{ isEditMode ? 'Übung bearbeiten' : 'Neue Übung erstellen' }}
          </h2>
        </div>
      </template>

      <template #content>
        <div v-if="loading" class="loading-state">
          <ProgressSpinner />
          <span>Lädt Daten...</span>
        </div>

        <form v-else @submit.prevent="handleSubmit" class="exercise-form">
          <!-- Name Field -->
          <!-- Name Field -->
          <div class="form-field">
            <label for="name" class="field-label required">Name</label>
            <InputText
                id="name"
                v-model="formData.Name"
                :class="{ 'p-invalid': errors.Name }"
                aria-describedby="name-error"
            />
            <small v-if="errors.Name" id="name-error" class="error-text">
              {{ errors.Name }}
            </small>
          </div>

          <!-- Description Field -->
          <div class="form-field">
            <label for="description" class="field-label">Beschreibung</label>
            <ClientOnly>
              <RichTextEditor v-model="formData.Description" />
            </ClientOnly>
          </div>

          <!-- Minutes Field -->
          <div class="form-field">
            <label for="minutes" class="field-label">Dauer (Minuten)</label>
            <InputNumber
                id="minutes"
                v-model="formData.Minutes"
                :min="0"
                :max="999"
                placeholder="Dauer in Minuten"
                :showButtons="true"
                buttonLayout="horizontal"
                decrementButtonClass="p-button-secondary"
                incrementButtonClass="p-button-secondary"
                incrementButtonIcon="pi pi-plus"
                decrementButtonIcon="pi pi-minus"
                class="w-full"
            />
          </div>

          <!-- Videos Section -->
          <div class="videos-section">
            <div class="videos-header">
              <h3 class="videos-title">Videos</h3>
              <Button
                  type="button"
                  icon="pi pi-plus"
                  label="Video hinzufügen"
                  @click="addVideo"
                  class="p-button-secondary"
              />
            </div>

            <TransitionGroup
                name="videos-list"
                tag="div"
                class="videos-list"
            >
              <div v-for="(video, index) in formData.videos"
                   :key="video.id"
                   class="video-item">
                <div class="video-header">
                  <span class="video-number">{{ index + 1 }}</span>
                  <Button
                      v-if="index > 0"
                      type="button"
                      icon="pi pi-arrow-up"
                      class="p-button-text p-button-sm"
                      @click="moveVideo(index, index - 1)"
                  />
                  <Button
                      v-if="index < formData.videos.length - 1"
                      type="button"
                      icon="pi pi-arrow-down"
                      class="p-button-text p-button-sm"
                      @click="moveVideo(index, index + 1)"
                  />
                  <Button
                      type="button"
                      icon="pi pi-trash"
                      class="p-button-text p-button-danger p-button-sm"
                      @click="removeVideo(index)"
                  />
                </div>

                <div class="video-content">
                  <div class="form-field">
                    <label :for="'video-title-' + index" class="field-label">
                      Video-Titel
                    </label>
                    <InputText
                        :id="'video-title-' + index"
                        v-model="video.title"
                        placeholder="Titel des Videos (optional)"
                    />
                  </div>

                  <div class="form-field">
                    <label :for="'video-url-' + index" class="field-label required">
                      Video URL
                    </label>
                    <InputText
                        :id="'video-url-' + index"
                        v-model="video.url"
                        placeholder="https://vimeo.com/... oder https://youtube.com/..."
                        :class="{ 'p-invalid': errors[`video-${index}-url`] }"
                    />
                    <small v-if="errors[`video-${index}-url`]" class="error-text">
                      {{ errors[`video-${index}-url`] }}
                    </small>
                  </div>
                </div>
              </div>
            </TransitionGroup>
          </div>

          <!-- Categories MultiSelect -->
          <!-- Categories MultiSelect -->
          <div class="form-field">
            <label for="categories" class="field-label">Kategorien</label>
            <MultiSelect
                id="categories"
                v-model="formData.categories"
                :options="categoriesOptions"
                optionLabel="Name"
                :filter="true"
                placeholder="Kategorien auswählen"
                display="chip"
                class="w-full"
            />
          </div>

          <!-- Focus Areas MultiSelect -->
          <div class="form-field">
            <label for="focusareas" class="field-label">Schwerpunkte</label>
            <MultiSelect
                id="focusareas"
                v-model="formData.focusareas"
                :options="focusAreasOptions"
                optionLabel="Name"
                :filter="true"
                placeholder="Schwerpunkte auswählen"
                display="chip"
                class="w-full"
            />
          </div>

          <!-- Player Levels MultiSelect -->
          <div class="form-field">
            <label for="playerlevels" class="field-label">Spieler-Level</label>
            <MultiSelect
                id="playerlevels"
                v-model="formData.playerlevels"
                :options="playerLevelsOptions"
                optionLabel="Name"
                :filter="true"
                placeholder="Spieler-Level auswählen"
                display="chip"
                class="w-full"
            />
          </div>

          <!-- Group Only Checkbox -->
          <div class="form-field">
            <div class="checkbox-field-simple">
              <label class="checkbox-container">
                <input 
                  type="checkbox"
                  v-model="formData.groupOnly"
                  class="checkbox-input"
                />
                <span class="checkbox-custom"></span>
                <div class="checkbox-text">
                  <span class="checkbox-label-text">Nur für Gruppen geeignet</span>
                  <small class="checkbox-description">
                    Diese Übung kann nur in Trainings verwendet werden, nicht als individuelle Übung für einzelne Spieler
                  </small>
                </div>
              </label>
            </div>
          </div>

          <!-- Hint Field -->
          <div class="form-field">
            <label for="hint" class="field-label">Hinweise</label>
            <ClientOnly>
              <RichTextEditor
                id="hint"
                v-model="formData.Hint"
              />
            </ClientOnly>
          </div>

          <!-- Steps Section -->
          <div class="steps-section">
            <div class="steps-header">
              <h3 class="steps-title">Durchführungsschritte</h3>
              <Button
                  type="button"
                  icon="pi pi-plus"
                  label="Schritt hinzufügen"
                  @click="addStep"
                  class="p-button-secondary"
              />
            </div>

            <TransitionGroup
                name="steps-list"
                tag="div"
                class="steps-list"
            >
              <div v-for="(step, index) in formData.Steps"
                   :key="step.id"
                   class="step-item">
                <div class="step-header">
                  <span class="step-number">{{ index + 1 }}</span>
                  <Button
                      v-if="index > 0"
                      type="button"
                      icon="pi pi-arrow-up"
                      class="p-button-text p-button-sm"
                      @click="moveStep(index, index - 1)"
                  />
                  <Button
                      v-if="index < formData.Steps.length - 1"
                      type="button"
                      icon="pi pi-arrow-down"
                      class="p-button-text p-button-sm"
                      @click="moveStep(index, index + 1)"
                  />
                  <Button
                      type="button"
                      icon="pi pi-trash"
                      class="p-button-text p-button-danger p-button-sm"
                      @click="removeStep(index)"
                  />
                </div>

                <div class="step-content">
                  <div class="step-main">
                    <div class="form-field">
                      <label :for="'step-name-' + index" class="field-label">
                        Schritt-Titel
                      </label>
                      <InputText
                          :id="'step-name-' + index"
                          v-model="step.Name"
                      />
                    </div>

                    <div class="form-field">
                      <label :for="'step-description-' + index" class="field-label">
                        Beschreibung
                      </label>
                      <ClientOnly>
                        <RichTextEditor
                            :id="'step-description-' + index"
                            v-model="step.Description"
                        />
                      </ClientOnly>
                    </div>

                    <div class="form-field">
                      <label class="field-label">Bild</label>
                      <div class="image-upload-container">
                        <ImageUpload
                          v-model="step.Image"
                          :upload-path="`api.exercises.steps.Image`"
                          @upload-success="handleStepImageUpload($event, index)"
                          @upload-error="handleUploadError"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </TransitionGroup>
          </div>
        </form>
      </template>

      <template #footer>
        <div class="form-actions">
          <Button
              type="button"
              label="Schließen"
              icon="pi pi-times"
              class="p-button-text"
              @click="navigateBack"
              :disabled="isSaving"
          />
          <Button
              type="submit"
              label="Speichern"
              icon="pi pi-check"
              :loading="isSaving"
              :disabled="isSaving"
              @click="handleSubmit"
          />
        </div>
      </template>
    </Card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useToast } from 'primevue/usetoast'
import Card from 'primevue/card'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import Textarea from 'primevue/textarea'
import MultiSelect from 'primevue/multiselect'
import Checkbox from 'primevue/checkbox'
import ProgressSpinner from 'primevue/progressspinner'
import RichTextEditor from '~/components/RichTextEditor.client.vue'
import FileUpload from 'primevue/fileupload'
import Dialog from 'primevue/dialog'
import Image from 'primevue/image'
import ImageUpload from '~/components/ImageUpload.client.vue'
import { api } from '~/services/api'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const loading = ref(false)
const isSaving = ref(false)
const errors = ref({})

const isEditMode = computed(() => route.path.includes('/edit'))
const isTemplateMode = computed(() => route.query.template)

// Form Data
const formData = ref({
  documentId: null,
  Name: '',
  Description: '',
  Minutes: 0,
  videos: [],
  Hint: '',
  categories: [],
  focusareas: [],
  playerlevels: [],
  groupOnly: false,
  Steps: []
})

// Options für MultiSelect
const categoriesOptions = ref([])
const focusAreasOptions = ref([])
const playerLevelsOptions = ref([])

// Neue Funktionen für Media handling
const showMediaLibrary = ref(false)
const mediaItems = ref([])
const selectedMediaItem = ref(null)
const currentStepIndex = ref(null)

// Validierung
const validateForm = () => {
  if (isSaving.value) return false // Verhindert Mehrfachspeicherung

  const errors = {}

  if (!formData.value.Name?.trim()) {
    errors.Name = 'Name ist erforderlich'
  }

  if (Object.keys(errors).length > 0) {
    toast.add({
      severity: 'error',
      summary: 'Validierungsfehler',
      detail: 'Bitte überprüfen Sie Ihre Eingaben',
      life: 3000
    })
    return false
  }

  return true
}

const loadOptions = async () => {
  try {
    const [categoriesData, focusAreasData, playerLevelsData] = await Promise.all([
      api.get('/categories?populate=*'),
      api.get('/focusareas?populate=*'),
      api.get('/playerlevels?populate=*')
    ])

    console.log('Raw categories:', categoriesData.data)

    categoriesOptions.value = categoriesData.data.map(category => {
      const mappedCategory = {
        id: category.id,
        Name: category.Name,
        documentId: category.documentId
      }
      console.log('Mapped category:', mappedCategory)
      return mappedCategory
    })

    focusAreasOptions.value = focusAreasData.data.map(focus => {
      const mappedFocus = {
        id: focus.id,
        Name: focus.Name,
        documentId: focus.documentId
      }
      console.log('Mapped focus:', mappedFocus)
      return mappedFocus
    })

    playerLevelsOptions.value = playerLevelsData.data.map(level => {
      const mappedLevel = {
        id: level.id,
        Name: level.Name,
        documentId: level.documentId
      }
      console.log('Mapped level:', mappedLevel)
      return mappedLevel
    })

    console.log('Final options:', {
      categories: categoriesOptions.value,
      focusAreas: focusAreasOptions.value,
      playerLevels: playerLevelsOptions.value
    })
  } catch (error) {
    console.error('Error loading options:', error)
  }
}

const loadExercise = async (documentId) => {
  loading.value = true
  try {
    console.log('Loading exercise with documentId:', documentId)
    
    const response = await api.get(
      `/exercises/${documentId}?populate[Videos]=*&populate[Steps][populate]=*&populate[categories]=*&populate[focusareas]=*&populate[playerlevels]=*`
    )
    
    if (response.data) {
      const exercise = response.data
      
      // Wenn es ein Template ist, setze documentId zurück und ändere den Namen
      if (!isEditMode.value && isTemplateMode.value) {
        exercise.documentId = null
        exercise.Name = `${exercise.Name} (Kopie)`
      }

      formData.value = {
        documentId: exercise.documentId,
        Name: exercise.Name || '',
        Description: exercise.Description || '',
        Minutes: exercise.Minutes || 0,
        videos: (exercise.Videos || []).map(video => ({
          id: !isTemplateMode.value ? video.id : Date.now() + Math.random(),
          __component: 'elements.video',
          title: video.title || '',
          url: video.url || ''
        })),
        Hint: exercise.Hint || '',
        groupOnly: exercise.groupOnly || false,
        Steps: (exercise.Steps || []).map(step => ({
          documentId: !isTemplateMode.value ? step.documentId : null,
          __component: 'irre.step',
          Name: step.Name || '',
          Description: step.Description || '',
          Image: step.Image ? {
            documentId: step.Image.documentId,
            formats: step.Image.formats,
            url: step.Image.url
          } : null
        })),
        categories: (exercise.categories || []).map(cat => ({
          id: cat.id,
          documentId: cat.documentId,
          Name: cat.Name
        })),
        focusareas: (exercise.focusareas || []).map(focus => ({
          id: focus.id,
          documentId: focus.documentId,
          Name: focus.Name
        })),
        playerlevels: (exercise.playerlevels || []).map(level => ({
          id: level.id,
          documentId: level.documentId,
          Name: level.Name
        }))
      }
      
      console.log('Processed formData:', formData.value)
    }
  } catch (error) {
    console.error('Load error:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Fehler beim Laden der Übung',
      life: 3000
    })
  } finally {
    loading.value = false
  }
}



// Steps Funktionen
const addStep = () => {
  formData.value.Steps.push({
    __component: 'irre.step',
    Name: '',
    Description: '',
    Image: null
  })
}

const removeStep = (index) => {
  formData.value.Steps.splice(index, 1)
}

const moveStep = (fromIndex, toIndex) => {
  const steps = formData.value.Steps
  const step = steps.splice(fromIndex, 1)[0]
  steps.splice(toIndex, 0, step)
}

// Neue Methoden für Bildhandling
const handleStepImageUpload = (imageData, stepIndex) => {
  formData.value.Steps[stepIndex].Image = {
    id: imageData.id,
    url: imageData.url
  };
  
  toast.add({
    severity: 'success',
    summary: 'Erfolg',
    detail: 'Bild wurde hochgeladen',
    life: 3000
  });
};

const handleUploadError = (error) => {
  console.error('Upload error:', error)
  toast.add({
    severity: 'error',
    summary: 'Fehler',
    detail: 'Bildupload fehlgeschlagen',
    life: 3000
  })
}

// Neue Funktionen für Media handling
const loadMediaLibrary = async () => {
  try {
    const response = await $fetch('https://trainingsplaner-strapi.onrender.com/api/upload/files', {
      method: 'GET'
    })
    mediaItems.value = response
  } catch (error) {
    console.error('Error loading media library:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Fehler beim Laden der Mediathek',
      life: 3000
    })
  }
}

const openMediaLibrary = (stepIndex) => {
  currentStepIndex.value = stepIndex
  selectedMediaItem.value = null
  loadMediaLibrary()
  showMediaLibrary.value = true
}

const selectMediaItem = (item) => {
  selectedMediaItem.value = item
}

const confirmMediaSelection = () => {
  if (selectedMediaItem.value && currentStepIndex.value !== null) {
    formData.value.Steps[currentStepIndex.value].Image = {
      id: selectedMediaItem.value.id,
      formats: selectedMediaItem.value.formats,
      url: selectedMediaItem.value.url
    }
    showMediaLibrary.value = false
    currentStepIndex.value = null
    selectedMediaItem.value = null
  }
}

// Submit Handler
const handleSubmit = async () => {
  if (isSaving.value || !validateForm()) return

  isSaving.value = true

  try {
    const payload = {
      data: {
        Name: formData.value.Name,
        Description: formData.value.Description || '',
        Minutes: formData.value.Minutes || 0,
        Videos: formData.value.videos.map(video => ({
          __component: 'elements.video',
          title: video.title || '',
          url: video.url || ''
        })),
        Hint: formData.value.Hint || '',
        groupOnly: formData.value.groupOnly || false,
        Steps: formData.value.Steps.map(step => {
          const stepData = {
            __component: 'irre.step',
            Name: step.Name || '',
            Description: step.Description || ''
          }
          
          if (step.id) {
            stepData.id = step.id
          }
          
          if (step.Image) {
            stepData.Image = step.Image.id
          }
          
          return stepData
        }),
        categories: formData.value.categories?.filter(cat => cat?.documentId).map(cat => cat.documentId) || [],
        focusareas: formData.value.focusareas?.filter(focus => focus?.documentId).map(focus => focus.documentId) || [],
        playerlevels: formData.value.playerlevels?.filter(level => level?.documentId).map(level => level.documentId) || []
      }
    }

    console.log('Steps with images:', formData.value.Steps.map(step => ({
      stepName: step.Name,
      imageData: step.Image
    })))
    console.log('Final payload:', JSON.stringify(payload, null, 2))

    if (isEditMode.value && formData.value.documentId) {
      await api.put(`/exercises/${formData.value.documentId}`, payload)
    } else {
      await api.post('/exercises', payload)
    }

    toast.add({
      severity: 'success',
      summary: 'Erfolg',
      detail: 'Übung wurde gespeichert',
      life: 3000
    })

    // Neu laden nach erfolgreichem Speichern
    if (isEditMode.value) {
      await loadExercise(formData.value.documentId)
    } else {
      await navigateTo('/exercises')
    }

  } catch (error) {
    console.error('Save error:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Fehler beim Speichern der Übung',
      life: 3000
    })
  } finally {
    isSaving.value = false
  }
}
const navigateBack = () => {
  router.push('/exercises')
}


// Initialisierung
onMounted(async () => {
  await loadOptions()
  if (isEditMode.value && route.params.id) {
    console.log('Edit mode, loading exercise with documentId:', route.params.id)
    await loadExercise(route.params.id)
  } else if (isTemplateMode.value) {
    console.log('Template mode, loading exercise with documentId:', route.query.template)
    await loadExercise(route.query.template)
  }
})

// Videos Funktionen
const addVideo = () => {
  formData.value.videos.push({
    id: Date.now() + Math.random(),
    __component: 'elements.video',
    title: '',
    url: ''
  })
}

const removeVideo = (index) => {
  formData.value.videos.splice(index, 1)
}

const moveVideo = (fromIndex, toIndex) => {
  const videos = formData.value.videos
  const video = videos.splice(fromIndex, 1)[0]
  videos.splice(toIndex, 0, video)
}
</script>

<style scoped>
.exercise-form-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1.5rem;
}

.exercise-form-card {
  background: var(--surface-card);
  border-radius: var(--border-radius);
}

.form-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  background: var(--surface-800);
}

.form-title {
  color: var(--surface-0);
  font-size: 1.5rem;
  margin: 0;
}

.exercise-form {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  padding: 1.5rem;
}

.form-field {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.field-label {
  font-weight: 600;
  color: var(--text-color);
}

.field-label.required::after {
  content: "*";
  color: var(--red-500);
  margin-left: 0.25rem;
}

.error-text {
  color: var(--red-500);
  font-size: 0.875rem;
}

:deep(.p-inputtext),
:deep(.p-textarea),
:deep(.p-inputnumber-input),
:deep(.p-multiselect) {
  width: 100%;
  background: var(--surface-ground);
  border: 1px solid var(--surface-border);
}

:deep(.p-inputtext:hover),
:deep(.p-textarea:hover),
:deep(.p-inputnumber-input:hover),
:deep(.p-multiselect:hover) {
  border-color: var(--primary-400);
}

:deep(.p-inputtext:focus),
:deep(.p-textarea:focus),
:deep(.p-inputnumber-input:focus),
:deep(.p-multiselect:focused) {
  border-color: var(--primary-500);
  box-shadow: 0 0 0 1px var(--primary-500);
}

:deep(.p-invalid) {
  border-color: var(--red-500) !important;
}

/* Steps Section */
.steps-section {
  border: 1px solid var(--surface-border);
  border-radius: var(--border-radius);
  padding: 1.5rem;
  background: var(--surface-ground);
}

.steps-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}

.steps-title {
  margin: 0;
  color: var(--text-color);
  font-size: 1.25rem;
}

.steps-list {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.step-item {
  background: var(--surface-card);
  border-radius: var(--border-radius);
  padding: 1.5rem;
  border: 1px solid var(--surface-border);
  transition: all 0.3s ease;
}

.step-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 1rem;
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
  flex-shrink: 0;
}

.step-content {
  display: flex;
  gap: 2rem;
}

.step-main {
  flex: 1;
}

.step-image-section {
  width: 250px;
  flex-shrink: 0;
  padding: 1rem;
  background: var(--surface-ground);
  border-radius: var(--border-radius);
}

.image-upload-container {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.image-preview {
  position: relative;
  border-radius: var(--border-radius);
  overflow: hidden;
  border: 1px solid var(--surface-border);
}

.preview-image {
  width: 100%;
  height: auto;
  display: block;
}

.remove-image {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.image-preview:hover .remove-image {
  opacity: 1;
}

.image-upload {
  width: 100%;
}

:deep(.p-fileupload-choose) {
  width: 100%;
}

:deep(.p-fileupload-choose.p-button) {
  background: var(--surface-200);
  color: var(--surface-900);
  border: 1px dashed var(--surface-400);
}

:deep(.p-fileupload-choose.p-button:hover) {
  background: var(--surface-300);
}

/* Form Actions */
.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  padding: 1rem;
  background: var(--surface-800);
  border-top: 1px solid var(--surface-700);
}

/* Loading State */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 2rem;
  color: var(--text-color-secondary);
}

/* Transitions */
.steps-list-move,
.steps-list-enter-active,
.steps-list-leave-active {
  transition: all 0.5s ease;
}

.steps-list-enter-from,
.steps-list-leave-to {
  opacity: 0;
  transform: translateX(30px);
}

.steps-list-leave-active {
  position: absolute;
}

/* MultiSelect Customization */
:deep(.p-multiselect-token) {
  background: var(--primary-100);
  color: var(--primary-900);
  padding: 0.25rem 0.75rem;
}

:deep(.p-multiselect-token-icon) {
  color: var(--primary-700);
}

/* Button Customization */
:deep(.p-button-sm) {
  padding: 0.25rem;
  font-size: 0.875rem;
}

:deep(.p-button-text.p-button-danger) {
  color: var(--red-500);
}

:deep(.p-button-text.p-button-danger:hover) {
  background: var(--red-100);
  color: var(--red-700);
}

/* Responsive Styles */
@media (max-width: 768px) {
  .exercise-form-container {
    padding: 1rem;
  }

  .steps-header {
    flex-direction: column;
    align-items: stretch;
    gap: 1rem;
  }

  .step-content {
    padding-left: 0;
  }

  .form-actions {
    flex-direction: column;
  }

  .form-actions .p-button {
    width: 100%;
  }

  .step-header {
    flex-wrap: wrap;
  }
}

/* Dark Theme Adjustments */
:deep(.p-inputtext::placeholder) {
  color: var(--surface-400);
}

:deep(.p-multiselect-panel) {
  background: var(--surface-900);
  border: 1px solid var(--surface-700);
}

:deep(.p-multiselect-items) {
  padding: 0.5rem;
}

:deep(.p-multiselect-item) {
  border-radius: var(--border-radius);
  margin: 0.25rem 0;
}

:deep(.p-multiselect-item:hover) {
  background: var(--surface-800);
}

:deep(.p-multiselect-item.p-highlight) {
  background: var(--primary-500);
  color: var(--primary-color-text);
}

/* Checkbox Field Styles */
.checkbox-field {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  padding: 1rem;
  background: var(--surface-ground);
  border-radius: var(--border-radius);
  border: 1px solid var(--surface-border);
}

.checkbox-label {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-weight: 600;
  color: var(--text-color);
  cursor: pointer;
  flex: 1;
}

.checkbox-description {
  font-weight: 400;
  color: var(--text-color-secondary);
  font-size: 0.875rem;
  line-height: 1.4;
  margin-top: 0.25rem;
}

:deep(.p-checkbox) {
  flex-shrink: 0;
  margin-top: 0.125rem;
  position: relative;
  z-index: 10;
}

:deep(.p-checkbox .p-checkbox-box) {
  width: 20px;
  height: 20px;
  border: 2px solid var(--surface-border);
  background: var(--surface-card);
  cursor: pointer;
  position: relative;
  z-index: 10;
}

:deep(.p-checkbox .p-checkbox-box:hover) {
  border-color: var(--primary-400);
}

:deep(.p-checkbox .p-checkbox-box.p-highlight) {
  background: var(--primary-500);
  border-color: var(--primary-500);
}

:deep(.p-checkbox .p-checkbox-icon) {
  color: var(--surface-0);
  font-size: 0.875rem;
}

:deep(.p-checkbox input[type="checkbox"]) {
  position: absolute;
  opacity: 0;
  cursor: pointer;
  height: 100%;
  width: 100%;
  z-index: 15;
}

/* Rich Text Editor in Steps */
.step-content :deep(.editor-wrapper) {
  width: 100%;
}

.step-content :deep(.editor-toolbar) {
  display: flex;
  padding: 0.5rem;
  background: var(--surface-800);
  border: 1px solid var(--surface-700);
  border-top-left-radius: 6px;
  border-top-right-radius: 6px;
  gap: 0.5rem;
}

.step-content :deep(.rich-editor) {
  border: 1px solid var(--surface-700);
  border-top: none;
  border-bottom-left-radius: 6px;
  border-bottom-right-radius: 6px;
  background: var(--surface-900);
  color: var(--surface-0);
  min-height: 150px;  /* Angepasste Höhe für die Schritte */
}

.upload-hint {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.75rem;
  border-radius: var(--border-radius);
  font-size: 0.875rem;
  text-align: center;
  margin: 0.5rem 0;
}

.upload-hint.warning {
  background-color: var(--yellow-50);
  border: 1px dashed var(--yellow-500);
  color: var(--yellow-700);
}

.upload-hint.info {
  background-color: var(--blue-50);
  border: 1px dashed var(--blue-500);
  color: var(--blue-700);
}

.upload-actions {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.media-library-dialog {
  .media-library-content {
    height: calc(100% - 120px);
    overflow-y: auto;
    padding: 1rem;
  }

  .media-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: 1rem;
    padding: 1rem;
  }

  .media-item {
    cursor: pointer;
    border: 2px solid transparent;
    border-radius: var(--border-radius);
    overflow: hidden;
    transition: all 0.2s ease;

    &:hover {
      border-color: var(--primary-200);
    }

    &.selected {
      border-color: var(--primary-500);
    }

    img {
      width: 100%;
      height: 150px;
      object-fit: cover;
    }
  }
}

:deep(.p-dialog-content) {
  height: calc(100% - 120px);
  padding: 0 !important;
}

.upload-hint {
  margin-top: 0.5rem;
  font-size: 0.875rem;
  color: var(--text-color-secondary);
}

/* Videos Section */
.videos-section {
  border: 1px solid var(--surface-border);
  border-radius: var(--border-radius);
  padding: 1.5rem;
  background: var(--surface-ground);
}

.videos-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}

.videos-title {
  margin: 0;
  color: var(--text-color);
  font-size: 1.25rem;
}

.videos-list {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.video-item {
  background: var(--surface-card);
  border-radius: var(--border-radius);
  padding: 1.5rem;
  border: 1px solid var(--surface-border);
  transition: all 0.3s ease;
}

.video-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.video-number {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  background: var(--primary-color);
  color: var(--surface-0);
  border-radius: 50%;
  font-weight: 600;
  flex-shrink: 0;
}

.video-content {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

/* Videos List Transitions */
.videos-list-move,
.videos-list-enter-active,
.videos-list-leave-active {
  transition: all 0.5s ease;
}

.videos-list-enter-from,
.videos-list-leave-to {
  opacity: 0;
  transform: translateX(30px);
}

.videos-list-leave-active {
  position: absolute;
}
</style>