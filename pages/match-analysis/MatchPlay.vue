<template>
  <div class="match-play-container">
    <!-- Spielstand-Anzeige -->
    <div class="score-display">
      <div class="current-score">
        <div class="player-score">
          <span class="player-name">{{ player.firstname }} {{ player.Name }}</span>
          <span class="score">{{ currentScore.player }}</span>
        </div>
        <div class="score-divider">:</div>
        <div class="opponent-score">
          <span class="score">{{ currentScore.opponent }}</span>
          <span class="player-name">{{ opponent.firstname }} {{ opponent.Name }}</span>
        </div>
      </div>
      <div class="set-score">
        Satz {{ currentSet }} - Sätze: {{ setScore.player }}:{{ setScore.opponent }}
      </div>
      <div class="score-actions">
        <Button 
          v-if="!isMatchFinished"
          label="Satz für Spieler" 
          icon="pi pi-check" 
          class="p-button-success p-button-outlined"
          @click="finishSetForPlayer('player')"
          :disabled="setScore.player === 3 || setScore.opponent === 3"
        />
        <Button 
          v-if="!isMatchFinished"
          label="Satz für Gegner" 
          icon="pi pi-check" 
          class="p-button-danger p-button-outlined"
          @click="finishSetForPlayer('opponent')"
          :disabled="setScore.player === 3 || setScore.opponent === 3"
        />
        <Button
          v-if="isMatchFinished"
          label="Spiel beenden und speichern"
          icon="pi pi-save"
          class="p-button-primary"
          @click="saveMatch"
        />
      </div>
      <div v-if="isMatchFinished" class="match-result">
        <h3>Spiel beendet!</h3>
        <p>{{ matchWinner }} hat das Spiel gewonnen</p>
        <p class="final-score">Endstand: {{ setScore.player }}:{{ setScore.opponent }}</p>

        <!-- Spielanalyse -->
        <div class="match-analysis">
          <div class="analysis-section">
            <h4>{{ player.firstname }} {{ player.Name }}</h4>
            <div class="analysis-stats">
              <div class="stat-group">
                <h5>Fehler:</h5>
                <ul>
                  <li>Netz: {{ playerStats.errors.net }}</li>
                  <li>Platte: {{ playerStats.errors.table }}</li>
                  <li>Aus: {{ playerStats.errors.out }}</li>
                </ul>
              </div>
              <div class="stat-group">
                <h5>Erfolgreiche Punktgewinne:</h5>
                <ul>
                  <li v-for="(count, action) in playerStats.winningShots" 
                      :key="action"
                      v-show="count > 0">
                    {{ getActionTitle({ code: action }) }}: {{ count }}
                  </li>
                </ul>
              </div>
              <div class="stat-group">
                <h5>Alle Aktionen:</h5>
                <ul>
                  <li v-for="(count, action) in playerStats.successfulActions" 
                      :key="action"
                      v-show="count > 0">
                    {{ getActionTitle({ code: action }) }}: {{ count }}
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div class="analysis-section">
            <h4>{{ opponent.firstname }} {{ opponent.Name }}</h4>
            <div class="analysis-stats">
              <div class="stat-group">
                <h5>Fehler:</h5>
                <ul>
                  <li>Netz: {{ opponentStats.errors.net }}</li>
                  <li>Platte: {{ opponentStats.errors.table }}</li>
                  <li>Aus: {{ opponentStats.errors.out }}</li>
                </ul>
              </div>
              <div class="stat-group">
                <h5>Erfolgreiche Punktgewinne:</h5>
                <ul>
                  <li v-for="(count, action) in opponentStats.winningShots" 
                      :key="action"
                      v-show="count > 0">
                    {{ getActionTitle({ code: action }) }}: {{ count }}
                  </li>
                </ul>
              </div>
              <div class="stat-group">
                <h5>Alle Aktionen:</h5>
                <ul>
                  <li v-for="(count, action) in opponentStats.successfulActions" 
                      :key="action"
                      v-show="count > 0">
                    {{ getActionTitle({ code: action }) }}: {{ count }}
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Spielball-Anzeige -->
    <div class="rally-history">
      <h3>Spielverlauf</h3>
      
      <!-- Satzhistorie -->
      <div v-if="setHistory.length > 0" class="set-history">
        <h4>Gespielte Sätze</h4>
        <div class="collapse-panels">
          <Accordion>
            <AccordionTab v-for="(set, index) in setHistory" :key="index" 
                         :header="`Satz ${set.set} (${set.score.player}:${set.score.opponent})`">
              <div class="set-analysis">
                <h5>Kurzanalyse:</h5>
                <div class="analysis-grid">
                  <div class="analysis-player">
                    <h6>{{ player.firstname }} {{ player.Name }}</h6>
                    <ul>
                      <li v-if="getSetStats(set, 'player').mostSuccessfulAction">
                        Erfolgreichste Aktion: {{ getActionTitle(getSetStats(set, 'player').mostSuccessfulAction) }}
                      </li>
                      <li v-if="getSetStats(set, 'player').mostCommonError">
                        Häufigster Fehler: {{ getSetStats(set, 'player').mostCommonError }}
                      </li>
                      <li>
                        Fehlerquote: {{ getSetStats(set, 'player').errorRate }}%
                      </li>
                    </ul>
                  </div>
                  <div class="analysis-opponent">
                    <h6>{{ opponent.firstname }} {{ opponent.Name }}</h6>
                    <ul>
                      <li v-if="getSetStats(set, 'opponent').mostSuccessfulAction">
                        Erfolgreichste Aktion: {{ getActionTitle(getSetStats(set, 'opponent').mostSuccessfulAction) }}
                      </li>
                      <li v-if="getSetStats(set, 'opponent').mostCommonError">
                        Häufigster Fehler: {{ getSetStats(set, 'opponent').mostCommonError }}
                      </li>
                      <li>
                        Fehlerquote: {{ getSetStats(set, 'opponent').errorRate }}%
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
              <div class="rallies-container">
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
                    Punkt: {{ rally.winner === 'player' ? player.Name : opponent.Name }}
                  </div>
                </div>
              </div>
            </AccordionTab>
          </Accordion>
        </div>
      </div>

      <!-- Aktueller Satz -->
      <div class="current-set">
        <h4>Aktueller Satz {{ currentSet }}</h4>
        <div class="rallies-container">
          <div v-for="rally in currentSetRallies" :key="rally.index" class="rally-row">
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
              Punkt: {{ rally.winner === 'player' ? player.Name : opponent.Name }}
            </div>
            <Button
              icon="pi pi-trash"
              class="p-button-rounded p-button-danger p-button-text delete-rally"
              @click="deleteRally(rally.index)"
              v-if="!isMatchFinished"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- Aktions-Buttons -->
    <div class="action-buttons">
      <!-- Aufschläge -->
      <div class="action-group">
        <h3>Aufschläge</h3>
        <div class="button-grid">
          <Button class="p-button-primary" @click="recordAction('AUSF')">AUSF</Button>
          <Button class="p-button-primary" @click="recordAction('AUSR')">AUSR</Button>
          <Button class="p-button-primary" @click="recordAction('AÜSF')">AÜSF</Button>
          <Button class="p-button-primary" @click="recordAction('AÜSR')">AÜSR</Button>
          <Button class="p-button-primary" @click="recordAction('ASF')">ASF</Button>
          <Button class="p-button-primary" @click="recordAction('ASR')">ASR</Button>
        </div>
      </div>

      <!-- Rückschläge -->
      <div class="action-group">
        <h3>Rückschläge</h3>
        <div class="button-grid">
          <Button class="p-button-secondary" @click="recordAction('TVH')">TVH</Button>
          <Button class="p-button-secondary" @click="recordAction('TRH')">TRH</Button>
          <Button class="p-button-secondary" @click="recordAction('BVH')">BVH</Button>
          <Button class="p-button-secondary" @click="recordAction('BRH')">BRH</Button>
          <Button class="p-button-secondary" @click="recordAction('SVH')">SVH</Button>
          <Button class="p-button-secondary" @click="recordAction('SRH')">SRH</Button>
          <Button class="p-button-secondary" @click="recordAction('LVH')">LVH</Button>
          <Button class="p-button-secondary" @click="recordAction('LRH')">LRH</Button>
        </div>
      </div>

      <!-- Fehler -->
      <div class="action-group">
        <h3>Fehler</h3>
        <div class="error-buttons">
          <div class="player-errors">
            <h4>Spieler</h4>
            <Button class="p-button-danger" @click="recordError('player', 'FN')">FNS</Button>
            <Button class="p-button-danger" @click="recordError('player', 'FP')">FPS</Button>
            <Button class="p-button-danger" @click="recordError('player', 'FT')">FTS</Button>
          </div>
          <div class="opponent-errors">
            <h4>Gegner</h4>
            <Button class="p-button-success" @click="recordError('opponent', 'FN')">FNG</Button>
            <Button class="p-button-success" @click="recordError('opponent', 'FP')">FPG</Button>
            <Button class="p-button-success" @click="recordError('opponent', 'FT')">FTG</Button>
          </div>
        </div>
      </div>
    </div>

    <!-- Legende -->
    <div class="legend">
      <h3>Legende</h3>
      <div class="legend-content">
        <div class="legend-group">
          <h4>Aufschläge:</h4>
          <p>AUSF: Aufschlag Unterschnitt Vorhand</p>
          <p>AUSR: Aufschlag Unterschnitt Rückhand</p>
          <p>AÜSF: Aufschlag Überschnitt Vorhand</p>
          <p>AÜSR: Aufschlag Überschnitt Rückhand</p>
          <p>ASF: Aufschlag Spin Vorhand</p>
          <p>ASR: Aufschlag Spin Rückhand</p>
        </div>
        <div class="legend-group">
          <h4>Rückschläge:</h4>
          <p>TVH: Topspin Vorhand</p>
          <p>TRH: Topspin Rückhand</p>
          <p>BVH: Block Vorhand</p>
          <p>BRH: Block Rückhand</p>
          <p>SVH: Schupf Vorhand</p>
          <p>SRH: Schupf Rückhand</p>
          <p>LVH: Leerer Ball Vorhand</p>
          <p>LRH: Leerer Ball Rückhand</p>
        </div>
        <div class="legend-group">
          <h4>Fehler:</h4>
          <p>FNS/FNG: Fehler Netz</p>
          <p>FPS/FPG: Fehler Platte</p>
          <p>FTS/FTG: Fehler Tisch</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import Button from 'primevue/button'
