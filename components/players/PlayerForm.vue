<template>
  <div class="player-form-container">
    <Card class="player-form-card">
      <template #header>
        <div class="form-header">
          <h2 class="form-title">Spieler bearbeiten</h2>
        </div>
      </template>

      <template #content>
        <div v-if="loading" class="loading-state">
          <ProgressSpinner />
          <span>Lädt Daten...</span>
        </div>

        <form v-else @submit.prevent="handleSubmit" class="player-form">
          <!-- Name Field -->
          <div class="form-field">
            <label for="name" class="field-label required">Nachname</label>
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

          <!-- Firstname Field -->
          <div class="form-field">
            <label for="firstname" class="field-label required">Vorname</label>
            <InputText
              id="firstname"
              v-model="formData.firstname"
              :class="{ 'p-invalid': errors.firstname }"
              aria-describedby="firstname-error"
            />
            <small v-if="errors.firstname" id="firstname-error" class="error-text">
              {{ errors.firstname }}
            </small>
          </div>

          <!-- QTTR Field -->
          <div class="form-field">
            <label for="qttr" class="field-label">QTTR</label>
            <InputNumber
              id="qttr"
              v-model="formData.QTTR"
              :min="0"
              :max="3000"
              class="w-full"
            />
          </div>

          <!-- Date of Birth Field -->
          <div class="form-field">
            <label for="dateofbirth" class="field-label">Geburtsdatum</label>
            <Calendar
              id="dateofbirth"
              v-model="formData.dateofbirth"
              dateFormat="dd.mm.yy"
              :showIcon="true"
              class="w-full"
            />
          </div>

          <!-- Player Level Select -->
          <div class="form-field">
            <label for="playerlevel" class="field-label">Spieler-Level</label>
            <Dropdown
              id="playerlevel"
              v-model="formData.playerlevel"
              :options="playerLevelsOptions"
              optionLabel="Name"
              placeholder="Spieler-Level auswählen"
              class="w-full"
            />
          </div>

          <!-- Teams MultiSelect -->
          <div class="form-field">
            <label for="teams" class="field-label">Teams</label>
            <MultiSelect
              id="teams"
              v-model="formData.teams"
              :options="teamsOptions"
              optionLabel="Name"
              :filter="true"
              placeholder="Teams auswählen"
              display="chip"
              class="w-full"
            />
          </div>

          <!-- Training Groups MultiSelect -->
          <div class="form-field">
            <label for="traininggroups" class="field-label">Trainingsgruppen</label>
            <MultiSelect
              id="traininggroups"
              v-model="formData.traininggroups"
              :options="trainingGroupsOptions"
              optionLabel="Name"
              :filter="true"
              placeholder="Trainingsgruppen auswählen"
              display="chip"
              class="w-full"
            />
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
import { ref, onMounted } from 'vue'
import { useToast } from 'primevue/usetoast'
import Card from 'primevue/card'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import Calendar from 'primevue/calendar'
import Dropdown from 'primevue/dropdown'
import MultiSelect from 'primevue/multiselect'
import ProgressSpinner from 'primevue/progressspinner'

const props = defineProps({
  documentId: {
    type: String,
    required: true
  }
})

const route = useRoute()
const router = useRouter()
const toast = useToast()

const loading = ref(false)
const saving = ref(false)
const errors = ref({})

// Form Data
const formData = ref({
  id: null,
  Name: '',
  firstname: '',
  QTTR: null,
  dateofbirth: null,
  playerlevel: null,
  teams: [],
  traininggroups: []
})

// Options für Selects
const playerLevelsOptions = ref([])
const teamsOptions = ref([])
const trainingGroupsOptions = ref([])

// Validierung
const validateForm = () => {
  errors.value = {}

  if (!formData.value.Name?.trim()) {
    errors.value.Name = 'Der Nachname ist erforderlich'
    return false
  }

  if (!formData.value.firstname?.trim()) {
    errors.value.firstname = 'Der Vorname ist erforderlich'
    return false
  }

  return true
}

