<template>
  <div class="login-form-container">
    <Card class="login-form-card">
      <template #header>
        <div class="form-header">
          <h2 class="form-title">Login</h2>
        </div>
      </template>

      <template #content>
        <form @submit.prevent="handleLogin" class="login-form">
          <div class="form-field">
            <label for="email" class="field-label required">E-Mail</label>
            <InputText
              id="email"
              v-model="formData.email"
              type="email"
              :class="{ 'p-invalid': errors.email }"
              aria-describedby="email-error"
            />
            <small v-if="errors.email" id="email-error" class="error-text">
              {{ errors.email }}
            </small>
          </div>

          <div class="form-field">
            <label for="password" class="field-label required">Passwort</label>
            <Password
              id="password"
              v-model="formData.password"
              :feedback="false"
              :toggleMask="true"
              :class="{ 'p-invalid': errors.password }"
              aria-describedby="password-error"
            />
            <small v-if="errors.password" id="password-error" class="error-text">
              {{ errors.password }}
            </small>
          </div>
        </form>
      </template>

      <template #footer>
        <div class="form-actions">
          <Button
            type="submit"
            label="Anmelden"
            icon="pi pi-sign-in"
            :loading="loading"
            @click="handleLogin"
          />
        </div>
      </template>
    </Card>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useToast } from 'primevue/usetoast'
import { useRouter } from 'vue-router'
import { useAuthStore } from '~/stores/auth'
import Card from 'primevue/card'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Password from 'primevue/password'

const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()
const loading = ref(false)
const errors = ref({})

const formData = ref({
  email: '',
  password: ''
})

const validateForm = () => {
  errors.value = {}
  
  if (!formData.value.email?.trim()) {
    errors.value.email = 'E-Mail ist erforderlich'
    return false
  }
  
  if (!formData.value.password?.trim()) {
    errors.value.password = 'Passwort ist erforderlich'
    return false
  }
  
  return true
}

const handleLogin = async () => {
  if (!validateForm()) return

  loading.value = true
  try {
    const loginData = {
      identifier: formData.value.email,
      password: formData.value.password
    }
    
    console.log('Sende Login-Anfrage mit:', loginData)

    const response = await fetch('https://trainingsplaner-strapi.onrender.com/api/auth/local', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(loginData),
    })

    const data = await response.json()
    console.log('Server Antwort:', data)

    if (!response.ok || data.error) {
      console.log('Response Status:', response.status)
      console.log('Response Headers:', Object.fromEntries(response.headers))
      console.log('Error Details:', data.error)
      
      if (data.error?.details?.errors) {
        throw new Error(data.error.details.errors[0].message)
      } else if (data.error?.message) {
        throw new Error(data.error.message)
      } else {
        throw new Error('Anmeldung fehlgeschlagen')
      }
    }

    if (!data.jwt || !data.user) {
      throw new Error('Ungültige Server-Antwort')
    }

    // Auth Store aktualisieren
    authStore.setAuth(data.user, data.jwt)

    toast.add({
      severity: 'success',
      summary: 'Erfolg',
      detail: 'Erfolgreich angemeldet',
      life: 3000
    })

    // Weiterleitung zur Hauptseite
    router.push('/')
  } catch (error) {
    console.error('Login error:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: error.message || 'Anmeldung fehlgeschlagen. Bitte überprüfen Sie Ihre Eingaben.',
      life: 3000
    })
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-form-container {
  max-width: 400px;
  margin: 2rem auto;
  padding: 1rem;
}

.login-form-card {
  background: var(--surface-card);
  border-radius: var(--border-radius);
}

.form-header {
  padding: 1rem;
  background: var(--surface-800);
}

.form-title {
  color: var(--surface-0);
  margin: 0;
  text-align: center;
}

.login-form {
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
  justify-content: center;
  padding: 1rem;
  background: var(--surface-800);
}

:deep(.p-password) {
  width: 100%;
}

:deep(.p-inputtext) {
  width: 100%;
}
</style> 