import Accordion from 'primevue/accordion'
import AccordionTab from 'primevue/accordiontab'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import { useToast } from 'primevue/usetoast'

const props = defineProps({
  player: {
    type: Object,
    required: true
  },
  opponent: {
    type: Object,
    required: true
  }
})

// Spielstand
const currentScore = ref({ player: 0, opponent: 0 })
const setScore = ref({ player: 0, opponent: 0 })
const currentSet = ref(1)
const matchHistory = ref([])
const setHistory = ref([])

// Aktueller Satz-Verlauf mit Sequenzen
const currentSetRallies = computed(() => {
  const rallies = []
  let currentRally = null

  matchHistory.value
    .filter(action => action.set === currentSet.value)
    .forEach((action, index) => {
      if (!currentRally) {
        currentRally = {
          index: rallies.length + 1,
          sequence: [],
          winner: null
        }
      }

      if (action.type === 'action') {
        currentRally.sequence.push({
          type: 'action',
          code: action.action
        })
      } else if (action.type === 'error') {
        currentRally.sequence.push({
          type: 'error',
          code: `${action.error}${action.player === 'player' ? 'S' : 'G'}`
        })
        currentRally.winner = action.player === 'player' ? 'opponent' : 'player'
        rallies.push(currentRally)
        currentRally = null
      }
    })

  if (currentRally && currentRally.sequence.length > 0) {
    rallies.push(currentRally)
  }

  return rallies
})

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
    'LRH': 'Leerer Ball Rückhand',
    'FNS': 'Fehler Netz Spieler',
    'FNG': 'Fehler Netz Gegner',
    'FPS': 'Fehler Platte Spieler',
    'FPG': 'Fehler Platte Gegner',
    'FTS': 'Fehler Tisch Spieler',
    'FTG': 'Fehler Tisch Gegner'
  }
  return actionDescriptions[action.code] || action.code
}

