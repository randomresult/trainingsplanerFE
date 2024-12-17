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
import { api } from '~/services/api'

const router = useRouter()
const toast = useToast()
const matches = ref([])
const loading = ref(true)
const filters = ref({
  global: { value: null, matchMode: FilterMatchMode.CONTAINS }
})

const loadMatches = async () => {
  try {
    const response = await api.get('/match-analyses?populate[player][populate]=*&populate[opponent][populate]=*')
    console.log('Match-Analyse Antwort:', response)
    
    if (response.data) {
      matches.value = response.data.map(match => ({
        id: match.id,
        documentId: match.documentId,
        timestamp: match.timestamp,
        finalScore: match.finalScore,
        winner: match.winner,
        player: {
          id: match.player?.id,
          firstname: match.player?.firstname || '',
          Name: match.player?.Name || '',
          documentId: match.player?.documentId
        },
        opponent: {
          id: match.opponent?.id,
          Name: match.opponent?.Name || '',
          firstname: match.opponent?.firstname || '',
          club: match.opponent?.club || '',
          documentId: match.opponent?.documentId
        }
      }))
    }
  } catch (error) {
    console.error('Error loading matches:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Fehler beim Laden der Match-Analysen',
      life: 3000
    })
  } finally {
    loading.value = false
  }
}

const deleteMatch = async (documentId) => {
  try {
    await api.delete(`/match-analyses/${documentId}`)
    await loadMatches()
    toast.add({
      severity: 'success',
      summary: 'Erfolg',
      detail: 'Match-Analyse erfolgreich gelöscht',
      life: 3000
    })
  } catch (error) {
    console.error('Error deleting match:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Fehler beim Löschen der Match-Analyse',
      life: 3000
    })
  }
}

const viewMatch = (match) => {
  router.push(`/match-analysis/details/${match.documentId}`)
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