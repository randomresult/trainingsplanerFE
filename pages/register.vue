<template>
  <div class="register-page">
    <div class="register-container">
      <Card class="register-card">
        <template #header>
          <div class="form-header">
            <h2 class="form-title">Registrierung</h2>
            <p class="form-subtitle">Erstelle einen neuen Account</p>
          </div>
        </template>

        <template #content>
          <form @submit.prevent="handleSubmit" class="register-form">
            <div class="form-field">
              <label for="username" class="field-label required">Benutzername</label>
              <InputText 
                id="username" 
                v-model="username" 
                :class="{ 'p-invalid': errors.username }" 
                aria-describedby="username-error" 
                placeholder="Dein Benutzername"
              />
              <small v-if="errors.username" id="username-error" class="error-text">
                {{ errors.username }}
              </small>
            </div>

            <div class="form-field">
              <label for="email" class="field-label required">E-Mail</label>
              <InputText 
                id="email" 
                v-model="email" 
                type="email" 
                :class="{ 'p-invalid': errors.email }" 
                aria-describedby="email-error" 
                placeholder="deine@email.de"
              />
              <small v-if="errors.email" id="email-error" class="error-text">
                {{ errors.email }}
              </small>
            </div>

            <div class="form-field">
              <label for="password" class="field-label required">Passwort</label>
              <Password 
                id="password" 
                v-model="password" 
                :feedback="true" 
                :toggleMask="true" 
                :class="{ 'p-invalid': errors.password }" 
                aria-describedby="password-error"
                placeholder="Dein Passwort"
              />
              <small v-if="errors.password" id="password-error" class="error-text">
                {{ errors.password }}
              </small>
            </div>

            <div class="form-field">
              <label for="confirmPassword" class="field-label required">Passwort bestätigen</label>
              <Password 
                id="confirmPassword" 
                v-model="confirmPassword" 
                :feedback="false" 
                :toggleMask="true" 
                :class="{ 'p-invalid': errors.confirmPassword }" 
                aria-describedby="confirm-password-error"
                placeholder="Passwort wiederholen"
              />
              <small v-if="errors.confirmPassword" id="confirm-password-error" class="error-text">
                {{ errors.confirmPassword }}
              </small>
            </div>

            <div class="form-field">
              <label for="club" class="field-label required">Verein</label>
              <Dropdown 
                id="club" 
                v-model="selectedClub" 
                :options="clubs" 
                optionLabel="Name" 
                optionValue="documentId"
                placeholder="Wähle deinen Verein aus"
                :class="{ 'p-invalid': errors.club }" 
                aria-describedby="club-error"
                :loading="loadingClubs"
              />
              <small v-if="errors.club" id="club-error" class="error-text">
                {{ errors.club }}
              </small>
              <small class="info-text">
                <i class="pi pi-info-circle"></i>
                Dein Account wird erst nach Bestätigung durch den Trainer aktiviert.
              </small>
            </div>

            <div class="form-field">
              <label for="firstName" class="field-label required">Vorname</label>
              <InputText 
                id="firstName" 
                v-model="firstName" 
                :class="{ 'p-invalid': errors.firstName }" 
                aria-describedby="firstName-error" 
                placeholder="Dein Vorname"
              />
              <small v-if="errors.firstName" id="firstName-error" class="error-text">
                {{ errors.firstName }}
              </small>
            </div>

            <div class="form-field">
              <label for="lastName" class="field-label required">Nachname</label>
              <InputText 
                id="lastName" 
                v-model="lastName" 
                :class="{ 'p-invalid': errors.lastName }" 
                aria-describedby="lastName-error" 
                placeholder="Dein Nachname"
              />
              <small v-if="errors.lastName" id="lastName-error" class="error-text">
                {{ errors.lastName }}
              </small>
            </div>
          </form>
        </template>

        <template #footer>
          <div class="form-actions">
            <Button 
              type="submit" 
              label="Account erstellen" 
              icon="pi pi-user-plus" 
              :loading="loading" 
              @click="handleSubmit" 
              class="w-full"
            />
            <div class="login-links">
              <NuxtLink to="/login" class="login-link">
                <i class="pi pi-sign-in"></i>
                Bereits einen Account? Hier anmelden
              </NuxtLink>
            </div>
          </div>
        </template>
      </Card>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useToast } from 'primevue/usetoast'
import { useRouter } from 'vue-router'
import { useAuthStore } from '~/stores/auth'
import Card from 'primevue/card'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Password from 'primevue/password'
import Dropdown from 'primevue/dropdown'

definePageMeta({
  layout: false,
  auth: false
})

const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()
const loading = ref(false)
const errors = ref({})

const username = ref('')
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const selectedClub = ref(null)
const firstName = ref('')
const lastName = ref('')
const clubs = ref([])
const loadingClubs = ref(false)

// Load clubs on mount
onMounted(async () => {
  await loadClubs()
})

