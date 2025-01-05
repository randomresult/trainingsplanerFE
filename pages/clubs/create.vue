<template>
  <div class="club-form-container">
    <Card class="club-form-card">
      <template #header>
        <div class="form-header">
          <h2 class="form-title">Neuen Verein erstellen</h2>
        </div>
      </template>

      <template #content>
        <form @submit.prevent="handleSubmit" class="club-form">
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

          <!-- Email Field -->
          <div class="form-field">
            <label for="email" class="field-label required">Email</label>
            <InputText
              id="email"
              v-model="formData.Email"
              type="email"
              :class="{ 'p-invalid': errors.Email }"
              aria-describedby="email-error"
            />
            <small v-if="errors.Email" id="email-error" class="error-text">
              {{ errors.Email }}
            </small>
          </div>

          <!-- Logo Field -->
          <div class="form-field">
            <label for="logo" class="field-label">Logo</label>
            <div class="logo-upload">
              <img 
                v-if="formData.Logo?.url" 
                :src="formData.Logo.url" 
                :alt="formData.Name"
                class="logo-preview"
              />
              <FileUpload
                mode="basic"
                :auto="true"
                accept="image/*"
                :maxFileSize="1000000"
                @upload="onLogoUpload"
                @error="onLogoError"
                chooseLabel="Logo auswählen"
                :class="{ 'p-invalid': errors.Logo }"
              />
              <small v-if="errors.Logo" class="error-text">
                {{ errors.Logo }}
              </small>
            </div>
          </div>

          <!-- Adresse Fields -->
          <div class="form-section">
            <h3 class="section-title">Adresse</h3>
            <div class="form-grid">
              <div class="form-field">
                <label for="street" class="field-label">Straße</label>
                <InputText
                  id="street"
                  v-model="formData.Address.street"
                />
              </div>

              <div class="form-field">
                <label for="number" class="field-label">Hausnummer</label>
                <InputText
                  id="number"
                  v-model="formData.Address.number"
                />
              </div>

              <div class="form-field">
                <label for="zip" class="field-label">PLZ</label>
                <InputText
                  id="zip"
                  v-model="formData.Address.zip"
                />
              </div>

              <div class="form-field">
                <label for="city" class="field-label">Stadt</label>
                <InputText
                  id="city"
                  v-model="formData.Address.city"
                />
              </div>
            </div>
          </div>

          <!-- Manager Fields -->
          <div class="form-section">
            <h3 class="section-title">Manager</h3>
            <div class="form-field">
              <label for="manager" class="field-label">Manager auswählen</label>
              <Dropdown
                id="manager"
                v-model="formData.Manager"
                :options="managers"
                optionLabel="username"
                placeholder="Manager auswählen"
                :filter="true"
                :class="{ 'p-invalid': errors.Manager }"
                aria-describedby="manager-error"
              />
              <small v-if="errors.Manager" id="manager-error" class="error-text">
                {{ errors.Manager }}
              </small>
            </div>
          </div>

          <!-- Status Field -->
          <div class="form-field">
            <label for="status" class="field-label required">Status</label>
            <Dropdown
              id="status"
              v-model="formData.ClubStatus"
              :options="statusOptions"
              placeholder="Status auswählen"
              :class="{ 'p-invalid': errors.ClubStatus }"
              aria-describedby="status-error"
            />
            <small v-if="errors.ClubStatus" id="status-error" class="error-text">
              {{ errors.ClubStatus }}
            </small>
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
import { useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import Card from 'primevue/card'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Dropdown from 'primevue/dropdown'
import ImageUpload from '~/components/ImageUpload.client.vue'
import { api } from '~/services/api'
import FileUpload from 'primevue/fileupload'

const router = useRouter()
const toast = useToast()

const saving = ref(false)
const errors = ref({})
const managers = ref([])

// Form Data
const formData = ref({
  Name: '',
  Email: '',
  ClubStatus: null,
  clubId: '',
  Logo: null,
  Address: {
    street: '',
    number: '',
    zip: '',
    city: ''
  },
  Manager: null
})

// Status Options
const statusOptions = ['active', 'inactive']

// Generiere eine eindeutige ID aus dem Namen
const generateClubId = (name) => {
  return name
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// Validierung
const validateForm = () => {
  errors.value = {}
  let isValid = true

  if (!formData.value.Name?.trim()) {
    errors.value.Name = 'Der Name ist erforderlich'
    isValid = false
  }

  if (!formData.value.Email?.trim()) {
    errors.value.Email = 'Die Email ist erforderlich'
    isValid = false
  } else if (!isValidEmail(formData.value.Email)) {
    errors.value.Email = 'Bitte geben Sie eine gültige Email-Adresse ein'
    isValid = false
  }

  if (!formData.value.ClubStatus) {
    errors.value.ClubStatus = 'Der Status ist erforderlich'
    isValid = false
  }

  if (!formData.value.Manager) {
    errors.value.Manager = 'Ein Manager muss ausgewählt werden'
    isValid = false
  }

  return isValid
}

// Email Validierung
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

// Lade verfügbare Manager
const loadManagers = async () => {
  try {
    const response = await api.get('/users', {
      params: {
        populate: ['role']
      }
    })
    
    console.log('API Response:', response)
    
    if (Array.isArray(response)) {
      managers.value = response
      console.log('Verfügbare Manager:', managers.value)
    } else {
      console.error('Unerwartetes Antwortformat:', response)
      managers.value = []
    }
  } catch (error) {
    console.error('Error loading managers:', error.response?.data || error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: `Manager konnten nicht geladen werden: ${error.message}`,
      life: 3000
    })
    managers.value = []
  }
}

// Lade Manager beim Mounten der Komponente
onMounted(async () => {
  await loadManagers()
})

// Logo Upload Handler
const onLogoUpload = async (event) => {
  const [file] = event.files
  if (file) {
    const formData = new FormData()
    formData.append('files', file)
    
    try {
      const response = await api.post('/upload', formData)
      if (response?.[0]?.id) {
        formData.value.Logo = response[0]
      }
    } catch (error) {
      console.error('Error uploading logo:', error)
      toast.add({
        severity: 'error',
        summary: 'Fehler',
        detail: 'Logo konnte nicht hochgeladen werden',
        life: 3000
      })
    }
  }
}

const onLogoError = () => {
  toast.add({
    severity: 'error',
    summary: 'Fehler',
    detail: 'Logo konnte nicht hochgeladen werden. Bitte überprüfen Sie die Dateigröße und das Format.',
    life: 3000
  })
}

// Form Submit
const handleSubmit = async () => {
  if (!validateForm()) return

  try {
    saving.value = true
    const clubId = generateClubId(formData.value.Name)
    
    // Formatiere die Adresse als String
    const formattedAddress = [
      formData.value.Address.street,
      formData.value.Address.number,
      formData.value.Address.zip,
      formData.value.Address.city
    ].filter(Boolean).join(', ')
    
    const clubData = {
      data: {
        Name: formData.value.Name,
        Email: formData.value.Email,
        ClubStatus: formData.value.ClubStatus,
        ClubId: clubId,
        Logo: formData.value.Logo?.id || null,
        Address: formattedAddress,
        Managers: {
          connect: [formData.value.Manager?.documentId]
        },
        Settings: {}
      }
    }

    console.log('Sending club data:', clubData)
    
    try {
      const response = await api.post('/clubs', clubData)
      console.log('API Response:', response)

      toast.add({
        severity: 'success',
        summary: 'Erfolg',
        detail: 'Verein wurde erfolgreich erstellt',
        life: 3000
      })

      router.push('/clubs')
    } catch (error) {
      console.error('API Error:', error.response?.data)
      const errorMessage = error.response?.data?.error?.message || error.message
      throw new Error(errorMessage)
    }
  } catch (error) {
    console.error('Error creating club:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: `Verein konnte nicht erstellt werden: ${error.message}`,
      life: 3000
    })
  } finally {
    saving.value = false
  }
}