// Lade Optionen aus Strapi
const loadOptions = async () => {
  try {
    const [playerLevelsData, teamsData, trainingGroupsData] = await Promise.all([
      $fetch('https://trainingsplaner-strapi.onrender.com/api/playerlevels?populate=*'),
      $fetch('https://trainingsplaner-strapi.onrender.com/api/teams?populate=*'),
      $fetch('https://trainingsplaner-strapi.onrender.com/api/traininggroups?populate=*')
    ])

    playerLevelsOptions.value = playerLevelsData.data.map(level => ({
      id: level.id,
      Name: level.Name,
      documentId: level.documentId
    }))

    teamsOptions.value = teamsData.data.map(team => ({
      id: team.id,
      Name: team.Name,
      documentId: team.documentId
    }))

    trainingGroupsOptions.value = trainingGroupsData.data.map(group => ({
      id: group.id,
      Name: group.Name,
      documentId: group.documentId
    }))

  } catch (error) {
    console.error('Error loading options:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Fehler beim Laden der Optionen',
      life: 3000
    })
  }
}

// Lade Player Daten
const loadPlayer = async (documentId) => {
  loading.value = true
  try {
    console.log('Starting to load player with ID:', documentId)
    
    const response = await $fetch(
      `https://trainingsplaner-strapi.onrender.com/api/players/${documentId}?populate=*`
    )
    
    console.log('Complete API Response:', response)

    if (response.data) {
      const player = response.data  // Die Daten liegen direkt in response.data
      console.log('Player data:', player)

      formData.value = {
        id: player.id,
        documentId: player.documentId,
        Name: player.Name,
        firstname: player.firstname,
        QTTR: player.QTTR,
        dateofbirth: player.dateofbirth ? new Date(player.dateofbirth) : null,
        playerlevel: {
          id: player.playerlevel.id,
          Name: player.playerlevel.Name,
          documentId: player.playerlevel.documentId
        },
        teams: player.teams.map(team => ({
          id: team.id,
          Name: team.Name,
          documentId: team.documentId
        })),
        traininggroups: player.traininggroups.map(group => ({
          id: group.id,
          Name: group.Name,
          documentId: group.documentId
        }))
      }

      console.log('Updated formData:', formData.value)
    }
  } catch (error) {
    console.error('Error in loadPlayer:', error)
  } finally {
    loading.value = false
  }
}

// Submit Handler
const handleSubmit = async () => {
  if (!validateForm()) return

  saving.value = true
  try {
    const payload = {
      data: {
        Name: formData.value.Name,
        firstname: formData.value.firstname,
        QTTR: formData.value.QTTR,
        dateofbirth: formData.value.dateofbirth,
        playerlevel: formData.value.playerlevel?.id,
        teams: formData.value.teams.map(team => team.id),
        traininggroups: formData.value.traininggroups.map(group => group.id)
      }
    }

    const url = `https://trainingsplaner-strapi.onrender.com/api/players/${formData.value.documentId}`
    const response = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })

    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData?.error?.message || 'Server Error')
    }

    toast.add({
      severity: 'success',
      summary: 'Erfolg',
      detail: 'Spieler erfolgreich aktualisiert',
      life: 3000
    })
    navigateBack()
  } catch (error) {
    console.error('Error saving player:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: error.message || 'Fehler beim Speichern des Spielers',
      life: 3000
    })
  } finally {
    saving.value = false
  }
}

const navigateBack = () => {
  router.push(`/player/${props.documentId}`)
}

// Initialisierung
onMounted(async () => {
  console.log('Component mounted, documentId:', props.documentId)
  await loadOptions()
  
  if (props.documentId) {
    console.log('Loading player with documentId:', props.documentId)
    await loadPlayer(props.documentId)
  }
})
</script>

<style scoped>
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
/* Hier können die gleichen Styles wie in ExerciseForm verwendet werden */
.player-form-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1.5rem;
}

/* ... Rest der Styles ... */
</style> 