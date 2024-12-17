<template>
  <div class="match-analysis-details">
    <Toast />
    
    <!-- Loading State -->
    <div v-if="loading" class="loading-state">
      <ProgressSpinner />
      <span>Lade Match-Analyse...</span>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="error-state">
      <i class="pi pi-exclamation-triangle" />
      <span>{{ error }}</span>
    </div>

    <!-- Content -->
    <div v-else-if="match" class="content">
      <div class="header">
        <h1>Match Details</h1>
        <div class="actions">
          <Button
            icon="pi pi-arrow-left"
            label="Zurück"
            class="p-button-secondary"
            @click="router.push('/match-analysis')"
          />
        </div>
      </div>

      <div class="match-info">
        <Card>
          <template #title>
            Grundinformationen
          </template>
          <template #content>
            <div class="info-grid">
              <div class="info-item">
                <label>Datum:</label>
                <span>{{ formatDate(match.timestamp) }}</span>
              </div>
              <div class="info-item">
                <label>Spieler:</label>
                <span>{{ match.player?.firstname }} {{ match.player?.Name }}</span>
              </div>
              <div class="info-item">
                <label>Gegner:</label>
                <span>{{ match.opponent?.Name }} {{ match.opponent?.club ? `(${match.opponent.club})` : '' }}</span>
              </div>
              <div class="info-item">
                <label>Ergebnis:</label>
                <span>{{ match.finalScore?.player }}:{{ match.finalScore?.opponent }}</span>
              </div>
              <div class="info-item">
                <label>Gewinner:</label>
                <Tag :severity="match.winner === 'player' ? 'success' : 'danger'">
                  {{ match.winner === 'player' ? 
                     `${match.player?.firstname} ${match.player?.Name}` : 
                     `${match.opponent?.Name}` }}
                </Tag>
              </div>
            </div>
          </template>
        </Card>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import Card from 'primevue/card'
import Button from 'primevue/button'
import Tag from 'primevue/tag'
import ProgressSpinner from 'primevue/progressspinner'
import { api } from '~/services/api'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const match = ref(null)
const loading = ref(true)
const error = ref(null)

const loadMatch = async () => {
  try {
    const { documentId } = route.params
    const response = await api.get(`/match-analyses/${documentId}?populate[player][populate]=*&populate[opponent][populate]=*`)
    console.log('Match Details Response:', response)
    
    if (response.data) {
      match.value = {
        ...response.data,
        player: response.data.player || {},
        opponent: response.data.opponent || {}
      }
    } else {
      throw new Error('Match nicht gefunden')
    }
  } catch (err) {
    console.error('Error loading match:', err)
    error.value = 'Fehler beim Laden der Match-Analyse'
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Match-Analyse konnte nicht geladen werden',
      life: 3000
    })
  } finally {
    loading.value = false
  }
}

const formatDate = (dateString) => {
  if (!dateString) return '-'
  return new Date(dateString).toLocaleString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

onMounted(() => {
  loadMatch()
})
</script>

<style scoped>
.match-analysis-details {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

.header h1 {
  margin: 0;
  color: var(--primary-color);
}

.loading-state,
.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 2rem;
  text-align: center;
}

.error-state {
  color: var(--red-500);
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1.5rem;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.info-item label {
  font-weight: 600;
  color: var(--text-color-secondary);
}

@media (max-width: 768px) {
  .match-analysis-details {
    padding: 1rem;
  }

  .header {
    flex-direction: column;
    gap: 1rem;
    text-align: center;
  }

  .info-grid {
    grid-template-columns: 1fr;
  }
}
</style> 