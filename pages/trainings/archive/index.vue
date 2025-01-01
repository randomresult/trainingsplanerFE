<template>
  <div class="page-container">
    <div class="page-header">
      <h1 class="page-title">Trainingsarchiv</h1>
      <Button
        icon="pi pi-arrow-left"
        label="Zurück"
        class="p-button-secondary"
        @click="navigateBack"
      />
    </div>

    <div v-if="pending" class="flex flex-col items-center gap-md p-xl">
      <ProgressSpinner />
      <span>Lädt Trainings...</span>
    </div>

    <div v-else-if="error" class="flex flex-col items-center gap-md p-xl text-danger">
      <i class="pi pi-exclamation-triangle text-xl"></i>
      <span>Fehler beim Laden der Trainings: {{ error }}</span>
    </div>

    <div v-else class="archive-container">
      <DataTable
        :value="sortedTrainings"
        :paginator="true"
        :rows="15"
        :rowsPerPageOptions="[15, 30, 50]"
        stripedRows
        class="archive-table"
      >
        <Column field="Date" header="Datum" :sortable="true">
          <template #body="{ data }">
            {{ formatDate(data.Date) }}
          </template>
        </Column>
        <Column field="Name" header="Name" :sortable="true" />
        <Column field="training_status" header="Status" :sortable="true">
          <template #body="{ data }">
            <Tag :value="getStatusText(data.training_status)" 
                 :severity="getStatusSeverity(data.training_status)" />
          </template>
        </Column>
        <Column field="exercises" header="Übungen">
          <template #body="{ data }">
            {{ data.exercises?.length || 0 }}
          </template>
        </Column>
        <Column header="Aktionen" style="width: 150px">
          <template #body="{ data }">
            <div class="flex gap-2">
              <Button
                icon="pi pi-list"
                class="p-button-primary p-button-sm"
                aria-label="Training Details"
                @click="navigateToDetails(data.documentId)"
              />
              <Button
                icon="pi pi-copy"
                class="p-button-secondary p-button-sm"
                aria-label="Als Vorlage verwenden"
                @click="useAsTemplate(data.documentId)"
              />
            </div>
          </template>
        </Column>
      </DataTable>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import ProgressSpinner from 'primevue/progressspinner'
import Tag from 'primevue/tag'
import { useToast } from 'primevue/usetoast'
import { api } from '~/services/api'

definePageMeta({
  layout: 'default'
})

const toast = useToast()
const trainings = ref([])
const pending = ref(true)
const error = ref(null)

const sortedTrainings = computed(() => {
  if (!trainings.value?.length) return []
  return [...trainings.value].sort((a, b) => {
    const dateA = new Date(a.Date || 0)
    const dateB = new Date(b.Date || 0)
    return dateB - dateA
  })
})

const loadTrainings = async () => {
  try {
    const response = await api.get('/trainings', {
      params: {
        'populate': '*',
        'sort[0]': 'Date:desc'
      }
    })
    console.log('Geladene Trainings:', response)
    
    // Strapi v5 Antwortstruktur
    if (response?.data?.data) {
      trainings.value = response.data.data.map(item => ({
        ...item.attributes,
        id: item.id,
        documentId: item.attributes.documentId,
        exercises: item.attributes.exercises?.data?.map(exercise => ({
          ...exercise.attributes,
          id: exercise.id
        })) || []
      }))
      console.log('Verarbeitete Trainings:', trainings.value)
    } else {
      error.value = 'Keine Trainingsdaten verfügbar'
    }
  } catch (error) {
    console.error('Error loading trainings:', error)
    error.value = 'Fehler beim Laden der Trainings'
  } finally {
    pending.value = false
  }
}

const formatDate = (dateString) => {
  if (!dateString) return '-'
  return new Date(dateString).toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

const getStatusText = (status) => {
  switch (status) {
    case 'completed':
      return 'Abgeschlossen'
    case 'in_progress':
      return 'In Bearbeitung'
    case 'draft':
      return 'Entwurf'
    default:
      return 'Nicht gesetzt'
  }
}

const getStatusSeverity = (status) => {
  switch (status) {
    case 'completed':
      return 'success'
    case 'in_progress':
      return 'info'
    case 'draft':
      return 'warning'
    default:
      return 'secondary'
  }
}

const navigateToDetails = (documentId) => {
  navigateTo(`/trainings/details/${documentId}`)
}

const useAsTemplate = (documentId) => {
  navigateTo(`/trainings/create?template=${documentId}`)
}

const navigateBack = () => {
  navigateTo('/trainings')
}

onMounted(() => {
  loadTrainings()
})
</script>

<style scoped>
.page-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1.5rem;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

.page-title {
  color: var(--primary-color);
  font-size: 1.75rem;
  font-weight: 600;
  margin: 0;
}

.archive-container {
  background: var(--surface-card);
  border-radius: var(--border-radius);
  padding: 1.5rem;
}

:deep(.archive-table) {
  background: transparent;
}

:deep(.p-datatable-header) {
  background: transparent;
  border: none;
}

:deep(.p-datatable-thead > tr > th) {
  background: var(--surface-section);
  border-width: 0 0 1px 0;
  padding: 1rem;
  font-weight: 600;
}

:deep(.p-datatable-tbody > tr) {
  background: transparent;
  border-width: 0 0 1px 0;
}

:deep(.p-datatable-tbody > tr > td) {
  padding: 1rem;
  border-width: 0 0 1px 0;
}

:deep(.p-paginator) {
  background: transparent;
  border: none;
  padding: 1rem 0 0 0;
}
</style> 