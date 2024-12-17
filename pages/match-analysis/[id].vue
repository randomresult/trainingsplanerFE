<template>
  <div class="match-detail-page">
    <Toast position="top-right" />
    
    <!-- Header Bereich -->
    <div class="header-section">
      <div class="title-section">
        <Button 
          icon="pi pi-arrow-left" 
          class="p-button-text"
          @click="router.push('/match-analysis')"
        />
        <h1>Match Details</h1>
      </div>
      <div class="match-info" v-if="match">
        <div class="date">{{ formatDate(match.timestamp) }}</div>
        <div class="players">
          {{ match.player?.firstname }} {{ match.player?.Name }} vs. {{ match.opponent?.Name }}
        </div>
        <Tag :severity="match.winner === 'player' ? 'success' : 'danger'">
          {{ match.winner === 'player' 
             ? `${match.player?.firstname} ${match.player?.Name} gewinnt` 
             : `${match.opponent?.Name} gewinnt` }}
          {{ match.finalScore.player }}:{{ match.finalScore.opponent }}
        </Tag>
      </div>
    </div>

    <div v-if="loading" class="loading-state">
      <ProgressSpinner />
      <p>Lade Match-Details...</p>
    </div>

    <div v-else-if="match" class="match-content">
      <!-- Satzübersicht -->
      <div class="sets-overview">
        <h2>Sätze</h2>
        <Accordion>
          <AccordionTab v-for="(set, index) in match.sets" :key="index"
                       :header="`Satz ${set.set} (${set.score.player}:${set.score.opponent})`">
            <!-- Satzanalyse -->
            <div class="set-analysis">
              <h3>Kurzanalyse</h3>
              <div class="analysis-grid">
                <div class="player-analysis">
                  <h4>{{ match.player?.firstname }} {{ match.player?.Name }}</h4>
                  <div class="stats">
                    <div v-if="getSetStats(set, 'player').mostSuccessfulAction">
                      <strong>Erfolgreichste Aktion:</strong>
                      {{ getActionTitle(getSetStats(set, 'player').mostSuccessfulAction) }}
                    </div>
                    <div v-if="getSetStats(set, 'player').mostCommonError">
                      <strong>Häufigster Fehler:</strong>
                      {{ getSetStats(set, 'player').mostCommonError }}
                    </div>
                    <div>
                      <strong>Fehlerquote:</strong>
                      {{ getSetStats(set, 'player').errorRate }}%
                    </div>
                  </div>
                </div>
                <div class="opponent-analysis">
                  <h4>{{ match.opponent?.Name }}</h4>
                  <div class="stats">
                    <div v-if="getSetStats(set, 'opponent').mostSuccessfulAction">
                      <strong>Erfolgreichste Aktion:</strong>
                      {{ getActionTitle(getSetStats(set, 'opponent').mostSuccessfulAction) }}
                    </div>
                    <div v-if="getSetStats(set, 'opponent').mostCommonError">
                      <strong>Häufigster Fehler:</strong>
                      {{ getSetStats(set, 'opponent').mostCommonError }}
                    </div>
                    <div>
                      <strong>Fehlerquote:</strong>
                      {{ getSetStats(set, 'opponent').errorRate }}%
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Ballwechsel -->
            <div class="rallies">
              <div v-for="rally in set.rallies" :key="rally.index" class="rally-row">
                <div class="rally-number">#{{ rally.index }}</div>
                <div class="rally-sequence">
                  <div v-for="(action, actionIndex) in rally.sequence" 
                       :key="actionIndex"
                       :class="['action-icon', 
                               { 'error': action.type === 'error',
                                 'player-error': action.type === 'error' && action.code.endsWith('S'),
                                 'opponent-error': action.type === 'error' && action.code.endsWith('G')
                               }]"
                       :title="getActionTitle(action)">
                    {{ action.code }}
                  </div>
                </div>
                <div v-if="rally.winner" :class="['rally-winner', rally.winner === 'player' ? 'player-point' : 'opponent-point']">
                  Punkt: {{ rally.winner === 'player' ? match.player?.Name : match.opponent?.Name }}
                </div>
              </div>
            </div>
          </AccordionTab>
        </Accordion>
      </div>

      <!-- Gesamtstatistik -->
      <div class="match-statistics">
        <h2>Gesamtstatistik</h2>
        <div class="statistics-grid">
          <div class="player-statistics">
            <h3>{{ match.player?.firstname }} {{ match.player?.Name }}</h3>
            <div class="stat-section">
              <h4>Fehler</h4>
              <ul>
                <li>Netz: {{ getTotalStats('player').errors.FN }}</li>
                <li>Platte: {{ getTotalStats('player').errors.FP }}</li>
                <li>Tisch: {{ getTotalStats('player').errors.FT }}</li>
              </ul>
            </div>
            <div class="stat-section">
              <h4>Erfolgreiche Aktionen</h4>
              <ul>
                <li v-for="(count, action) in getTotalStats('player').winningShots"
                    :key="action"
                    v-show="count > 0">
                  {{ getActionTitle({ code: action, type: 'action' }) }}: {{ count }}
                </li>
              </ul>
            </div>
          </div>
          <div class="opponent-statistics">
            <h3>{{ match.opponent?.Name }}</h3>
            <div class="stat-section">
              <h4>Fehler</h4>
              <ul>
                <li>Netz: {{ getTotalStats('opponent').errors.FN }}</li>
                <li>Platte: {{ getTotalStats('opponent').errors.FP }}</li>
                <li>Tisch: {{ getTotalStats('opponent').errors.FT }}</li>
              </ul>
            </div>
            <div class="stat-section">
              <h4>Erfolgreiche Aktionen</h4>
              <ul>
                <li v-for="(count, action) in getTotalStats('opponent').winningShots"
                    :key="action"
                    v-show="count > 0">
                  {{ getActionTitle({ code: action, type: 'action' }) }}: {{ count }}
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-else class="error-state">
      <i class="pi pi-exclamation-triangle" style="font-size: 2rem"></i>
      <p>Match nicht gefunden</p>
      <Button 
        label="Zurück zur Übersicht" 
        icon="pi pi-arrow-left"
        @click="router.push('/match-analysis')"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import Button from 'primevue/button'
