<template>
  <div class="page-container">
    <Toast position="top-right" />
    <div class="header-section">
      <h1 class="page-title">Neuer Gegner</h1>
      <Button
          icon="pi pi-arrow-left"
          label="Zurück"
          @click="router.push('/opponent')"
          class="p-button-secondary"
      />
    </div>

    <form @submit.prevent="createOpponent" class="edit-form">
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
              <div class="image-upload-container">
                <img
                    v-if="selectedImagePreview || currentImage"
                    :src="selectedImagePreview || currentImage"
                    class="preview-image"
                    alt="Preview"
                />
                <FileUpload
                    mode="basic"
                    :auto="true"
                    :maxFileSize="1000000"
                    @upload="onUpload"
                    :customUpload="true"
                    @select="onSelect"
                    accept="image/*"
                    :showCancelButton="false"
                    chooseLabel="Bild auswählen"
                />
              </div>
            </div>


          </div>

          <div class="button-section">
            <Button
                type="submit"
                label="Erstellen"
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
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import Card from 'primevue/card'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Dropdown from 'primevue/dropdown'
import FileUpload from 'primevue/fileupload'
import RichTextEditor from '~/components/RichTextEditor.client.vue'



const router = useRouter()
const toast = useToast()
const API_URL = 'https://trainingsplaner-strapi.onrender.com'
const saving = ref(false)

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

const selectedFile = ref(null)


const currentImage = ref(null)
const selectedImagePreview = ref(null)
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

const onSelect = (event) => {
  selectedFile.value = event.files[0]

  // Create preview for selected file
  if (selectedFile.value) {
    const reader = new FileReader()
    reader.onload = (e) => {
      selectedImagePreview.value = e.target.result
      currentImage.value = null  // Reset current image when new file is selected
    }
    reader.readAsDataURL(selectedFile.value)
  }
}

const onUpload = () => {
  // Wird automatisch durch customUpload=true deaktiviert
  console.log('Upload handled by createOpponent')
}

const uploadImage = async () => {
  if (!selectedFile.value) return null

  const formData = new FormData()
  formData.append('files', selectedFile.value)

  try {
    // Korrekter Strapi v5 Upload-Endpunkt
    const uploadResponse = await fetch(`${API_URL}/api/upload`, {
      method: 'POST',
      body: formData,
      headers: {
        // Keine Content-Type Header bei FormData
      }
    })

    if (!uploadResponse.ok) {
      const errorText = await uploadResponse.text()
      console.error('Upload Response:', errorText)
      throw new Error(`Upload fehlgeschlagen: ${uploadResponse.status}`)
    }

    const uploadResult = await uploadResponse.json()
    console.log('Upload Result:', uploadResult)

    if (!uploadResult[0]?.id) {
      throw new Error('Keine Image ID erhalten')
    }

    return uploadResult[0].id
  } catch (error) {
    console.error('Fehler beim Bildupload:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Bildupload fehlgeschlagen',
      life: 3000
    })
    return null
  }
}
const createOpponent = async () => {
  saving.value = true
  try {
    let imageId = null
    if (selectedFile.value) {
      imageId = await uploadImage()
      if (!imageId) {
        throw new Error('Fehler beim Bildupload')
      }
    }

    const requestData = {
      data: {
        Name: form.value.Name,
        Playhand: form.value.Playhand,
        Playstyle: form.value.Playstyle,
        Forehandrubber: form.value.Forehandrubber,
        Backhandrubber: form.value.Backhandrubber,
        LinkMyTischtennis: form.value.LinkMyTischtennis,
        Note: form.value.Note,
        Image: imageId   // Hier wird die ID vom erfolgreichen Upload verwendet
      }
    }

    console.log('Request Data:', requestData)

    const response = await fetch(`${API_URL}/api/opponents`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestData)
    })

    if (!response.ok) {
      const errorData = await response.json()
      console.error('API Error:', errorData)
      throw new Error(`Fehler beim Erstellen: ${JSON.stringify(errorData)}`)
    }

    const result = await response.json()
    console.log('Success Response:', result)

    toast.add({
      severity: 'success',
      summary: 'Erfolg',
      detail: 'Gegner wurde erfolgreich erstellt',
      life: 3000
    })
    router.push('/opponent')
  } catch (error) {
    console.error('Create error:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: `Beim Erstellen ist ein Fehler aufgetreten: ${error.message}`,
      life: 3000
    })
  } finally {
    saving.value = false
  }
}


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

:deep(.p-dropdown-panel) {
  background: var(--surface-900);
}

:deep(.p-dropdown-item) {
  color: var(--surface-0);
}

:deep(.p-dropdown-item:hover) {
  background: var(--surface-800);
}

:deep(.p-fileupload) {
  background: var(--surface-900);
  border-color: var(--surface-700);
}

:deep(.p-fileupload .p-button) {
  background: var(--primary-600);
  border-color: var(--primary-700);
}

:deep(.p-fileupload .p-button:hover) {
  background: var(--primary-500);
  border-color: var(--primary-600);
}

:deep(.p-fileupload-row) {
  color: var(--surface-0);
}

/* Editor Styles */
:deep(.editor-wrapper) {
  width: 100%;
}

:deep(.editor-toolbar) {
  display: flex;
  padding: 0.5rem;
  background: var(--surface-800);
  border: 1px solid var(--surface-700);
  border-top-left-radius: 6px;
  border-top-right-radius: 6px;
  gap: 0.5rem;
}

:deep(.rich-editor) {
  border: 1px solid var(--surface-700);
  border-top: none;
  border-bottom-left-radius: 6px;
  border-bottom-right-radius: 6px;
  background: var(--surface-900);
  color: var(--surface-0);
}


.image-upload-container {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.preview-image {
  width: 200px;
  height: 200px;
  object-fit: cover;
  border-radius: 8px;
  border: 2px solid var(--surface-700);
}
</style>