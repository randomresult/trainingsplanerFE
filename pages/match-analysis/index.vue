<template>
  <div class="match-analysis-page">
    <Toast position="top-right" />
    
    <!-- Header Bereich -->
    <div class="header-section">
      <h1>Match-Analysen</h1>
      <Button 
        label="Neue Match-Analyse" 
        icon="pi pi-plus"
        @click="router.push('/match-analysis/new')"
        class="p-button-primary"
      />
    </div>

    <!-- Match Liste -->
    <DataTable 
      :value="matches" 
      :loading="loading"
      v-model:filters="filters"
      filterDisplay="menu"
      :paginator="true" 
      :rows="10"
      stripedRows
      class="match-table"
    >
      <Column 
        field="timestamp" 
        header="Datum" 
        sortable
        :showFilterMenu="false"
      >
        <template #body="{ data }">
          {{ data.timestamp ? new Date(data.timestamp).toLocaleString('de-DE', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          }) : '-' }}
        </template>
      </Column>

      <Column 
        field="player.Name" 
        header="Spieler" 
        sortable
        :showFilterMenu="false"
      >
        <template #body="{ data }">
          {{ data.player?.firstname && data.player?.Name ? 
             `${data.player.firstname} ${data.player.Name}`.trim() : '-' }}
        </template>
      </Column>

      <Column 
        field="opponent.Name" 
        header="Gegner" 
        sortable
        :showFilterMenu="false"
      >
        <template #body="{ data }">
          {{ data.opponent?.Name ? 
             `${data.opponent.Name}${data.opponent.club ? ` (${data.opponent.club})` : ''}` : '-' }}
        </template>
      </Column>

      <Column 
        field="finalScore" 
        header="Ergebnis" 
        :showFilterMenu="false"
      >
        <template #body="{ data }">
          {{ data.finalScore?.player !== undefined && data.finalScore?.opponent !== undefined ? 
             `${data.finalScore.player}:${data.finalScore.opponent}` : '-' }}
        </template>
      </Column>

      <Column 
        field="winner" 
        header="Gewinner" 
        sortable
        :showFilterMenu="false"
      >
        <template #body="{ data }">
          <Tag :severity="data.winner === 'player' ? 'success' : 'danger'">
            {{ data.winner === 'player' 
               ? (data.player?.firstname && data.player?.Name ? 
                  `${data.player.firstname} ${data.player.Name}`.trim() : '-')
               : (data.opponent?.firstname && data.opponent?.Name ? 
                  `${data.opponent.firstname} ${data.opponent.Name}`.trim() : '-') }}
          </Tag>
        </template>
      </Column>

      <Column 
        header="Aktionen"
        :exportable="false"
        style="min-width:8rem"
      >
        <template #body="{ data }">
          <Button
            icon="pi pi-eye"
            class="p-button-rounded p-button-text"
            @click="viewMatch(data)"
            tooltip="Details anzeigen"
          />
        </template>
      </Column>
    </DataTable>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import Tag from 'primevue/tag'
import { FilterMatchMode } from 'primevue/api'

const router = useRouter()
const toast = useToast()
const API_URL = 'https://trainingsplaner-strapi.onrender.com'

const matches = ref([])
const loading = ref(true)
const filters = ref({
  global: { value: null, matchMode: FilterMatchMode.CONTAINS }
})

// Matches laden
const loadMatches = async () => {
  try {
    const response = await fetch(`${API_URL}/api/match-analyses?populate=*`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    })
    if (!response.ok) throw new Error('Fehler beim Laden der Matches')
    
    const data = await response.json()
    console.log('Rohe API-Antwort:', JSON.stringify(data, null, 2))
    
    if (!data.data || !Array.isArray(data.data)) {
      console.error('Keine gültigen Daten von der API erhalten')
      matches.value = []
      return
    }

    matches.value = data.data.map(match => {
      if (!match) return null
      
      return {
        id: match.id,
        documentId: match.documentId,
        timestamp: match.timestamp,
        finalScore: match.finalScore,
        winner: match.winner,
        player: {
          firstname: match.player?.firstname || '',
          Name: match.player?.Name || ''
        },
        opponent: {
          Name: match.opponent?.Name || '',
          firstname: match.opponent?.firstname || '',
          club: match.opponent?.club || ''
        }
      }
    }).filter(match => match !== null)
    
    console.log('Verarbeitete Matches:', matches.value)
  } catch (error) {
    console.error('Fehler beim Laden:', error)
    matches.value = []
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Die Match-Analysen konnten nicht geladen werden',
      life: 3000
    })
  } finally {
    loading.value = false
  }
}

// Match Details anzeigen
const viewMatch = (match) => {
  router.push(`/match-analysis/${match.documentId}`)
}

onMounted(() => {
  loadMatches()
})
</script>

<style scoped>
.match-analysis-page {
  padding: 2rem;
  max-width: 1200px;
  margin: 0 auto;
}

.header-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

h1 {
  color: var(--primary-color);
  font-size: 2rem;
  margin: 0;
}

.match-table {
  background: var(--surface-800);
  border-radius: 8px;
}

:deep(.p-datatable) {
  .p-datatable-header {
    background: var(--surface-800);
    border: none;
  }

  .p-datatable-thead > tr > th {
    background: var(--surface-700);
    color: var(--surface-0);
    border: none;
  }

  .p-datatable-tbody > tr {
    background: var(--surface-800);
    color: var(--surface-0);
    
    &:nth-child(even) {
      background: var(--surface-700);
    }
    
    > td {
      border: none;
    }
  }
}

@media (max-width: 768px) {
  .match-analysis-page {
    padding: 1rem;
  }

  .header-section {
    flex-direction: column;
    gap: 1rem;
    align-items: stretch;
    text-align: center;
  }
}
</style> 