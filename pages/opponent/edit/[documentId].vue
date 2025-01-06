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
              <ClientOnly>
                <RichTextEditor v-model="form.Note" />
              </ClientOnly>
            </div>

            <div class="field col-span-2">
              <label for="image">Bild</label>
              <ClientOnly>
                <ImageUpload
                    v-model="form.Image"
                    upload-path="opponents"
                    @upload-success="handleImageUpload"
                    @upload-error="handleImageError"
                />
              </ClientOnly>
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
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useToast } from "primevue/usetoast"
import Card from 'primevue/card'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Dropdown from 'primevue/dropdown'
import RichTextEditor from '~/components/RichTextEditor.client.vue'
import ImageUpload from '~/components/ImageUpload.client.vue'
import { useAuthStore } from '~/stores/auth'
import { api } from '~/services/api'

const router = useRouter()
const route = useRoute()
const toast = useToast()
const saving = ref(false)
const isLoading = ref(true)
const opponent = ref(null)
const API_URL = 'https://trainingsplaner-strapi.onrender.com'
const authStore = useAuthStore()

// Form state
const form = ref({
  Name: '',
  Playhand: null,
  Playstyle: null,
  Forehandrubber: null,
  Backhandrubber: null,
  LinkMyTischtennis: '',
  Note: '',
  Image: null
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

// Image Upload handlers
const handleImageUpload = ({ id, url }) => {
  form.value.Image = id
}

const handleImageError = (error) => {
  console.error('Image upload failed:', error)
  toast.add({
    severity: 'error',
    summary: 'Fehler',
    detail: 'Bildupload fehlgeschlagen',
    life: 3000
  })
}

const loadOpponent = async (documentId) => {
  isLoading.value = true
  try {
    if (!authStore.activeClub?.documentId) {
      console.warn('Kein aktiver Club ausgewählt')
      router.push('/opponent')
      toast.add({
        severity: 'error',
        summary: 'Fehler',
        detail: 'Kein aktiver Club ausgewählt',
        life: 3000
      })
      return
    }

    console.log('Loading opponent with documentId:', documentId)
    console.log('Active club:', authStore.activeClub)

    // Direkte Abfrage des Gegners mit documentId
    const response = await fetch(
      `${API_URL}/api/opponents/${documentId}?populate=*`,
      {
        headers: {
          'Authorization': `Bearer ${authStore.token}`,
          'Content-Type': 'application/json'
        }
      }
    )

    if (!response.ok) {
      throw new Error('Fehler beim Laden der Daten')
    }

    const result = await response.json()
    console.log('Opponent response:', result)

    if (!result.data) {
      throw new Error('Keine Daten vom Server erhalten')
    }

    const opponentData = result.data
    console.log('Loaded opponent data:', opponentData)

    // Setze die Formulardaten direkt aus den Daten
    form.value = {
      Name: opponentData.Name || '',
      Playhand: opponentData.Playhand || null,
      Playstyle: opponentData.Playstyle || null,
      Forehandrubber: opponentData.Forehandrubber || null,
      Backhandrubber: opponentData.Backhandrubber || null,
      LinkMyTischtennis: opponentData.LinkMyTischtennis || '',
      Note: opponentData.Note || '',
      Image: opponentData.Image?.id || null
    }

    console.log('Form data set:', form.value)

  } catch (error) {
    console.error('Fehler beim Laden der Gegnerdaten:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Fehler beim Laden der Gegnerdaten',
      life: 3000
    })
  } finally {
    isLoading.value = false
  }
}

const saveOpponent = async () => {
  saving.value = true
  try {
    if (!authStore.activeClub?.documentId) {
      throw new Error('Kein aktiver Club ausgewählt')
    }

    console.log('Starting saveOpponent with form data:', form.value)
    console.log('Active club:', authStore.activeClub)

    const updateData = {
      ...form.value,
      clubs: [authStore.activeClub.documentId]
    }

    console.log('Prepared update data:', updateData)

    let response
    if (isEdit.value) {
      console.log('Editing existing opponent with documentId:', route.params.documentId)
      
      // Direkte Abfrage ohne zusätzliche Filter
      const findResponse = await fetch(
        `${API_URL}/api/opponents/${route.params.documentId}`,
        {
          headers: {
            'Authorization': `Bearer ${authStore.token}`,
            'Content-Type': 'application/json'
          }
        }
      )
      
      if (!findResponse.ok) {
        throw new Error('Gegner nicht gefunden')
      }
      
      const result = await findResponse.json()
      const opponentId = result.data.id
      console.log('Found opponent with ID:', opponentId)
      
      // Update durchführen
      console.log('Updating opponent with ID:', opponentId)
      console.log('Update data:', updateData)
      
      response = await fetch(
        `${API_URL}/api/opponents/${opponentId}`,
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${authStore.token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ data: updateData })
        }
      )
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(`Update fehlgeschlagen: ${errorData.error?.message || 'Unbekannter Fehler'}`)
      }
      
      response = await response.json()
    } else {
      console.log('Creating new opponent')
      response = await api.post('/opponents', { data: updateData })
    }
    
    console.log('API Response:', response)
    
    if (response?.data) {
      toast.add({
        severity: 'success',
        summary: 'Erfolg',
        detail: `Gegner erfolgreich ${isEdit.value ? 'aktualisiert' : 'erstellt'}`,
        life: 3000
      })
      router.push('/opponent')
    }
  } catch (error) {
    console.error('Error saving opponent:', {
      message: error.message,
      error,
      requestData: {
        documentId: route.params.documentId,
        form: form.value,
        activeClub: authStore.activeClub
      }
    })
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: `Fehler beim ${isEdit.value ? 'Aktualisieren' : 'Erstellen'} des Gegners: ${error.message}`,
      life: 3000
    })
  } finally {
    saving.value = false
  }
}

// Watch für activeClub
watch(() => authStore.activeClub, (newClub) => {
  console.log('Active club changed:', newClub)
  if (newClub?.documentId && route.params.documentId) {
    loadOpponent(route.params.documentId)
  } else {
    form.value = {
      Name: '',
      Playhand: null,
      Playstyle: null,
      Forehandrubber: null,
      Backhandrubber: null,
      LinkMyTischtennis: '',
      Note: '',
      Image: null
    }
  }
}, { deep: true })

onMounted(() => {
  if (route.params.documentId) {
    loadOpponent(route.params.documentId)
  }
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
  margin-bottom: 1rem;
}

.field.col-span-2 {
  grid-column: span 2;
}

.p-card-content .field label {
  color: var(--text-color);
}

:deep(.p-card) {
  background: var(--surface-800);
  border: 1px solid var(--surface-700);
}

:deep(.p-inputtext),
:deep(.p-dropdown) {
  background: var(--surface-900) !important;
  border: 1px solid var(--surface-700) !important;
  color: var(--surface-0) !important;
}

:deep(.p-dropdown-panel) {
  background: var(--surface-900) !important;
  border: 1px solid var(--surface-700) !important;
}

:deep(.p-dropdown-item) {
  color: var(--surface-0) !important;
}

:deep(.p-dropdown-item:hover) {
  background: var(--surface-700) !important;
}

:deep(.editor-wrapper) {
  .editor-toolbar {
    background: var(--surface-800);
    border: 1px solid var(--surface-700);
    padding: 0.5rem;
    border-top-left-radius: 6px;
    border-top-right-radius: 6px;
  }

  .rich-editor {
    background: var(--surface-900);
    border: 1px solid var(--surface-700);
    border-bottom-left-radius: 6px;
    border-bottom-right-radius: 6px;
    color: var(--surface-0);
    min-height: 200px;
  }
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
</style>