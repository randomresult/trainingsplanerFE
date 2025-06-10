<template>
  <div class="login-form-container">
    <Card class="login-form-card">
      <template #header>
        <div class="form-header">
          <h2 class="form-title">Trainer Login</h2>
          <p class="form-subtitle">Melde dich an um deine Trainings zu verwalten</p>
        </div>
      </template>

      <template #content>
        <form @submit.prevent="handleSubmit" class="login-form">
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
              :feedback="false" 
              :toggleMask="true" 
              :class="{ 'p-invalid': errors.password }" 
              aria-describedby="password-error"
              placeholder="Dein Passwort"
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
            label="Als Trainer anmelden" 
            icon="pi pi-cog" 
            :loading="loading" 
            @click="handleSubmit" 
            class="w-full"
          />
          <div class="login-links">
            <NuxtLink to="/player-login" class="player-login-link">
              <i class="pi pi-user"></i>
              Spieler Login
            </NuxtLink>
            <NuxtLink to="/register" class="register-link">
              <i class="pi pi-user-plus"></i>
              Neuen Account erstellen
            </NuxtLink>
          </div>
        </div>
      </template>
    </Card>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { useToast } from "primevue/usetoast";
import { useRouter } from "vue-router";
import { useAuthStore } from "~/stores/auth";
import Card from "primevue/card";
import Button from "primevue/button";
import InputText from "primevue/inputtext";
import Password from "primevue/password";

const router = useRouter();
const toast = useToast();
const authStore = useAuthStore();
const loading = ref(false);
const error = ref(null);
const errors = ref({});

const email = ref("");
const password = ref("");

const handleSubmit = async () => {
  console.log("Login attempt with:", { email: email.value, passwordLength: password.value?.length });
  loading.value = true;
  errors.value = {};

  try {
    // Validierung nur ausführen, wenn loading bereits wieder false ist
    if (!loading.value) return;

    if (!email.value?.trim()) {
      errors.value.email = "E-Mail ist erforderlich";
      loading.value = false;
      return;
    }
    if (!password.value?.trim()) {
      errors.value.password = "Passwort ist erforderlich";
      loading.value = false;
      return;
    }

    // Mehr Debug-Logging vor dem API-Aufruf
    console.log("Login validation passed, calling auth store...");

    const response = await authStore.login(email.value, password.value);
    console.log("Login response:", response);

    // Nach dem Login die Clubs laden
    if (response.jwt) {
      try {
        console.log("Login successful, loading user clubs...");
        // Clubs explicitly laden
        await authStore.loadUserClubs();
        console.log("User clubs loaded:", authStore.userClubs);
      } catch (clubError) {
        console.error("Error loading clubs after login:", clubError);
      }

      toast.add({
        severity: "success",
        summary: "Erfolg",
        detail: "Sie wurden erfolgreich angemeldet",
        life: 3000,
      });

      // Kurze Verzögerung vor der Weiterleitung
      setTimeout(() => {
        router.push("/");
      }, 100);
    }
  } catch (err) {
    console.error("Login error:", err);
    toast.add({
      severity: "error",
      summary: "Fehler",
      detail: "Anmeldung fehlgeschlagen. Bitte überprüfen Sie Ihre Eingaben.",
      life: 3000,
    });
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
.login-form-container {
  max-width: 450px;
  width: 100%;
}

.login-form-card {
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

.login-form {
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

.form-actions {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.5rem;
  background: var(--surface-ground);
}

.login-links {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  align-items: center;
}

.player-login-link,
.register-link {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--text-color-secondary);
  text-decoration: none;
  font-size: 0.875rem;
  transition: color 0.2s;
}

.player-login-link:hover,
.register-link:hover {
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