import Tag from 'primevue/tag'
import Accordion from 'primevue/accordion'
import AccordionTab from 'primevue/accordiontab'
import ProgressSpinner from 'primevue/progressspinner'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const API_URL = 'https://trainingsplaner-strapi.onrender.com'

definePageMeta({
  validate: (route) => {
    return typeof route.params.id === 'string' && route.params.id.length > 0
  }
})

const match = ref(null)
const loading = ref(true)

const formatDate = (timestamp) => {
  return new Date(timestamp).toLocaleString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const getActionTitle = (action) => {
  const actionDescriptions = {
    'AUSF': 'Aufschlag Unterschnitt Vorhand',
    'AUSR': 'Aufschlag Unterschnitt Rückhand',
    'AÜSF': 'Aufschlag Überschnitt Vorhand',
    'AÜSR': 'Aufschlag Überschnitt Rückhand',
    'ASF': 'Aufschlag Spin Vorhand',
    'ASR': 'Aufschlag Spin Rückhand',
    'TVH': 'Topspin Vorhand',
    'TRH': 'Topspin Rückhand',
    'BVH': 'Block Vorhand',
    'BRH': 'Block Rückhand',
    'SVH': 'Schupf Vorhand',
    'SRH': 'Schupf Rückhand',
    'LVH': 'Leerer Ball Vorhand',
    'LRH': 'Leerer Ball Rückhand'
  }
  return actionDescriptions[action.code] || action.code
}

const getSetStats = (set, playerType) => {
  const stats = {
    actions: {},
    errors: {
      FN: 0,
      FP: 0,
      FT: 0
    },
    totalActions: 0,
    totalErrors: 0,
    winningShots: {}
  }

  set.rallies.forEach(rally => {
    let lastAction = null
    let lastActionPlayer = null
    let isPlayerServing = (Math.floor((rally.index - 1) / 2) % 2 === 0)
    
    if (set.score.player >= 10 && set.score.opponent >= 10) {
      isPlayerServing = ((rally.index - 1) % 2 === 0)
    }

    rally.sequence.forEach(action => {
      if (action.type === 'action') {
        if (action.code.startsWith('A')) {
          lastActionPlayer = isPlayerServing ? 'player' : 'opponent'
        } else {
          lastActionPlayer = lastActionPlayer === 'player' ? 'opponent' : 'player'
        }
        
        lastAction = action.code
        if (!stats.actions[action.code]) {
          stats.actions[action.code] = 0
        }
        stats.actions[action.code]++
        stats.totalActions++
      } else if (action.type === 'error') {
        const errorCode = action.code.slice(0, 2)
        const isPlayerError = action.code.endsWith('S')
        
        if ((playerType === 'player' && isPlayerError) ||
            (playerType === 'opponent' && !isPlayerError)) {
          stats.errors[errorCode]++
          stats.totalErrors++
        } else if (lastAction && lastActionPlayer === playerType) {
          if (!stats.winningShots[lastAction]) {
            stats.winningShots[lastAction] = 0
          }
          stats.winningShots[lastAction]++
        }
      }
    })
  })

  return {
    mostSuccessfulAction: findMostSuccessfulAction(stats.winningShots),
    mostCommonError: findMostCommonError(stats.errors),
    errorRate: calculateErrorRate(stats),
    winningShots: stats.winningShots,
    errors: stats.errors
  }
}

const getTotalStats = (playerType) => {
  const totalStats = {
    errors: {
      FN: 0,
      FP: 0,
      FT: 0
    },
    winningShots: {}
  }

  match.value.sets.forEach(set => {
    const setStats = getSetStats(set, playerType)
    
    // Fehler zusammenzählen
    Object.entries(setStats.errors).forEach(([key, value]) => {
      totalStats.errors[key] = (totalStats.errors[key] || 0) + value
    })
    
    // Gewinnschläge zusammenzählen
    Object.entries(setStats.winningShots).forEach(([key, value]) => {
      totalStats.winningShots[key] = (totalStats.winningShots[key] || 0) + value
    })
  })

  return totalStats
}

const findMostSuccessfulAction = (winningShots) => {
  let mostSuccessfulAction = null
  let maxCount = 0
  Object.entries(winningShots).forEach(([action, count]) => {
    if (count > maxCount) {
      maxCount = count
      mostSuccessfulAction = { code: action, type: 'action' }
    }
  })
  return mostSuccessfulAction
}

const findMostCommonError = (errors) => {
  let mostCommonError = null
  let maxCount = 0
  Object.entries(errors).forEach(([error, count]) => {
    if (count > maxCount) {
      maxCount = count
      mostCommonError = error === 'FN' ? 'Netz' : error === 'FP' ? 'Platte' : 'Tisch'
    }
  })
  return mostCommonError
}

const calculateErrorRate = (stats) => {
  return stats.totalActions > 0 
    ? Math.round((stats.totalErrors / (stats.totalActions + stats.totalErrors)) * 100)
    : 0
}

onMounted(async () => {
  try {
    const documentId = route.params.id
    console.log('Verwende documentId:', documentId)
    
    const response = await fetch(`${API_URL}/api/match-analyses/${documentId}?populate=*`)
    
    if (!response.ok) {
      console.error('API Fehler:', response.status, response.statusText)
      const errorData = await response.json().catch(() => ({}))
      console.error('API Error Details:', errorData)
      throw new Error(`HTTP error! status: ${response.status}`)
    }
    
    const data = await response.json()
    if (!data.data) {
      throw new Error('Keine Daten vom Server erhalten')
    }
    
    match.value = {
      ...data.data,
      player: data.data.player || null,
      opponent: data.data.opponent || null,
      sets: data.data.sets || []
    }
    
    console.log('Geladene Match-Daten:', match.value)
  } catch (error) {
    console.error('Fehler beim Laden:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Das Match konnte nicht geladen werden: ' + error.message,
      life: 5000
    })
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.match-detail-page {
  padding: 2rem;
  max-width: 1200px;
  margin: 0 auto;
}

.header-section {
  margin-bottom: 2rem;
}

.title-section {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1rem;
}

.match-info {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.date {
  color: var(--surface-400);
  font-size: 0.9rem;
}

.players {
  font-size: 1.2rem;
  color: var(--surface-0);
}

.loading-state,
.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  padding: 3rem;
  text-align: center;
}

.match-content {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.sets-overview,
.match-statistics {
  background: var(--surface-800);
  padding: 1.5rem;
  border-radius: 8px;
}

h2 {
  color: var(--primary-color);
  margin-bottom: 1.5rem;
}

.set-analysis {
  margin-bottom: 1.5rem;
  padding: 1rem;
  background: var(--surface-900);
  border-radius: 6px;
  color: var(--surface-0);

  h3 {
    color: var(--primary-color);
    margin-bottom: 1rem;
  }

  h4 {
    color: var(--surface-0);
    margin-bottom: 0.5rem;
  }

  .stats {
    color: var(--surface-0);
    
    strong {
      color: var(--surface-200);
    }
  }
}

.analysis-grid,
.statistics-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2rem;
}

.stats {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.rallies {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.rally-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem;
  background: var(--surface-900);
  border-radius: 4px;
  color: var(--surface-0);
}

.rally-number {
  min-width: 2rem;
  color: var(--surface-400);
}

.rally-sequence {
  display: flex;
  gap: 0.25rem;
  flex-wrap: wrap;
}

.action-icon {
  padding: 0.15rem 0.3rem;
  border-radius: 3px;
  background: var(--surface-600);
  color: var(--surface-0);
  font-size: 0.85rem;

  &.error {
    &.opponent-error {
      background: var(--green-900);
      color: var(--green-100);
    }
    &.player-error {
      background: var(--red-900);
      color: var(--red-100);
    }
  }
}

.rally-winner {
  margin-left: auto;
  font-size: 0.85rem;

  &.player-point {
    color: var(--green-400);
  }
  
  &.opponent-point {
    color: var(--red-400);
  }
}

.stat-section {
  margin-bottom: 1.5rem;

  h4 {
    color: var(--surface-200);
    margin-bottom: 0.5rem;
  }

  ul {
    list-style: none;
    padding: 0;
    margin: 0;

    li {
      color: var(--surface-0);
      margin: 0.25rem 0;
      font-size: 0.9rem;
    }
  }
}

@media (max-width: 768px) {
  .match-detail-page {
    padding: 1rem;
  }

  .analysis-grid,
  .statistics-grid {
    grid-template-columns: 1fr;
    gap: 1rem;
  }
}
</style>

<style>
:deep(.p-dropdown) {
  background: var(--surface-800);
  border: 1px solid var(--surface-600);
  
  &:not(.p-disabled):hover {
    border-color: var(--primary-color);
  }
  
  &:not(.p-disabled).p-focus {
    border-color: var(--primary-color);
    box-shadow: 0 0 0 1px var(--primary-color);
  }
  
  .p-dropdown-label {
    color: var(--surface-0);
  }
  
  .p-dropdown-trigger {
    color: var(--surface-0);
  }
}

:deep(.p-dropdown-panel) {
  background: var(--surface-800);
  border: 1px solid var(--surface-600);
  
  .p-dropdown-header {
    background: var(--surface-700);
    border-bottom: 1px solid var(--surface-600);
    color: var(--surface-0);
  }
  
  .p-dropdown-items {
    padding: 0;
    
    .p-dropdown-item {
      color: var(--surface-0);
      padding: 0.75rem 1.25rem;
      transition: background-color 0.2s;
      
      &:hover {
        background: var(--surface-700);
      }
      
      &.p-highlight {
        background: var(--primary-color);
        color: var(--primary-color-text);
      }
    }
  }
}

:deep(.p-dialog) {
  background: var(--surface-800);
  
  .p-dialog-header {
    background: var(--surface-700);
    color: var(--surface-0);
  }
  
  .p-dialog-content {
    background: var(--surface-800);
    color: var(--surface-0);
  }
}

:deep(.p-inputtext) {
  background: var(--surface-800);
  border: 1px solid var(--surface-600);
  color: var(--surface-0);
  
  &:enabled:hover {
    border-color: var(--primary-color);
  }
  
  &:enabled:focus {
    border-color: var(--primary-color);
    box-shadow: 0 0 0 1px var(--primary-color);
  }
}

:deep(.p-button) {
  &.p-button-text {
    color: var(--primary-color);
    
    &:enabled:hover {
      background: var(--surface-700);
      color: var(--primary-color);
    }
  }
}
</style> 