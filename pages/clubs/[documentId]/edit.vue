<template>
  <div class="club-edit">
    <Card>
      <template #title>
        <div class="card-header">
          <Button 
            icon="pi pi-arrow-left" 
            class="p-button-text" 
            @click="router.back()"
            tooltip="Zurück"
          />
          <h2>Verein bearbeiten</h2>
        </div>
      </template>

      <template #content>
        <form @submit.prevent="handleSubmit" v-if="!loading">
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

          <!-- Email Field -->
          <div class="form-field">
            <label for="email" class="field-label required">E-Mail</label>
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

          <!-- Address Fields -->
          <div class="form-section">
            <h3 class="section-title">Adresse</h3>
            <div class="address-fields">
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

          <!-- Trainer Fields -->
          <div class="form-section">
            <h3 class="section-title">Trainer</h3>
            <div class="form-field">
              <label for="trainers" class="field-label">Trainer auswählen</label>
              <MultiSelect
                id="trainers"
                v-model="formData.Trainers"
                :options="managers"
                optionLabel="username"
                optionValue="documentId"
                placeholder="Trainer auswählen"
                :filter="true"
                :class="{ 'p-invalid': errors.Trainers }"
                aria-describedby="trainers-error"
                display="chip"
                :selectionLimit="10"
              />
              <small v-if="errors.Trainers" id="trainers-error" class="error-text">
                {{ errors.Trainers }}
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
        <div v-else class="loading-state">
          <ProgressSpinner />
          <span>Lade Club-Daten...</span>
        </div>
      </template>

      <template #footer>
        <div class="form-actions">
          <Button
            type="button"
            label="Abbrechen"
            icon="pi pi-times"
            class="p-button-text"
            @click="router.back()"
          />
          <Button
            type="submit"
            label="Speichern"
            icon="pi pi-check"
            :loading="saving"
            @click="handleSubmit"
            :disabled="loading"
          />
        </div>
      </template>
    </Card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { api } from '~/services/api'
import Card from 'primevue/card'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Dropdown from 'primevue/dropdown'
import MultiSelect from 'primevue/multiselect'
import ProgressSpinner from 'primevue/progressspinner'
import FileUpload from 'primevue/fileupload'

definePageMeta({
  layout: 'default'
})

const route = useRoute()
const router = useRouter()
const toast = useToast()

// Form-Daten
const formData = ref({
  Name: '',
  Email: '',
  ClubStatus: '',
  Address: {
    street: '',
    number: '',
    zip: '',
    city: ''
  },
  Trainers: [],
  Logo: null
})

const loading = ref(true)
const saving = ref(false)
const errors = ref({})
const managers = ref([])
const statusOptions = ['active', 'inactive']

// Lade Club-Daten
const loadClub = async () => {
  try {
    const response = await api.get(`/clubs?filters[documentId][$eq]=${route.params.documentId}&populate=Managers&populate=Logo`)
    
    if (response?.data?.[0]) {
      const club = response.data[0]
      
      // Parse Adresse
      const addressParts = (club.Address || '').split(', ')
      const [street = '', number = '', zip = '', city = ''] = addressParts

      formData.value = {
        Name: club.Name,
        Email: club.Email,
        ClubStatus: club.ClubStatus,
        Address: {
          street,
          number,
          zip,
          city
        },
        Trainers: club.Managers?.map(manager => manager.documentId) || [],
        Logo: club.Logo || null
      }
    } else {
      toast.add({
        severity: 'error',
        summary: 'Fehler',
        detail: 'Club konnte nicht gefunden werden',
        life: 3000
      })
      router.back()
    }
  } catch (error) {
    console.error('Error loading club:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Club konnte nicht geladen werden',
      life: 3000
    })
    router.back()
  } finally {
    loading.value = false
  }
}

// Lade verfügbare Manager
const loadManagers = async () => {
  try {
    const response = await api.get('/users', {
      params: {
        populate: ['role']
      }
    })
    
    if (Array.isArray(response)) {
      managers.value = response
    } else {
      console.error('Unerwartetes Antwortformat:', response)
      managers.value = []
    }
  } catch (error) {
    console.error('Error loading managers:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Manager konnten nicht geladen werden',
      life: 3000
    })
    managers.value = []
  }
}

// Formular-Validierung
const validateForm = () => {
  errors.value = {}
  
  if (!formData.value.Name) {
    errors.value.Name = 'Name ist erforderlich'
  }
  
  if (!formData.value.Email) {
    errors.value.Email = 'E-Mail ist erforderlich'
  } else if (!formData.value.Email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
    errors.value.Email = 'Ungültige E-Mail-Adresse'
  }
  
  if (!formData.value.ClubStatus) {
    errors.value.ClubStatus = 'Status ist erforderlich'
  }
  
  return Object.keys(errors.value).length === 0
}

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

// Formular absenden
const handleSubmit = async () => {
  if (!validateForm()) return
  
  try {
    saving.value = true
    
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
        Address: formattedAddress,
        Managers: {
          set: formData.value.Trainers?.filter(Boolean) || []
        },
        Logo: formData.value.Logo?.id || null
      }
    }
    
    await api.put(`/clubs/${route.params.documentId}`, clubData)
    
    toast.add({
      severity: 'success',
      summary: 'Erfolg',
      detail: 'Verein wurde erfolgreich aktualisiert',
      life: 3000
    })
    
    router.back()
  } catch (error) {
    console.error('Error updating club:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Verein konnte nicht aktualisiert werden',
      life: 3000
    })
  } finally {
    saving.value = false
  }
}

// Lifecycle
onMounted(async () => {
  await Promise.all([loadClub(), loadManagers()])
})
</script>

<style scoped>
.club-edit {
  padding: 1rem;
  max-width: 800px;
  margin: 0 auto;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 1rem;
}

h2 {
  margin: 0;
  color: var(--text-color);
}

.form-field {
  margin-bottom: 1.5rem;
}

.field-label {
  display: block;
  margin-bottom: 0.5rem;
  color: var(--text-color);
}

.field-label.required::after {
  content: "*";
  color: var(--red-500);
  margin-left: 0.25rem;
}

.error-text {
  color: var(--red-500);
}

.form-section {
  margin-bottom: 2rem;
}

.section-title {
  color: var(--text-color);
  margin-bottom: 1rem;
}

.address-fields {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 2rem;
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