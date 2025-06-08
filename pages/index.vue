<template>
  <div class="home-container">
    <div class="hero-section">
      <img src="/Logo.svg" alt="Brand Logo" class="hero-logo" />
      <h1 class="hero-title">Willkommen beim Trainingsplaner</h1>
      <p class="hero-subtitle">Professionelles Tischtennis-Training leicht gemacht</p>
      
      <!-- Quick Login Options -->
      <div v-if="!authStore.isAuthenticated" class="quick-login">
        <div class="login-option player-option">
          <h3>👤 Für Spieler</h3>
          <p>Sieh deine persönlichen Übungen ein</p>
          <NuxtLink to="/player-login">
            <Button label="Spieler Login" icon="pi pi-user" class="p-button-primary p-button-lg" />
          </NuxtLink>
        </div>
        <div class="login-option trainer-option">
          <h3>⚙️ Für Trainer</h3>
          <p>Verwalte Training und Spieler</p>
          <NuxtLink to="/login">
            <Button label="Trainer Login" icon="pi pi-cog" class="p-button-outlined p-button-lg" />
          </NuxtLink>
        </div>
      </div>
    </div>

    <div class="features-grid">
      <div class="feature-card">
        <i class="pi pi-calendar feature-icon"></i>
        <h3>Trainingsplanung</h3>
        <p>Erstellen und verwalten Sie Ihre Trainingseinheiten effizient und übersichtlich.</p>
      </div>

      <div class="feature-card">
        <i class="pi pi-users feature-icon"></i>
        <h3>Spielerverwaltung</h3>
        <p>Behalten Sie den Überblick über Ihre Spieler, deren Fortschritte und Leistungsdaten.</p>
      </div>

      <div class="feature-card">
        <i class="pi pi-chart-line feature-icon"></i>
        <h3>Leistungsanalyse</h3>
        <p>Verfolgen Sie die Entwicklung Ihrer Spieler mit detaillierten Statistiken und Auswertungen.</p>
      </div>
    </div>

    <div class="cta-section">
      <!-- For authenticated trainers/admins -->
      <template v-if="authStore.isAuthenticated && !authStore.isPlayerOnly">
        <h2>Starten Sie jetzt!</h2>
        <p>Optimieren Sie Ihr Training mit unserem professionellen Planungstool.</p>
        <div class="cta-buttons">
          <Button
              label="Training erstellen"
              icon="pi pi-plus"
              class="p-button-primary"
              @click="navigateToTrainings"
          />
          <Button
              label="Spieler verwalten"
              icon="pi pi-users"
              class="p-button-outlined"
              @click="navigateToPlayers"
          />
        </div>
      </template>

      <!-- For unauthenticated users -->
      <template v-else-if="!authStore.isAuthenticated">
        <h2>Anmelden und loslegen!</h2>
        <p>Wählen Sie die passende Anmeldeoption für Ihre Rolle.</p>
        <div class="cta-buttons">
          <Button
              label="Als Spieler anmelden"
              icon="pi pi-user"
              class="p-button-primary"
              @click="() => router.push('/player-login')"
          />
          <Button
              label="Als Trainer anmelden"
              icon="pi pi-cog"
              class="p-button-outlined"
              @click="() => router.push('/login')"
          />
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useAuthStore } from '~/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

// Redirect players to their dashboard
onMounted(() => {
  if (authStore.isPlayerOnly) {
    router.push('/player-dashboard')
  }
})

const navigateToTrainings = () => {
  router.push('/trainings');
};

const navigateToPlayers = () => {
  router.push('/listplayer');
};
</script>

<style scoped>
.home-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem 1rem;
}

/* Hero Section */
.hero-section {
  text-align: center;
  padding: 3rem 1rem;
  margin-bottom: 4rem;
}

/* Quick Login Options */
.quick-login {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 2rem;
  max-width: 600px;
  margin: 3rem auto 0;
}

.login-option {
  background: var(--surface-card);
  border-radius: var(--border-radius);
  padding: 2rem;
  box-shadow: var(--card-shadow);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.login-option:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 20px rgba(0,0,0,0.15);
}

.player-option {
  border-top: 4px solid var(--primary-color);
}

.trainer-option {
  border-top: 4px solid var(--surface-400);
}

.login-option h3 {
  margin: 0 0 0.5rem 0;
  color: var(--text-color);
  font-size: 1.25rem;
}

.login-option p {
  margin: 0 0 1.5rem 0;
  color: var(--text-color-secondary);
  font-size: 0.95rem;
}

.login-option :deep(.p-button) {
  width: 100%;
}

.hero-logo {
  height: 120px;
  width: auto;
  margin-bottom: 2rem;
  animation: fadeInDown 1s ease-out;
}

.hero-title {
  font-size: 2.5rem;
  color: var(--primary-color);
  margin-bottom: 1rem;
  animation: fadeInUp 1s ease-out;
}

.hero-subtitle {
  font-size: 1.25rem;
  color: var(--text-color-secondary);
  margin-bottom: 2rem;
  animation: fadeInUp 1.2s ease-out;
}

/* Features Grid */
.features-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 2rem;
  margin-bottom: 4rem;
  animation: fadeIn 1.5s ease-out;
}

.feature-card {
  background: var(--surface-card);
  border-radius: var(--border-radius);
  padding: 2rem;
  text-align: center;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.feature-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 16px rgba(0,0,0,0.1);
}

.feature-icon {
  font-size: 2.5rem;
  color: var(--primary-color);
  margin-bottom: 1rem;
}

.feature-card h3 {
  color: var(--text-color);
  margin-bottom: 1rem;
}

.feature-card p {
  color: var(--text-color-secondary);
  line-height: 1.6;
}

/* CTA Section */
.cta-section {
  text-align: center;
  padding: 4rem 1rem;
  background: var(--surface-ground);
  border-radius: var(--border-radius);
  margin-top: 2rem;
  animation: fadeIn 2s ease-out;
}

.cta-section h2 {
  color: var(--primary-color);
  font-size: 2rem;
  margin-bottom: 1rem;
}

.cta-section p {
  color: var(--text-color-secondary);
  margin-bottom: 2rem;
}

.cta-buttons {
  display: flex;
  gap: 1rem;
  justify-content: center;
  flex-wrap: wrap;
}

.cta-buttons :deep(.p-button) {
  min-width: 200px;
}

/* Animations */
@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes fadeInDown {
  from {
    opacity: 0;
    transform: translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Responsive Adjustments */
@media (max-width: 768px) {
  .hero-section {
    padding: 2rem 1rem;
  }

  .hero-logo {
    height: 80px;
  }

  .hero-title {
    font-size: 2rem;
  }

  .hero-subtitle {
    font-size: 1.1rem;
  }

  .features-grid {
    gap: 1.5rem;
  }

  .cta-section {
    padding: 2rem 1rem;
  }

  .cta-buttons {
    flex-direction: column;
  }

  .cta-buttons :deep(.p-button) {
    width: 100%;
  }
}

/* Dark theme specific adjustments */
:deep(.p-button-outlined:not(:hover)) {
  background: transparent;
  border-color: var(--primary-400);
  color: var(--primary-400);
}

:deep(.p-button-outlined:hover) {
  background: var(--primary-600);
  border-color: var(--primary-400);
  color: var(--surface-0);
}

:deep(.p-button-primary) {
  background: var(--primary-600);
  border-color: var(--primary-700);
}

:deep(.p-button-primary:hover) {
  background: var(--primary-500);
  border-color: var(--primary-600);
}
</style>