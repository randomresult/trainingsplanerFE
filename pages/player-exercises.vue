<template>
  <div class="player-exercises-page">
    <div class="page-header">
      <h1 class="page-title">Meine Übungen verwalten</h1>
      <div class="header-actions">
        <NuxtLink to="/player-dashboard">
          <Button 
            label="Zurück zum Dashboard" 
            icon="pi pi-arrow-left" 
            class="p-button-outlined"
          />
        </NuxtLink>
      </div>
    </div>

    <!-- Use the existing PlayerExercisesEdit component -->
    <div class="exercises-container">
      <PlayerExercisesEdit 
        v-if="playerDocumentId"
        :playerDocumentId="playerDocumentId"
        @close="goBackToDashboard"
        @saved="onExercisesSaved"
      />
      
      <div v-else class="error-state">
        <i class="pi pi-exclamation-triangle error-icon"></i>
        <h2>Fehler</h2>
        <p>Spielerprofil konnte nicht geladen werden.</p>
        <NuxtLink to="/player-dashboard">
          <Button label="Zurück zum Dashboard" />
        </NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { useAuthStore } from '~/stores/auth'
import Button from 'primevue/button'
import PlayerExercisesEdit from '~/components/players/PlayerExercisesEdit.vue'

definePageMeta({
  middleware: 'player-auth'
})

const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()

// Get player document ID
const playerDocumentId = computed(() => {
  return authStore.user?.player?.documentId
})

const goBackToDashboard = () => {
  router.push('/player-dashboard')
}

const onExercisesSaved = () => {
  toast.add({
    severity: 'success',
    summary: 'Gespeichert!',
    detail: 'Deine Übungen wurden erfolgreich gespeichert',
    life: 3000
  })
  
  // Optionally stay on page or redirect after short delay
  setTimeout(() => {
    router.push('/player-dashboard')
  }, 1500)
}
</script>

<style scoped>
.player-exercises-page {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1rem;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
  padding: 1.5rem;
  background: var(--surface-card);
  border-radius: var(--border-radius);
  box-shadow: var(--card-shadow);
}

.page-title {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 600;
  color: var(--primary-color);
}

.header-actions {
  display: flex;
  gap: 0.5rem;
}

.exercises-container {
  margin-top: 1rem;
}

.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 3rem;
  color: var(--text-color-secondary);
}

.error-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
  color: var(--red-500);
}

.error-state h2 {
  margin: 0 0 0.5rem 0;
  color: var(--text-color);
}

.error-state p {
  margin: 0 0 2rem 0;
  font-size: 1rem;
}

@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    gap: 1rem;
    text-align: center;
  }
}
</style>