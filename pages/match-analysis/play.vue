<template>
  <div class="match-play-page">
    <div v-if="isLoading" class="loading-state">
      <ProgressSpinner />
      <p>Lade Spieldaten...</p>
    </div>
    <MatchPlay 
      v-else-if="player && opponent"
      :player="player"
      :opponent="opponent"
      @match-end="onMatchEnd"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MatchPlay from './MatchPlay.vue'
import { useToast } from 'primevue/usetoast'
import ProgressSpinner from 'primevue/progressspinner'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const player = ref(null)
const opponent = ref(null)
const isLoading = ref(true)

onMounted(async () => {
  try {
    const playerData = decodeURIComponent(route.query.player || '')
    const opponentData = decodeURIComponent(route.query.opponent || '')
    
    if (!playerData || !opponentData) {
      throw new Error('Keine Spielerdaten gefunden')
    }

    player.value = JSON.parse(playerData)
    opponent.value = JSON.parse(opponentData)
    
    if (!player.value?.documentId || !opponent.value?.documentId) {
      throw new Error('Ungültige Spielerdaten')
    }
  } catch (error) {
    console.error('Fehler beim Laden der Spielerdaten:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Fehler beim Laden der Spielerdaten',
      life: 3000
    })
    router.push('/match-analysis/new')
  } finally {
    isLoading.value = false
  }
})

const onMatchEnd = (matchData) => {
  // TODO: Match-Daten speichern und zur Analyse navigieren
  console.log('Match beendet:', matchData)
}
</script>

<style scoped>
.match-play-page {
  min-height: 100vh;
  background: var(--surface-900);
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  gap: 1rem;
  color: var(--text-color);
}
</style> 