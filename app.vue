<template>
  <div>
    <Toast />
    <!-- Login Screen -->
    <div v-if="!isAuthenticated" class="login-container">
      <Card class="login-card">
        <template #header>
          <div class="login-header">
            <h1 class="login-title">TT Trainer</h1>
          </div>
        </template>
        <template #content>
          <form @submit.prevent="handleLogin" class="login-form">
            <div class="form-group">
              <label for="password">Password</label>
              <Password
                  v-model="password"
                  :feedback="false"
                  toggleMask
                  class="w-full"
                  placeholder="Enter password"
                  :class="{ 'p-invalid': errorMessage }"
              />
              <small class="error-text" v-if="errorMessage">{{ errorMessage }}</small>
            </div>
            <Button
                type="submit"
                label="Login"
                class="login-button"
                :loading="loading"
            />
          </form>
        </template>
      </Card>
    </div>

    <!-- Main App -->
    <div v-else>
      <mainmenu />
      <NuxtPage />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import Mainmenu from "~/components/mainmenu.vue";
import 'primevue/resources/themes/bootstrap4-dark-blue/theme.css'
import 'primevue/resources/primevue.css'
import 'primeicons/primeicons.css'
import Toast from 'primevue/toast';
import Card from 'primevue/card';
import Password from 'primevue/password';
import Button from 'primevue/button';
import 'primeicons/primeicons.css'

const password = ref('');
const errorMessage = ref('');
const loading = ref(false);
const isAuthenticated = ref(false);

const CORRECT_PASSWORD = 'ttc-bammental'; // Dein gewünschtes Passwort

onMounted(() => {
  // Prüfe beim App-Start, ob bereits authentifiziert
  const auth = sessionStorage.getItem('ttTrainerAuth');
  if (auth === 'true') {
    isAuthenticated.value = true;
  }
  console.log('root');
});

const handleLogin = async () => {
  loading.value = true;
  errorMessage.value = '';

  try {
    await new Promise(resolve => setTimeout(resolve, 500)); // Kleine Verzögerung

    if (password.value === CORRECT_PASSWORD) {
      sessionStorage.setItem('ttTrainerAuth', 'true');
      isAuthenticated.value = true;
      password.value = ''; // Passwort zurücksetzen
    } else {
      errorMessage.value = 'Falsches Passwort';
    }
  } catch (error) {
    errorMessage.value = 'Ein Fehler ist aufgetreten';
  } finally {
    loading.value = false;
  }
};
</script>

<style>
.login-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: var(--surface-900);
}

.login-card {
  width: 100%;
  max-width: 400px;
}

.login-header {
  text-align: center;
  padding: 2rem;
  background: var(--surface-800);
}

.login-title {
  color: var(--primary-color);
  font-size: 2rem;
  margin: 0;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.form-group label {
  color: var(--surface-0);
  font-weight: 500;
}

.login-button {
  width: 100%;
}

.error-text {
  color: var(--red-500);
  font-size: 0.875rem;
}

:deep(.p-password-input) {
  width: 100%;
}

:deep(.p-card) {
  background: var(--surface-900);
  border: 1px solid var(--surface-700);
}

:deep(.p-card-content) {
  padding: 2rem !important;
}
</style>