// Aktionen aufzeichnen
const recordAction = (action) => {
  matchHistory.value.push({
    type: 'action',
    action,
    set: currentSet.value,
    timestamp: new Date()
  })
}

// Fehler aufzeichnen und Punkt vergeben
const recordError = (player, error) => {
  matchHistory.value.push({
    type: 'error',
    player,
    error,
    set: currentSet.value,
    timestamp: new Date()
  })

  // Punkt vergeben
  if (player === 'player') {
    currentScore.value.opponent++
  } else {
    currentScore.value.player++
  }

  // Prüfen ob Satz gewonnen
  checkSetWin()
}

// Prüfen ob Satz gewonnen wurde
const checkSetWin = () => {
  const playerScore = currentScore.value.player
  const opponentScore = currentScore.value.opponent

  if (playerScore >= 11 && playerScore - opponentScore >= 2) {
    // Spieler gewinnt Satz
    setScore.value.player++
    startNewSet()
  } else if (opponentScore >= 11 && opponentScore - playerScore >= 2) {
    // Gegner gewinnt Satz
    setScore.value.opponent++
    startNewSet()
  }
}

// Neuen Satz starten
const startNewSet = () => {
  // Aktuellen Satz in der Historie speichern
  setHistory.value.push({
    set: currentSet.value,
    rallies: currentSetRallies.value,
    score: { ...currentScore.value }
  })
  
  currentScore.value = { player: 0, opponent: 0 }
  currentSet.value++
  
  // Prüfen ob Match gewonnen wurde
  if (setScore.value.player === 3 || setScore.value.opponent === 3) {
    const matchData = {
      sets: setHistory.value,
      winner: setScore.value.player === 3 ? 'player' : 'opponent',
      finalScore: { ...setScore.value }
    }
    emit('match-end', matchData)
  }
}

