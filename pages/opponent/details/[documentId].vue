<template>
  <div v-if="opponent && !isLoading" class="page-container">
    <!-- Header Section -->
    <div class="player-header">
      <h1 class="page-title">{{ opponent.Name }}</h1>
      <NuxtLink to="/opponent/">
        <Button
            label="Zurück zur Liste"
            icon="pi pi-arrow-left"
            class="p-button-primary"
        />
      </NuxtLink>
    </div>

    <div class="content-wrapper">
      <!-- Player Profile Card -->
      <Card class="profile-card">
        <template #header>
          <div class="profile-header">
            <div class="profile-image-container">
              <img
                  :src="getPlayerImage(opponent)"
                  :alt="opponent.Name"
                  class="profile-image"
              />
            </div>
            <div class="profile-header-info">
              <h2 class="profile-name">{{ opponent.Name }}</h2>
              <span class="last-updated">Zuletzt aktualisiert: {{ formatDate(opponent.updatedAt) }}</span>
            </div>
          </div>
        </template>
      </Card>

      <!-- Basic Info Card -->
      <Card class="info-card">
        <template #title>
          <div class="card-section-title">Spielerinfos</div>
        </template>
        <template #content>
          <div class="info-grid">
            <div class="info-column">
              <div class="info-item">
                <i class="pi pi-user" />
                <div>
                  <strong>Spielhand</strong>
                  <span class="badge">{{ opponent.Playhand }}</span>
                </div>
              </div>
              <div class="info-item">
                <i class="pi pi-star" />
                <div>
                  <strong>Spielstil</strong>
                  <span class="badge">{{ opponent.Playstyle }}</span>
                </div>
              </div>
              <div class="info-item">
                <i class="pi pi-table" />
                <div>
                  <strong>Vorhand Belag</strong>
                  <span class="badge">{{ opponent.Forehandrubber }}</span>
                </div>
              </div>
              <div class="info-item">
                <i class="pi pi-table" />
                <div>
                  <strong>Rückhand Belag</strong>
                  <span class="badge">{{ opponent.Backhandrubber }}</span>
                </div>
              </div>
            </div>

            <div class="info-column notes-column">
              <h3 class="notes-title">Notizen</h3>
              <div class="notes-content" v-html="opponent.Note"></div>

              <div v-if="opponent.LinkMyTischtennis" class="mytt-link-container">
                <a :href="opponent.LinkMyTischtennis"
                   target="_blank"
                   class="mytt-link">
                  <i class="pi pi-external-link"></i>
                  myTischtennis Profil
                </a>
              </div>
            </div>
          </div>
        </template>
      </Card>
    </div>
  </div>
  <div v-else class="loading-state">
    <ProgressSpinner />
    <p>Lade Spielerdaten...</p>
  </div>
</template>


<script setup>
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import Card from 'primevue/card';
import Button from 'primevue/button';
import ProgressSpinner from 'primevue/progressspinner';

// Route und Basis-Refs
const route = useRoute();
const opponent = ref(null);
const isLoading = ref(true);
const API_URL = 'https://trainingsplaner-strapi.onrender.com';

const formatDate = (dateString) => {
  if (!dateString) return '-'
  return new Date(dateString).toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

const getPlayerImage = (opponent) => {
  if (opponent.Image?.url) {
    return opponent.Image.url.startsWith('/')
        ? `${API_URL}${opponent.Image.url}`
        : opponent.Image.url
  }
  // Fallback auf Gravatar
  return `https://www.gravatar.com/avatar/${opponent.documentId}?d=mp`
}

const fetchOpponent = async () => {
  isLoading.value = true;
  try {
    const documentId = route.params.documentId;
    const response = await fetch(
        `${API_URL}/api/opponents/${documentId}?populate=*`
    );

    if (!response.ok) throw new Error('Opponent nicht gefunden');

    const result = await response.json();
    opponent.value = result.data;
  } catch (error) {
    console.error('Fehler beim Laden der Spielerdaten:', error);
    opponent.value = null;
  } finally {
    isLoading.value = false;
  }
};

// Lifecycle Hooks
onMounted(() => {
  fetchOpponent();
});
</script>

<style scoped>
.page-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem 1.5rem;
  color: var(--surface-0);
}

.player-header {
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

.content-wrapper {
  display: grid;
  gap: 2rem;
}

/* Profile Card Styles */
.profile-card {
  margin-bottom: 2rem;
}

.profile-header {
  display: flex;
  align-items: center;
  gap: 2rem;
  padding: 2rem;
  background: var(--surface-800);
  border-radius: 8px 8px 0 0;
}

.profile-image-container {
  flex-shrink: 0;
}

.profile-image {
  width: 150px;
  height: 150px;
  border-radius: 50%;
  border: 4px solid var(--primary-400);
  object-fit: cover;
}

.profile-header-info {
  flex-grow: 1;
}

.profile-name {
  color: var(--surface-0);
  font-size: 1.75rem;
  margin: 0 0 0.5rem 0;
}

.last-updated {
  color: var(--surface-300);
  font-size: 0.9rem;
}

/* Info Card Styles */
.info-card {
  background: var(--surface-900);
}

.card-section-title {
  color: var(--surface-0);
  font-size: 1.25rem;
  font-weight: 600;
  margin-bottom: 1rem;
}

.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2rem;
}

.info-column {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem;
  background: var(--surface-800);
  border-radius: 8px;
  transition: transform 0.2s;
}

.info-item:hover {
  transform: translateX(5px);
}

.info-item i {
  font-size: 1.25rem;
  color: var(--primary-400);
}

.info-item > div {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.info-item strong {
  color: var(--surface-0);
  font-size: 0.9rem;
}

.badge {
  display: inline-block;
  background: var(--primary-700);
  color: var(--surface-0);
  padding: 0.25rem 0.75rem;
  border-radius: 4px;
  font-size: 0.9rem;
}

/* Notes Column Styles */
.notes-column {
  background: var(--surface-800);
  padding: 1.5rem;
  border-radius: 8px;
}

.notes-title {
  color: var(--surface-0);
  font-size: 1.25rem;
  margin: 0 0 1rem 0;
}

.notes-content {
  color: var(--surface-200);
  line-height: 1.6;
}

.mytt-link-container {
  margin-top: 1.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--surface-700);
}

.mytt-link {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--primary-400);
  text-decoration: none;
  transition: color 0.2s;
}

.mytt-link:hover {
  color: var(--primary-300);
}

/* Loading State */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 4rem 2rem;
  color: var(--surface-200);
}

/* PrimeVue Component Overrides */
:deep(.p-card) {
  background: var(--surface-900);
  border: 1px solid var(--surface-700);
  border-radius: 8px;
}

:deep(.p-card-content) {
  padding: 1.5rem !important;
}

:deep(.p-button.p-button-primary) {
  background: var(--primary-600);
  border-color: var(--primary-700);
}

:deep(.p-button.p-button-primary:hover) {
  background: var(--primary-500);
  border-color: var(--primary-600);
}

/* Responsive Design */
@media (max-width: 768px) {
  .profile-header {
    flex-direction: column;
    text-align: center;
    gap: 1rem;
  }

  .info-grid {
    grid-template-columns: 1fr;
  }

  .page-container {
    padding: 1rem;
  }

  .player-header {
    flex-direction: column;
    gap: 1rem;
    align-items: flex-start;
  }

  .profile-image {
    width: 120px;
    height: 120px;
  }
}
</style>


