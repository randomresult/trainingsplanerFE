<template>
  <div class="page-container">
    <Toast position="top-right" />
    <div class="header-section">
      <h1 class="page-title">{{ isEdit ? 'Gegner bearbeiten' : 'Neuer Gegner' }}</h1>
      <Button
          icon="pi pi-arrow-left"
          label="Zurück"
          @click="router.push('/opponent')"
          class="p-button-secondary"
      />
    </div>

    <form @submit.prevent="saveOpponent" class="edit-form">
      <Card>
        <template #content>
          <div class="form-grid">
            <div class="field">
              <label for="name">Name</label>
              <InputText id="name" v-model="form.Name" required class="w-full" />
            </div>

            <div class="field">
              <label for="playhand">Spielhand</label>
              <Dropdown
                  id="playhand"
                  v-model="form.Playhand"
                  :options="['left', 'right']"
                  placeholder="Wähle Spielhand"
                  class="w-full"
              />
            </div>

            <div class="field">
              <label for="playstyle">Spielstil</label>
              <Dropdown
                  id="playstyle"
                  v-model="form.Playstyle"
                  :options="playstyleOptions"
                  placeholder="Wähle Spielstil"
                  class="w-full"
              />
            </div>

            <div class="field">
              <label for="forehandrubber">Vorhand Belag</label>
              <Dropdown
                  id="forehandrubber"
                  v-model="form.Forehandrubber"
                  :options="rubberOptions"
                  placeholder="Wähle Belag"
                  class="w-full"
              />
            </div>

            <div class="field">
              <label for="backhandrubber">Rückhand Belag</label>
              <Dropdown
                  id="backhandrubber"
                  v-model="form.Backhandrubber"
                  :options="rubberOptions"
                  placeholder="Wähle Belag"
                  class="w-full"
              />
            </div>

            <div class="field">
              <label for="link">MyTischtennis Link</label>
              <InputText id="link" v-model="form.LinkMyTischtennis" class="w-full" />
            </div>

            <div class="field col-span-2">
              <label for="note">Notizen</label>
              <textarea
                  v-model="form.Note"
                  class="w-full"
                  rows="6"
                  placeholder="Notizen zum Gegner..."
              ></textarea>
            </div>
          </div>

          <div class="button-section">
            <Button
                type="submit"
                :label="isEdit ? 'Aktualisieren' : 'Erstellen'"
                icon="pi pi-check"
                class="p-button-primary"
                :loading="saving"
            />
          </div>
        </template>
      </Card>
    </form>
  </div>

  <ConfirmDialog>
    <template #message="slotProps">
      <div class="delete-confirm">
        <i class="pi pi-exclamation-triangle mr-3" style="font-size: 2rem" />
        <span>Möchtest du <b>{{ opponentToDelete?.Name }}</b> wirklich löschen?</span>
      </div>
    </template>
  </ConfirmDialog>

</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useToast } from "primevue/usetoast"
import Card from 'primevue/card'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Dropdown from 'primevue/dropdown'
import Toast from 'primevue/toast'

const router = useRouter()
const route = useRoute()
const toast = useToast()
const saving = ref(false)
const API_URL = 'https://trainingsplaner-strapi.onrender.com'

// Form state
const form = ref({
  Name: '',
  Playhand: null,
  Playstyle: null,
  Forehandrubber: null,
  Backhandrubber: null,
  LinkMyTischtennis: '',
  Note: ''
})

// Compute isEdit before using it in template
const isEdit = computed(() => route.params.documentId !== undefined)

// Options für Dropdowns
const playstyleOptions = [
  'Defensive',
  'Offensive',
  'All-round',
  'Counter-attacking',
  'Chopper',
  'Blocker',
  'Looper',
  'Pusher',
  'Penholder',
  'Aggressive Topspinner',
  'Defensive Aggressor'
]

const rubberOptions = ['Normal', 'Short Pips', 'Long Pips']

// Fetch existing opponent data if editing
const fetchOpponent = async () => {
  if (!isEdit.value) return
  try {
    const response = await fetch(`${API_URL}/api/opponents/${route.params.documentId}`)
    const result = await response.json()
    Object.assign(form.value, result.data)
  } catch (error) {
    console.error('Error fetching opponent:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Gegner konnte nicht geladen werden',
      life: 3000
    })
  }
}

// Save or update opponent


const saveOpponent = async () => {
  saving.value = true
  try {
    const url = isEdit.value
        ? `${API_URL}/api/opponents/${route.params.documentId}`
        : `${API_URL}/api/opponents`

    const method = isEdit.value ? 'PUT' : 'POST'

    const requestData = {
      data: {
        Name: form.value.Name,
        Playhand: form.value.Playhand,
        Playstyle: form.value.Playstyle,
        Forehandrubber: form.value.Forehandrubber,
        Backhandrubber: form.value.Backhandrubber,
        LinkMyTischtennis: form.value.LinkMyTischtennis,
        Note: form.value.Note
      }
    }

    const updateResponse = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestData),
    })

    if (!updateResponse.ok) {
      const errorData = await updateResponse.json()
      throw new Error(`Error saving opponent: ${JSON.stringify(errorData)}`)
    }

    toast.add({
      severity: 'success',
      summary: isEdit.value ? 'Aktualisiert' : 'Erstellt',
      detail: `${form.value.Name} wurde erfolgreich ${isEdit.value ? 'aktualisiert' : 'erstellt'}`,
      life: 3000
    })

    router.push('/opponent')
  } catch (error) {
    console.error('Error saving opponent:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: error.message || 'Beim Speichern ist ein Fehler aufgetreten',
      life: 3000
    })
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  fetchOpponent()
})
</script>

<style scoped>
.page-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem 1.5rem;
  color: var(--surface-0);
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

.button-section {
  margin-top: 2rem;
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
}

@media (max-width: 768px) {
  .form-grid {
    grid-template-columns: 1fr;
  }

  .field.col-span-2 {
    grid-column: span 1;
  }

  .header-section {
    flex-direction: column;
    gap: 1rem;
    align-items: flex-start;
  }
}

:deep(.p-card) {
  background: var(--surface-800);
  border: 1px solid var(--surface-700);
}

:deep(.p-inputtext),
:deep(.p-dropdown) {
  background: var(--surface-900);
  border-color: var(--surface-700);
  color: var(--surface-0);
}

:deep(.p-editor-container) {
  background: var(--surface-900);
  border-color: var(--surface-700);
}

:deep(.p-editor-content) {
  color: var(--surface-0);
}
</style>