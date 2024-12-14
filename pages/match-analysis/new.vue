<template>
  <div class="match-analysis-container">
    <div class="header">
      <h1>Neue Match-Analyse</h1>
    </div>

    <div class="setup-section">
      <!-- Spielerauswahl -->
      <div class="player-selection">
        <Button 
          icon="pi pi-user" 
          :label="selectedPlayer ? `${selectedPlayer.firstname} ${selectedPlayer.Name}` : 'Spieler auswählen'"
          @click="showPlayerDialog = true"
          class="p-button-outlined"
        />
        <PlayerSelectionDialog
          v-model="showPlayerDialog"
          confirm-button-text="Spieler auswählen"
          @confirm="onPlayerSelect"
        />
      </div>

      <!-- Gegnerauswahl -->
      <div class="opponent-selection">
        <h3>Gegner auswählen</h3>
        <div class="opponent-type-selection">
          <Button 
            :label="opponentType === 'player' && selectedOpponent ? `${selectedOpponent.firstname} ${selectedOpponent.Name}` : 'Vereinsspieler'"
            icon="pi pi-users"
            class="p-button-secondary"
            :class="{ 'p-button-outlined': opponentType !== 'player' }"
            :disabled="!selectedPlayer"
            @click="showPlayerDialog2 = true; selectOpponentType('player')"
          />
          <Button 
            :label="opponentType === 'opponent' && selectedOpponent ? `${selectedOpponent.firstname} ${selectedOpponent.Name}` : 'Externer Gegner'"
            icon="pi pi-user-plus"
            class="p-button-secondary"
            :class="{ 'p-button-outlined': opponentType !== 'opponent' }"
            :disabled="!selectedPlayer"
            @click="showOpponentDialog = true; selectOpponentType('opponent')"
          />
        </div>

        <div v-if="selectedOpponent" class="selected-info">
          <strong>Ausgewählter Gegner:</strong>
          {{ selectedOpponent.firstname }} {{ selectedOpponent.Name }}
          <span v-if="selectedOpponent.club" class="club-info">({{ selectedOpponent.club }})</span>
        </div>

        <!-- Dialog für Vereinsspieler als Gegner -->
        <PlayerSelectionDialog
          v-model="showPlayerDialog2"
          confirm-button-text="Gegner auswählen"
          @confirm="onOpponentPlayerSelect"
        />

        <!-- Dialog für externe Gegner -->
        <OpponentSelectionDialog
          v-model="showOpponentDialog"
          confirm-button-text="Gegner auswählen"
          @confirm="onOpponentSelect"
        />
      </div>
    </div>

    <!-- Start Button -->
    <div class="actions">
      <Button 
        label="Match starten" 
        icon="pi pi-play"
        @click="startMatch"
        :disabled="!canStartMatch"
        class="p-button-primary"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useToast } from 'primevue/usetoast'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import PlayerSelectionDialog from '@/components/PlayerSelectionDialog.vue'
import OpponentSelectionDialog from '@/components/OpponentSelectionDialog.vue'

const router = useRouter()
const toast = useToast()
const showPlayerDialog = ref(false)
const showPlayerDialog2 = ref(false)
const showOpponentDialog = ref(false)
const selectedPlayer = ref(null)
const selectedOpponent = ref(null)
const opponentType = ref(null) // 'player' oder 'opponent'

const canStartMatch = computed(() => {
  return selectedPlayer.value && selectedOpponent.value
})

const onPlayerSelect = (players) => {
  if (players && players.length > 0) {
    selectedPlayer.value = players[0]
  }
}

const selectOpponentType = (type) => {
  opponentType.value = type
  selectedOpponent.value = null
}

const onOpponentSelect = (opponent) => {
  if (opponent) {
    selectedOpponent.value = opponent
    showOpponentDialog.value = false
  }
}

const onOpponentPlayerSelect = (players) => {
  if (players && players.length > 0) {
    const opponent = players[0]
    if (opponent.id !== selectedPlayer.value?.id) {
      selectedOpponent.value = opponent
      showPlayerDialog2.value = false
    } else {
      toast.add({
        severity: 'error',
        summary: 'Fehler',
        detail: 'Der Gegner kann nicht der gleiche Spieler sein',
        life: 3000
      })
    }
  }
}

const startMatch = () => {
  if (!selectedPlayer.value || !selectedOpponent.value) {
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Bitte wählen Sie einen Spieler und einen Gegner aus',
      life: 3000
    })
    return
  }

  // Zur Match-Play-Ansicht navigieren
  router.push({
    path: '/match-analysis/play',
    query: {
      player: encodeURIComponent(JSON.stringify(selectedPlayer.value)),
      opponent: encodeURIComponent(JSON.stringify(selectedOpponent.value)),
      opponentType: opponentType.value
    }
  })
}
</script>

<style scoped>
.match-analysis-container {
  padding: 2rem;
  max-width: 1200px;
  margin: 0 auto;
}

.header {
  margin-bottom: 2rem;
}

.setup-section {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  margin-bottom: 2rem;
}

.player-selection,
.opponent-selection {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.opponent-type-selection {
  display: flex;
  gap: 1rem;
}

.opponent-type-selection .p-button {
  flex: 1;
}

.selected-info {
  padding: 0.75rem;
  background: var(--surface-800);
  border-radius: 8px;
  margin-top: 0.5rem;
}

.club-info {
  color: var(--surface-400);
  margin-left: 0.5rem;
}

.actions {
  display: flex;
  justify-content: flex-end;
}

@media (max-width: 768px) {
  .match-analysis-container {
    padding: 1rem;
  }

  .opponent-type-selection {
    flex-direction: column;
  }
}
</style> 