const navigateBack = () => {
  router.push('/clubs')
}
</script>

<style scoped>
.club-form-container {
  padding: 2rem;
  max-width: 800px;
  margin: 0 auto;
}

.club-form-card {
  background: var(--surface-card);
  border-radius: var(--border-radius);
}

.form-header {
  padding: 1rem;
  background: var(--surface-900);
}

.form-title {
  margin: 0;
  color: var(--text-color);
  font-size: 1.5rem;
}

.club-form {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  padding: 1.5rem;
}

.form-section {
  border: 1px solid var(--surface-border);
  border-radius: var(--border-radius);
  padding: 1.5rem;
  background: var(--surface-ground);
}

.section-title {
  margin: 0 0 1rem 0;
  color: var(--text-color);
  font-size: 1.2rem;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1rem;
}

.form-field {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.field-label {
  color: var(--text-color);
  font-weight: 500;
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

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  padding: 1rem;
  background: var(--surface-800);
}

:deep(.p-inputtext),
:deep(.p-dropdown) {
  width: 100%;
  background: var(--surface-ground);
  border: 1px solid var(--surface-border);
}

:deep(.p-dropdown-panel) {
  background: var(--surface-900);
  border: 1px solid var(--surface-700);
}

:deep(.p-dropdown-item) {
  color: var(--text-color);
}

:deep(.p-dropdown-item:hover) {
  background: var(--surface-800);
}

@media (max-width: 768px) {
  .club-form-container {
    padding: 1rem;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }

  .form-actions {
    flex-direction: column;
  }

  .form-actions .p-button {
    width: 100%;
  }
}

.logo-upload {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.logo-preview {
  max-width: 200px;
  max-height: 200px;
  object-fit: contain;
  border-radius: 8px;
  margin-bottom: 1rem;
}
</style> 