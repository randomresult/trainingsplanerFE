# Neue Datei erstellen
<template>
  <div class="page-container">
    <div class="header-section">
      <h1 class="page-title">Neuen Spieler anlegen</h1>
      <NuxtLink to="/player">
        <Button
          label="Zurück zur Liste"
          icon="pi pi-arrow-left"
          class="p-button-primary"
        />
      </NuxtLink>
    </div>

    <form @submit.prevent="handleSubmit" class="edit-form">
      <div class="form-grid">
        <!-- Nachname -->
        <div class="field">
          <label for="name" class="required">Nachname</label>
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

        <!-- Vorname -->
        <div class="field">
          <label for="firstname" class="required">Vorname</label>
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

        <!-- QTTR -->
        <div class="field">
          <label for="qttr">QTTR</label>
          <InputNumber
            id="qttr"
            v-model="formData.QTTR"
            :min="0"
            :max="3000"
          />
        </div>

        <!-- Geburtsdatum -->
        <div class="field">
          <label for="dateofbirth">Geburtsdatum</label>
          <Calendar
            id="dateofbirth"
            v-model="formData.dateofbirth"
            dateFormat="dd.mm.yy"
            :showIcon="true"
          />
        </div>

        <!-- Spielerlevel -->
        <div class="field">
          <label for="playerlevel">Spielerlevel</label>
          <Dropdown
            id="playerlevel"
            v-model="formData.playerlevel"
            :options="playerLevelsOptions"
            optionLabel="Name"
            placeholder="Spielerlevel auswählen"
          />
        </div>

        <!-- Teams -->
        <div class="field">
          <label for="teams">Teams</label>
          <MultiSelect
            id="teams"
            v-model="formData.teams"
            :options="teamsOptions"
            optionLabel="Name"
            placeholder="Teams auswählen"
            display="chip"
          />
        </div>

        <!-- Trainingsgruppen -->
        <div class="field col-span-2">
          <label for="traininggroups">Trainingsgruppen</label>
          <MultiSelect
            id="traininggroups"
            v-model="formData.traininggroups"
            :options="trainingGroupsOptions"
            optionLabel="Name"
            placeholder="Trainingsgruppen auswählen"
            display="chip"
          />
        </div>
      </div>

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
        />
      </div>
    </form>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useToast } from 'primevue/usetoast'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import Calendar from 'primevue/calendar'
import Dropdown from 'primevue/dropdown'
import MultiSelect from 'primevue/multiselect'

const router = useRouter()
const toast = useToast()

const saving = ref(false)
const errors = ref({})

// Form Data
const formData = ref({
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

    const response = await fetch('https://trainingsplaner-strapi.onrender.com/api/players', {
      method: 'POST',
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
      detail: 'Spieler erfolgreich erstellt',
      life: 3000
    })
    navigateBack()
  } catch (error) {
    console.error('Error creating player:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: error.message || 'Fehler beim Erstellen des Spielers',
      life: 3000
    })
  } finally {
    saving.value = false
  }
}

const navigateBack = () => {
  router.push('/player')
}

// Initialisierung
onMounted(async () => {
  await loadOptions()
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

.edit-form {
  margin-top: 2rem;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1.5rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.field.col-span-2 {
  grid-column: span 2;
}

.field label {
  color: var(--surface-0);
  font-weight: 500;
}

.field label.required::after {
  content: "*";
  color: var(--red-500);
  margin-left: 0.25rem;
}

.error-text {
  color: var(--red-500);
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  margin-top: 2rem;
  padding-top: 1rem;
  border-top: 1px solid var(--surface-700);
}

:deep(.p-dropdown),
:deep(.p-multiselect),
:deep(.p-calendar),
:deep(.p-inputtext),
:deep(.p-inputnumber) {
  width: 100%;
}

:deep(.p-calendar .p-inputtext) {
  width: 100%;
}

:deep(.p-multiselect-token) {
  background: var(--primary-100);
  color: var(--primary-900);
  padding: 0.25rem 0.75rem;
}

:deep(.p-multiselect-token-icon) {
  color: var(--primary-700);
}
</style> 