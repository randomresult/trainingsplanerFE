<template>
  <div class="page-container">
    <Toast position="top-right" />
    
    <div class="header-section">
      <h1 class="page-title">Methodische Reihen</h1>
      <div class="button-group">
        <NuxtLink to="/methodische-reihen/create">
          <Button 
            label="Neue Reihe erstellen" 
            icon="pi pi-plus" 
            class="p-button-primary"
          />
        </NuxtLink>
      </div>
    </div>

    <DataTable
      v-model:filters="filters"
      :value="methodicalSeries"
      :loading="isLoading"
      paginator
      :rows="10"
      :rowsPerPageOptions="[10, 20, 50]"
      filterDisplay="menu"
      :globalFilterFields="['name', 'category']"
      dataKey="id"
      class="p-datatable-lg"
    >
      <template #header>
        <div class="flex justify-content-end">
          <span class="p-input-icon-left">
            <i class="pi pi-search" />
            <InputText v-model="filters['global'].value" placeholder="Suchen..." />
          </span>
        </div>
      </template>

      <Column field="name" header="Name" sortable>
        <template #body="{ data }">
          <NuxtLink 
            :to="'/methodische-reihen/details/' + data.documentId"
            class="text-primary hover:text-primary-600"
          >
            {{ data.name }}
          </NuxtLink>
        </template>
      </Column>
      
      <Column field="category" header="Kategorie" sortable>
        <template #body="{ data }">
          <Tag :value="data.category" :severity="getCategorySeverity(data.category)" />
        </template>
      </Column>

      <Column field="exercises" header="Übungen">
        <template #body="{ data }">
          <span>{{ data.exercises?.length || 0 }} Übungen</span>
        </template>
      </Column>

      <Column field="playerProgresses" header="Zugewiesen">
        <template #body="{ data }">
          <span>{{ data.playerProgresses?.length || 0 }} Spieler</span>
        </template>
      </Column>

      <Column :exportable="false" style="min-width: 8rem">
        <template #body="{ data }">
          <div class="flex gap-2 justify-content-end">
            <Button 
              icon="pi pi-pencil" 
              class="p-button-rounded p-button-secondary p-button-sm" 
              @click="navigateToEdit(data.documentId)"
            />
            <Button 
              icon="pi pi-eye" 
              class="p-button-rounded p-button-info p-button-sm" 
              @click="navigateToDetails(data.documentId)"
            />
          </div>
        </template>
      </Column>
    </DataTable>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { FilterMatchMode } from 'primevue/api'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Tag from 'primevue/tag'
import { useToast } from 'primevue/usetoast'
import { useAuthStore } from '~/stores/auth'

const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()
const API_URL = 'https://trainingsplaner-strapi.onrender.com'

const methodicalSeries = ref([])
const isLoading = ref(true)
const filters = ref({
  global: { value: null, matchMode: FilterMatchMode.CONTAINS }
})

const getCategorySeverity = (category) => {
  const severityMap = {
    'Technik': 'success',
    'Taktik': 'info',
    'Kondition': 'warning',
    'Mental': 'help'
  }
  return severityMap[category] || 'info'
}

const navigateToEdit = (documentId) => {
  router.push(`/methodische-reihen/edit/${documentId}`)
}

const navigateToDetails = (documentId) => {
  router.push(`/methodische-reihen/details/${documentId}`)
}

const fetchMethodicalSeries = async () => {
  isLoading.value = true
  try {
    const response = await fetch(
      `${API_URL}/api/methodische-reihen?populate[exercises][populate]=*&populate[playerProgresses][populate]=*`,
      {
        headers: {
          'Authorization': `Bearer ${authStore.token}`,
          'Content-Type': 'application/json'
        }
      }
    )

    if (!response.ok) {
      throw new Error('Fehler beim Laden der methodischen Reihen')
    }

    const result = await response.json()
    console.log('API Response:', result)
    
    methodicalSeries.value = result.data.map(item => {
      if (!item || (!item.attributes && !item.name)) {
        console.warn('Ungültige Datenstruktur für Item:', item)
        return null
      }

      // Wenn die Daten direkt im Item-Objekt sind
      if (item.name) {
        return {
          id: item.id,
          documentId: item.documentId,
          name: item.name || 'Unbenannt',
          category: item.category || 'Sonstige',
          exercises: item.exercises || [],
          playerProgresses: item.playerProgresses || [],
          goal: item.goal || '',
          description: item.description || ''
        }
      }

      // Fallback für die Struktur mit attributes
      const attributes = item.attributes || {}
      return {
        id: item.id,
        documentId: attributes.documentId,
        name: attributes.name || 'Unbenannt',
        category: attributes.category || 'Sonstige',
        exercises: attributes.exercises?.data || [],
        playerProgresses: attributes.playerProgresses?.data || [],
        goal: attributes.goal || '',
        description: attributes.description || ''
      }
    }).filter(item => item !== null)

    console.log('Processed series:', methodicalSeries.value)
  } catch (error) {
    console.error('Error fetching methodical series:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: error.message,
      life: 3000
    })
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  fetchMethodicalSeries()
})
</script>

<style scoped>
.page-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem 1.5rem;
}

.header-section {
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

.button-group {
  display: flex;
  gap: 1rem;
}

:deep(.p-datatable) {
  background: var(--surface-card);
  border-radius: 8px;
  box-shadow: var(--card-shadow);
}

:deep(.p-datatable .p-datatable-header) {
  background: var(--surface-section);
  border-top-right-radius: 8px;
  border-top-left-radius: 8px;
}

@media (max-width: 768px) {
  .header-section {
    flex-direction: column;
    gap: 1rem;
    align-items: flex-start;
  }

  .button-group {
    width: 100%;
  }

  .button-group .p-button {
    width: 100%;
  }
}
</style> 