// Satz manuell abschließen
const finishSetForPlayer = (winner) => {
  // Aktuellen Satz in der Historie speichern
  setHistory.value.push({
    set: currentSet.value,
    rallies: currentSetRallies.value,
    score: { ...currentScore.value }
  })
  
  // Satzpunkt dem Gewinner zuweisen
  if (winner === 'player') {
    setScore.value.player++
  } else {
    setScore.value.opponent++
  }
  
  // Neuen Satz starten
  currentScore.value = { player: 0, opponent: 0 }
  currentSet.value++
  
  // Prüfen ob Match gewonnen wurde
  if (setScore.value.player === 3 || setScore.value.opponent === 3) {
    const matchData = {
      sets: setHistory.value,
      winner: setScore.value.player === 3 ? 'player' : 'opponent',
      finalScore: { ...setScore.value }
    }
    emit('match-end', matchData)
  }
}

const isMatchFinished = computed(() => {
  return setScore.value.player === 3 || setScore.value.opponent === 3
})

const matchWinner = computed(() => {
  if (!isMatchFinished.value) return null
  return setScore.value.player === 3 ? `${props.player.firstname} ${props.player.Name}` : `${props.opponent.firstname} ${props.opponent.Name}`
})

const toast = useToast()

const API_URL = 'https://trainingsplaner-strapi.onrender.com'