const loadClubs = async () => {
  try {
    loadingClubs.value = true
    // Public endpoint - no authentication needed for club list during registration
    const response = await $fetch("https://trainingsplaner-strapi.onrender.com/api/clubs?fields[0]=Name&fields[1]=ClubId&fields[2]=documentId", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    })
    
    console.log('Clubs response:', response)
    
    if (response?.data) {
      clubs.value = response.data.map(club => ({
        documentId: club.documentId,
        Name: club.Name,
        ClubId: club.ClubId
      }))
      console.log('Clubs loaded:', clubs.value)
    } else {
      console.warn('No club data received:', response)
    }
  } catch (error) {
    console.error('Error loading clubs:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Vereine konnten nicht geladen werden. Möglicherweise sind die Club-Daten nicht öffentlich verfügbar.',
      life: 5000
    })
  } finally {
    loadingClubs.value = false
  }
}

const validateForm = () => {
  errors.value = {}
  
  if (!username.value?.trim()) {
    errors.value.username = 'Benutzername ist erforderlich'
  }
  
  if (!email.value?.trim()) {
    errors.value.email = 'E-Mail ist erforderlich'
  } else if (!/\S+@\S+\.\S+/.test(email.value)) {
    errors.value.email = 'Ungültige E-Mail-Adresse'
  }
  
  if (!password.value?.trim()) {
    errors.value.password = 'Passwort ist erforderlich'
  } else if (password.value.length < 6) {
    errors.value.password = 'Passwort muss mindestens 6 Zeichen haben'
  }
  
  if (!confirmPassword.value?.trim()) {
    errors.value.confirmPassword = 'Passwort-Bestätigung ist erforderlich'
  } else if (password.value !== confirmPassword.value) {
    errors.value.confirmPassword = 'Passwörter stimmen nicht überein'
  }
  
  if (!selectedClub.value) {
    errors.value.club = 'Bitte wähle einen Verein aus'
  }
  
  if (!firstName.value?.trim()) {
    errors.value.firstName = 'Vorname ist erforderlich'
  }
  
  if (!lastName.value?.trim()) {
    errors.value.lastName = 'Nachname ist erforderlich'
  }
  
  return Object.keys(errors.value).length === 0
}

const handleSubmit = async () => {
  if (!validateForm()) {
    return
  }
  
  loading.value = true

  try {
    const response = await authStore.register(
      email.value, 
      password.value, 
      username.value,
      selectedClub.value,
      firstName.value,
      lastName.value
    )
    
    if (response.user) {
      toast.add({
        severity: 'success',
        summary: 'Registrierung erfolgreich!',
        detail: 'Dein Account wurde erstellt und wartet auf Bestätigung durch den Trainer. Du erhältst eine E-Mail, sobald dein Account aktiviert wurde.',
        life: 8000
      })

      // Clear form
      username.value = ''
      email.value = ''
      password.value = ''
      confirmPassword.value = ''
      selectedClub.value = null
      firstName.value = ''
      lastName.value = ''
      
      // Redirect to login page with info
      setTimeout(() => {
        router.push('/login?pending=true')
      }, 2000)
    }
  } catch (err) {
    console.error('Registration error:', err)
    
    let errorMessage = 'Registrierung fehlgeschlagen. Bitte versuche es erneut.'
    
    if (err.data?.error?.message) {
      errorMessage = err.data.error.message
    } else if (err.message) {
      errorMessage = err.message
    }
    
    toast.add({
      severity: 'error',
      summary: 'Registrierung fehlgeschlagen',
      detail: errorMessage,
      life: 5000
    })
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.register-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, var(--primary-50) 0%, var(--primary-100) 100%);
  padding: 1rem;
}

.register-container {
  max-width: 500px;
  width: 100%;
}

.register-card {
  background: var(--surface-card);
  border-radius: var(--border-radius);
  box-shadow: var(--card-shadow);
}

.form-header {
  padding: 2rem 1.5rem 1rem;
  text-align: center;
  background: var(--primary-color);
  color: white;
}

.form-title {
  margin: 0 0 0.5rem 0;
  font-size: 1.5rem;
  font-weight: 600;
}

.form-subtitle {
  margin: 0;
  opacity: 0.9;
  font-size: 0.9rem;
}

.register-form {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  padding: 2rem 1.5rem;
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

.info-text {
  color: var(--text-color-secondary);
  font-size: 0.8rem;
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.form-actions {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.5rem;
  background: var(--surface-ground);
}

.login-links {
  display: flex;
  justify-content: center;
}

.login-link {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--text-color-secondary);
  text-decoration: none;
  font-size: 0.875rem;
  transition: color 0.2s;
}

.login-link:hover {
  color: var(--primary-color);
}

:deep(.p-password) {
  width: 100%;
}

:deep(.p-inputtext) {
  width: 100%;
}

.w-full {
  width: 100%;
}
</style>