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

          <!-- Hint Field -->
          <div class="form-field">
            <label for="hint" class="field-label">Hinweise</label>
            <Textarea
                id="hint"
                v-model="formData.Hint"
                autoResize
                rows="3"
            />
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
              label="Abbrechen"
              icon="pi pi-times"
              class="p-button-text"
              @click="navigateBack"
          />
          <Button
              type="submit"
              label="Speichern"
              icon="pi pi-check"
              :loading="saving"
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
import ProgressSpinner from 'primevue/progressspinner'
import RichTextEditor from '~/components/RichTextEditor.client.vue'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const loading = ref(false)
const saving = ref(false)
const errors = ref({})

const isEditMode = computed(() => route.path.includes('/edit'))
const isTemplateMode = computed(() => route.query.template)

// Form Data
const formData = ref({
  id: null, // Wichtig für das Update
  Name: '',
  Description: '',
  Minutes: null,
  Hint: '',
  categories: [],
  focusareas: [],
  playerlevels: [],
  Steps: []
})

// Options für MultiSelect
const categoriesOptions = ref([])
const focusAreasOptions = ref([])
const playerLevelsOptions = ref([])

// Validierung
const validateForm = () => {
  errors.value = {}

  if (!formData.value.Name?.trim()) {
    errors.value.Name = 'Der Name ist erforderlich'
    return false
  }

  return true
}

  const loadOptions = async () => {
  try {
  const [categoriesData, focusAreasData, playerLevelsData] = await Promise.all([
  $fetch('https://trainingsplaner-strapi.onrender.com/api/categories?populate=*'),
  $fetch('https://trainingsplaner-strapi.onrender.com/api/focusareas?populate=*'),
  $fetch('https://trainingsplaner-strapi.onrender.com/api/playerlevels?populate=*')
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
    const response = await $fetch(
        `https://trainingsplaner-strapi.onrender.com/api/exercises/${documentId}?populate=*`
    )

    console.log('Complete exercise data:', JSON.stringify(response, null, 2))

    if (response.data) {
      const exercise = response.data

      // Die Relationen kommen direkt als Arrays, nicht als data-Objekte
      const mappedCategories = exercise.categories?.map(cat => ({
        id: cat.id,
        Name: cat.Name,
        documentId: cat.documentId
      })) || []

      const mappedFocusAreas = exercise.focusareas?.map(focus => ({
        id: focus.id,
        Name: focus.Name,
        documentId: focus.documentId
      })) || []

      const mappedPlayerLevels = exercise.playerlevels?.map(level => ({
        id: level.id,
        Name: level.Name,
        documentId: level.documentId
      })) || []

      console.log('Mapped relations:', {
        categories: mappedCategories,
        focusareas: mappedFocusAreas,
        playerlevels: mappedPlayerLevels
      })

      formData.value = {
        id: exercise.id,
        documentId: exercise.documentId,
        Name: isTemplateMode.value
            ? `Kopie von ${exercise.Name}`
            : exercise.Name,
        Description: exercise.Description,
        Minutes: exercise.Minutes,
        Hint: exercise.Hint,
        categories: mappedCategories,
        focusareas: mappedFocusAreas,
        playerlevels: mappedPlayerLevels,
        Steps: (exercise.Steps || []).map(step => ({
          __component: 'irre.step',
          Name: step.Name,
          Description: step.Description
        }))
      }

      console.log('Final form data:', formData.value)
    }
  } catch (error) {
    console.error('Error loading exercise:', error)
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
    Description: ''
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

// Submit Handler
const handleSubmit = async () => {
  if (!validateForm()) return

  saving.value = true
  try {
    const payload = {
      data: {
        Name: formData.value.Name,
        Description: formData.value.Description,
        Minutes: formData.value.Minutes,
        Hint: formData.value.Hint,
        Steps: formData.value.Steps,
        categories: formData.value.categories.map(cat => cat.id),
        focusareas: formData.value.focusareas.map(focus => focus.id),
        playerlevels: formData.value.playerlevels.map(level => level.id)
      }
    }

    console.log('Sending payload to Strapi:', JSON.stringify(payload, null, 2))

    let url
    if (isEditMode.value) {
      // Direkt die documentId für das Update verwenden
      url = `https://trainingsplaner-strapi.onrender.com/api/exercises/${formData.value.documentId}`
    } else {
      url = 'https://trainingsplaner-strapi.onrender.com/api/exercises'
    }

    const method = isEditMode.value ? 'PUT' : 'POST'
    console.log(`${method} request to URL:`, url)

    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })

    if (!response.ok) {
      const errorData = await response.json()
      console.log('Error response from Strapi:', errorData)
      throw new Error(errorData?.error?.message || 'Server Error')
    }

    const responseData = await response.json()
    console.log('Success response:', responseData)

    toast.add({
      severity: 'success',
      summary: 'Erfolg',
      detail: `Übung erfolgreich ${isEditMode.value ? 'aktualisiert' : 'erstellt'}`,
      life: 3000
    })
    navigateBack()
  } catch (error) {
    console.error('Error saving exercise:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: error.message || 'Fehler beim Speichern der Übung',
      life: 3000
    })
  } finally {
    saving.value = false
  }
}
const navigateBack = () => {
  router.push('/exercises')
}

// Initialisierung
onMounted(async () => {
  await loadOptions()

  if (isEditMode.value) {
    await loadExercise(route.params.id)
  } else if (isTemplateMode.value) {
    await loadExercise(route.query.template)
  }
})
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
  padding-left: calc(28px + 0.5rem);
  display: flex;
  flex-direction: column;
  gap: 1rem;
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
</style>