const saveMatch = async () => {
  try {
    const matchData = {
      data: {
        player: props.player.documentId,
        opponent: props.opponent.documentId,
        sets: setHistory.value,
        winner: setScore.value.player === 3 ? 'player' : 'opponent',
        finalScore: setScore.value,
        timestamp: new Date().toISOString(),
        matchHistory: matchHistory.value
      }
    }

    const response = await fetch(`${API_URL}/api/match-analyses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(matchData)
    })

    if (!response.ok) {
      const errorData = await response.json()
      console.error('API Error:', errorData)
      throw new Error(`Fehler beim Speichern: ${JSON.stringify(errorData)}`)
    }

    const savedData = await response.json()
    console.log('Erfolgreich gespeichert:', savedData)

    toast.add({
      severity: 'success',
      summary: 'Gespeichert',
      detail: 'Die Match-Analyse wurde erfolgreich gespeichert',
      life: 3000
    })

    emit('match-end', matchData.data)
  } catch (error) {
    console.error('Speichern fehlgeschlagen:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: `Beim Speichern ist ein Fehler aufgetreten: ${error.message}`,
      life: 3000
    })
  }
}

const emit = defineEmits(['match-end'])

// Statistiken berechnen
const playerStats = computed(() => {
  const stats = {
    errors: {
      net: 0,
      table: 0,
      out: 0
    },
    successfulActions: {},
    winningShots: {}
  }

  // Temporärer Speicher für den aktuellen Ballwechsel
  let currentRally = []

  matchHistory.value.forEach(action => {
    if (action.type === 'error' && action.player === 'player') {
      // Fehler des Spielers
      if (action.error === 'FN') stats.errors.net++
      if (action.error === 'FP') stats.errors.table++
      if (action.error === 'FT') stats.errors.out++
      currentRally = []
    } else if (action.type === 'error' && action.player === 'opponent') {
      // Fehler des Gegners = Punkt für Spieler
      // Der letzte Schlag des Spielers war erfolgreich
      if (currentRally.length > 0) {
        const lastPlayerShot = currentRally[currentRally.length - 1]
        if (!stats.winningShots[lastPlayerShot]) {
          stats.winningShots[lastPlayerShot] = 0
        }
        stats.winningShots[lastPlayerShot]++
      }
      currentRally = []
    } else if (action.type === 'action') {
      // Aktion aufzeichnen
      if (!stats.successfulActions[action.action]) {
        stats.successfulActions[action.action] = 0
      }
      stats.successfulActions[action.action]++
      currentRally.push(action.action)
    }
  })

  return stats
})

const opponentStats = computed(() => {
  const stats = {
    errors: {
      net: 0,
      table: 0,
      out: 0
    },
    successfulActions: {},
    winningShots: {}
  }

  // Temporärer Speicher für den aktuellen Ballwechsel
  let currentRally = []

  matchHistory.value.forEach(action => {
    if (action.type === 'error' && action.player === 'opponent') {
      // Fehler des Gegners
      if (action.error === 'FN') stats.errors.net++
      if (action.error === 'FP') stats.errors.table++
      if (action.error === 'FT') stats.errors.out++
      currentRally = []
    } else if (action.type === 'error' && action.player === 'player') {
      // Fehler des Spielers = Punkt für Gegner
      // Der letzte Schlag des Gegners war erfolgreich
      if (currentRally.length > 0) {
        const lastOpponentShot = currentRally[currentRally.length - 1]
        if (!stats.winningShots[lastOpponentShot]) {
          stats.winningShots[lastOpponentShot] = 0
        }
        stats.winningShots[lastOpponentShot]++
      }
      currentRally = []
    } else if (action.type === 'action') {
      // Aktion aufzeichnen
      if (!stats.successfulActions[action.action]) {
        stats.successfulActions[action.action] = 0
      }
      stats.successfulActions[action.action]++
      currentRally.push(action.action)
    }
  })

  return stats
})

const deleteRally = (rallyIndex) => {
  // Finde alle Aktionen des aktuellen Satzes
  const currentSetActions = matchHistory.value.filter(action => action.set === currentSet.value)
  
  // Gruppiere die Aktionen in Ballwechsel
  const rallies = []
  let currentRally = []
  
  currentSetActions.forEach(action => {
    currentRally.push(action)
    if (action.type === 'error') {
      rallies.push(currentRally)
      currentRally = []
    }
  })
  
  // Wenn der zu löschende Ballwechsel gefunden wurde
  if (rallies[rallyIndex - 1]) {
    const rallyToDelete = rallies[rallyIndex - 1]
    
    // Finde die Indizes der zu löschenden Aktionen in der Gesamt-Historie
    const startIndex = matchHistory.value.indexOf(rallyToDelete[0])
    const endIndex = matchHistory.value.indexOf(rallyToDelete[rallyToDelete.length - 1])
    
    if (startIndex !== -1 && endIndex !== -1) {
      // Bestimme den Gewinner des Ballwechsels anhand der letzten Aktion (Fehler)
      const lastAction = rallyToDelete[rallyToDelete.length - 1]
      const isPlayerError = lastAction.type === 'error' && lastAction.player === 'player'
      
      // Aktualisiere den Spielstand
      if (isPlayerError) {
        currentScore.value.opponent--
      } else {
        currentScore.value.player--
      }
      
      // Lösche den kompletten Ballwechsel
      matchHistory.value.splice(startIndex, endIndex - startIndex + 1)
    }
  }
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

  // Analysiere alle Ballwechsel des Satzes
  set.rallies.forEach(rally => {
    let lastAction = null
    let lastActionPlayer = null
    let isPlayerServing = (Math.floor((rally.index - 1) / 2) % 2 === 0) // Berücksichtigt 2-Aufschlag-Regel
    
    // Bei 10:10 wechselt der Aufschlag nach jedem Punkt
    if (set.score.player >= 10 && set.score.opponent >= 10) {
      isPlayerServing = ((rally.index - 1) % 2 === 0)
    }

    rally.sequence.forEach(action => {
      if (action.type === 'action') {
        // Bestimme den Spieler basierend auf der Sequenz
        if (action.code.startsWith('A')) {
          // Aufschlag muss vom korrekten Spieler kommen
          lastActionPlayer = isPlayerServing ? 'player' : 'opponent'
        } else {
          // Wechsle den Spieler nach jedem Schlag
          lastActionPlayer = lastActionPlayer === 'player' ? 'opponent' : 'player'
        }
        
        lastAction = action.code
        if (!stats.actions[action.code]) {
          stats.actions[action.code] = 0
        }
        stats.actions[action.code]++
        stats.totalActions++
      } else if (action.type === 'error') {
        const errorCode = action.code.slice(0, 2) // FN, FP, FT
        const isPlayerError = action.code.endsWith('S')
        
        if ((playerType === 'player' && isPlayerError) ||
            (playerType === 'opponent' && !isPlayerError)) {
          // Fehler des aktuellen Spielers
          stats.errors[errorCode]++
          stats.totalErrors++
        } else if (lastAction && lastActionPlayer === playerType) {
          // Wenn der letzte Schlag vom aktuellen Spieler war und der Gegner einen Fehler macht,
          // war es ein Gewinnschlag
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
    errors: stats.errors,
    successfulActions: stats.actions
  }
}

// Hilfsfunktionen für die Statistikberechnung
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
</script>

<style scoped>
.match-play-container {
  padding: 2rem;
  max-width: 1200px;
  margin: 0 auto;
}

.score-display {
  background: var(--surface-800);
  padding: 1.5rem;
  border-radius: 8px;
  margin-bottom: 2rem;
  text-align: center;
}

.current-score {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 2rem;
  font-size: 2rem;
  margin-bottom: 1rem;
}

.player-score,
.opponent-score {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.score {
  font-weight: bold;
  font-size: 2.5rem;
}

.score-divider {
  font-size: 2.5rem;
  font-weight: bold;
}

.set-score {
  font-size: 1.2rem;
  color: var(--surface-200);
}

.action-buttons {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 2rem;
  margin-bottom: 2rem;
}

.action-group {
  background: var(--surface-800);
  padding: 1.5rem;
  border-radius: 8px;
}

.button-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(80px, 1fr));
  gap: 0.5rem;
}

.error-buttons {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.player-errors,
.opponent-errors {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.legend {
  background: var(--surface-800);
  padding: 1.5rem;
  border-radius: 8px;
}

.legend-content {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 2rem;
}

.legend-group {
  h4 {
    margin-bottom: 0.5rem;
    color: var(--primary-color);
  }

  p {
    margin: 0.25rem 0;
    color: var(--surface-200);
  }
}

h3 {
  margin-bottom: 1rem;
  color: var(--surface-0);
}

h4 {
  color: var(--surface-200);
  margin-bottom: 0.5rem;
}

.p-button {
  width: 100%;
}

.rally-history {
  background: var(--surface-800);
  padding: 1.5rem;
  border-radius: 8px;
  margin-bottom: 2rem;
}

.rallies-container {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.rally-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.25rem 0.5rem;
  background: var(--surface-700);
  border-radius: 4px;
  font-size: 0.9rem;

  .delete-rally {
    padding: 0.25rem;
    width: 2rem;
    height: 2rem;
  }
}

.rally-number {
  min-width: 2rem;
  font-weight: bold;
  color: var(--surface-200);
  font-size: 0.8rem;
}

.rally-sequence {
  display: flex;
  gap: 0.25rem;
  flex-wrap: wrap;
  align-items: center;
}

.action-icon {
  padding: 0.15rem 0.3rem;
  border-radius: 3px;
  font-weight: bold;
  background: var(--surface-600);
  color: var(--surface-0);
  cursor: help;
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
  font-weight: bold;
  font-size: 0.85rem;

  &.player-point {
    color: var(--green-400);
  }
  
  &.opponent-point {
    color: var(--red-400);
  }
}

.set-history {
  margin-bottom: 1rem;
  border-bottom: 1px solid var(--surface-600);
  padding-bottom: 1rem;
}

.current-set {
  margin-top: 1rem;

  h4 {
    font-size: 0.95rem;
    margin-bottom: 0.25rem;
  }
}

.collapse-panels {
  margin-top: 1rem;
}

:deep(.p-accordion) {
  .p-accordion-header-link {
    padding: 0.5rem 1rem !important;
    font-size: 0.9rem !important;
  }

  .p-accordion-content {
    padding: 0.5rem !important;
  }

  .p-accordion-tab {
    margin-bottom: 0.25rem;
  }
}

.score-actions {
  margin-top: 1rem;
  display: flex;
  justify-content: center;
  gap: 1rem;
}

.score-actions .p-button {
  width: auto;
}

.match-result {
  margin-top: 1rem;
  text-align: center;
  color: var(--surface-0);

  h3 {
    color: var(--primary-color);
    margin-bottom: 0.5rem;
  }

  .final-score {
    font-size: 1.2rem;
    font-weight: bold;
    margin-top: 0.5rem;
  }
}

.match-analysis {
  margin-top: 2rem;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2rem;
  text-align: left;
  background: var(--surface-700);
  padding: 1.5rem;
  border-radius: 8px;
}

.analysis-section {
  h4 {
    color: var(--primary-color);
    margin-bottom: 1rem;
    text-align: center;
  }
}

.analysis-stats {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.stat-group {
  h5 {
    color: var(--surface-200);
    margin-bottom: 0.5rem;
    font-size: 0.9rem;
  }

  ul {
    list-style: none;
    padding: 0;
    margin: 0;

    li {
      margin: 0.25rem 0;
      font-size: 0.9rem;
      color: var(--surface-0);
    }
  }
}

.set-analysis {
  margin-bottom: 1rem;
  padding: 1rem;
  background: var(--surface-700);
  border-radius: 6px;

  h5 {
    color: var(--primary-color);
    margin-bottom: 0.75rem;
    font-size: 1rem;
  }

  .analysis-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1.5rem;
  }

  .analysis-player,
  .analysis-opponent {
    h6 {
      color: var(--surface-0);
      margin-bottom: 0.5rem;
      font-size: 0.9rem;
    }

    ul {
      list-style: none;
      padding: 0;
      margin: 0;

      li {
        color: var(--surface-200);
        font-size: 0.85rem;
        margin-bottom: 0.25rem;
      }
    }
  }
}

@media (max-width: 768px) {
  .match-analysis {
    grid-template-columns: 1fr;
  }

  .analysis-grid {
    grid-template-columns: 1fr !important;
    gap: 1rem !important;
  }
}
</style> 