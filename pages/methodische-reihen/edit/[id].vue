<template>
  <div class="page-container">
    <Toast position="top-right" />
    
    <div class="header-section">
      <h1 class="page-title">Methodische Reihe bearbeiten</h1>
      <div class="button-group">
        <NuxtLink :to="'/methodische-reihen/details/' + route.params.id">
          <Button 
            label="Zurück zu Details" 
            icon="pi pi-arrow-left" 
            class="p-button-secondary"
          />
        </NuxtLink>
      </div>
    </div>

    <div class="content-grid">
      <!-- Hauptformular -->
      <Card class="main-form">
        <template #title>
          Grunddaten
        </template>
        <template #content>
          <div class="form-grid">
            <div class="field">
              <label for="name" class="required">Name</label>
              <InputText 
                id="name" 
                v-model="formData.name" 
                aria-describedby="name-error"
              />
            </div>

            <div class="field">
              <label for="category" class="required">Kategorie</label>
              <Dropdown
                id="category"
                v-model="formData.category"
                :options="categories"
                placeholder="Kategorie wählen"
                aria-describedby="category-error"
              />
            </div>

            <div class="field col-span-2">
              <label for="goal">Ziel</label>
              <Textarea 
                id="goal" 
                v-model="formData.goal" 
                rows="3" 
                autoResize 
              />
            </div>

            <div class="field col-span-2">
              <label for="description">Beschreibung</label>
              <ClientOnly>
                <RichTextEditor 
                  id="description"
                  v-model="formData.description" 
                />
              </ClientOnly>
            </div>
          </div>
        </template>
      </Card>

      <!-- Übungsauswahl -->
      <Card class="exercises-section">
        <template #title>
          Übungen
        </template>
        <template #content>
          <div class="exercises-container">
            <div class="exercises-header">
              <span class="exercises-count">{{ selectedExercises.length }} Übungen ausgewählt</span>
              <Button 
                label="Übung hinzufügen" 
                icon="pi pi-plus" 
                class="p-button-sm"
                @click="openExerciseDialog"
              />
            </div>

            <OrderList 
              v-model="selectedExercises" 
              listStyle="height:auto" 
              :pt="{
                list: { class: 'exercise-list' }
              }"
            >
              <template #item="slotProps">
                <div class="exercise-item">
                  <div class="exercise-info">
                    <span class="exercise-name">{{ slotProps.item.name }}</span>
                    <span class="exercise-type">{{ slotProps.item.type }}</span>
                  </div>
                  <Button
                    icon="pi pi-trash"
                    class="p-button-rounded p-button-danger p-button-sm"
                    @click.prevent="removeExercise(slotProps.item)"
                  />
                </div>
              </template>
            </OrderList>
          </div>
        </template>
      </Card>

      <!-- Aktionen -->
      <div class="actions-section">
        <Button 
          label="Speichern" 
          icon="pi pi-save" 
          @click="updateMethodicalSeries"
          :loading="isSaving"
        />
      </div>
    </div>

    <!-- Übungsauswahl Dialog -->
    <Dialog 
      v-model:visible="showExerciseDialog" 
      modal 
      header="Übung auswählen"
      :style="{ width: '80vw' }"
    >
      <DataTable
        v-model:selection="selectedExercisesInDialog"
        :value="availableExercises"
        :loading="isLoadingExercises"
        selectionMode="multiple"
        dataKey="id"
        :filters="exerciseFilters"
        filterDisplay="menu"
        :globalFilterFields="['name', 'type']"
        class="exercise-table"
      >
        <template #header>
          <div class="flex justify-content-end">
            <span class="p-input-icon-left">
              <i class="pi pi-search" />
              <InputText 
                v-model="exerciseFilters['global'].value" 
                placeholder="Übungen suchen..." 
              />
            </span>
          </div>
        </template>

        <Column selectionMode="multiple" headerStyle="width: 3rem"></Column>
        <Column field="name" header="Name" sortable>
          <template #body="{ data }">
            {{ data.name || 'Unbenannt' }}
          </template>
        </Column>
        <Column field="minutes" header="Dauer" sortable>
          <template #body="{ data }">
            {{ data.minutes }} Min
          </template>
        </Column>
      </DataTable>

      <template #footer>
        <Button 
          label="Übungen hinzufügen" 
          icon="pi pi-check" 
          @click="addSelectedExercises"
          :disabled="!selectedExercisesInDialog.length"
        />
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Card from 'primevue/card'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Dropdown from 'primevue/dropdown'
import Textarea from 'primevue/textarea'
import OrderList from 'primevue/orderlist'
import Dialog from 'primevue/dialog'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import { FilterMatchMode } from 'primevue/api'
import { useToast } from 'primevue/usetoast'
import { useAuthStore } from '~/stores/auth'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()
const API_URL = 'https://trainingsplaner-strapi.onrender.com'

// Form Data
const formData = ref({
  name: '',
  category: null,
  goal: '',
  description: ''
})

const categories = [
  'Technik',
  'Taktik',
  'Kondition',
  'Mental'
]

const isSaving = ref(false)

// Exercises Management
const selectedExercises = ref([])
const availableExercises = ref([])
const isLoadingExercises = ref(false)
const showExerciseDialog = ref(false)
const selectedExercisesInDialog = ref([])
const exerciseFilters = ref({
  global: { value: null, matchMode: FilterMatchMode.CONTAINS }
})

// Neue Funktion zum Öffnen des Dialogs mit vorselektierten Übungen
const openExerciseDialog = () => {
  selectedExercisesInDialog.value = [...selectedExercises.value]
  showExerciseDialog.value = true
}

const fetchExercises = async () => {
  isLoadingExercises.value = true
  try {
    const response = await fetch(
      `${API_URL}/api/exercises?populate=*`,
      {
        headers: {
          'Authorization': `Bearer ${authStore.token}`,
          'Content-Type': 'application/json'
        }
      }
    )

    if (!response.ok) {
      throw new Error('Fehler beim Laden der Übungen')
    }

    const result = await response.json()
    console.log('API Response:', result)

    availableExercises.value = result.data.map(item => ({
      id: item.id,
      documentId: item.documentId,
      name: item.Name,
      type: item.Type,
      minutes: item.Minutes
    }))
    
    console.log('Processed exercises:', availableExercises.value)
  } catch (error) {
    console.error('Error fetching exercises:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: error.message,
      life: 3000
    })
  } finally {
    isLoadingExercises.value = false
  }
}

const fetchMethodicalSeries = async () => {
  try {
    const response = await fetch(
      `${API_URL}/api/methodische-reihen?filters[documentId][$eq]=${route.params.id}&populate=*`,
      {
        headers: {
          'Authorization': `Bearer ${authStore.token}`,
          'Content-Type': 'application/json'
        }
      }
    )

    if (!response.ok) {
      throw new Error('Fehler beim Laden der methodischen Reihe')
    }

    const result = await response.json()
    console.log('API Response:', result)

    if (!result.data || result.data.length === 0) {
      throw new Error('Methodische Reihe nicht gefunden')
    }

    const item = result.data[0]
    
    // Formular-Daten setzen
    formData.value = {
      name: item.name,
      category: item.category,
      goal: item.goal,
      description: item.description
    }

    // Übungen setzen
    selectedExercises.value = item.exercises?.map(exercise => ({
      id: exercise.id,
      documentId: exercise.documentId,
      name: exercise.Name,
      type: exercise.Type,
      minutes: exercise.Minutes
    })) || []

  } catch (error) {
    console.error('Error fetching methodical series:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: error.message,
      life: 3000
    })
  }
}

const addSelectedExercises = () => {
  selectedExercises.value = [
    ...selectedExercises.value,
    ...selectedExercisesInDialog.value.filter(
      exercise => !selectedExercises.value.find(e => e.id === exercise.id)
    )
  ]
  selectedExercisesInDialog.value = []
  showExerciseDialog.value = false
}

const removeExercise = (exerciseToRemove) => {
  selectedExercises.value = selectedExercises.value.filter(
    exercise => exercise.id !== exerciseToRemove.id
  )
  // Nach dem Löschen einer Übung setzen wir den Query-Parameter
  router.replace({
    query: { ...route.query, exerciseRemoved: 'true' }
  })
}

const validateForm = () => {
  const errors = []
  if (!formData.value.name) {
    errors.push('Name ist erforderlich')
  }
  if (!formData.value.category) {
    errors.push('Kategorie ist erforderlich')
  }
  return errors
}

const updateMethodicalSeries = async () => {
  const errors = validateForm()
  if (errors.length > 0) {
    errors.forEach(error => {
      toast.add({
        severity: 'error',
        summary: 'Validierungsfehler',
        detail: error,
        life: 3000
      })
    })
    return
  }

  isSaving.value = true
  try {
    const payload = {
      data: {
        name: formData.value.name,
        category: formData.value.category,
        goal: formData.value.goal,
        description: formData.value.description,
        exercises: selectedExercises.value.map(exercise => exercise.id)
      }
    }

    console.log('Sending payload:', payload)

    const response = await fetch(
      `${API_URL}/api/methodische-reihen/${route.params.id}`,
      {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${authStore.token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      }
    )

    if (!response.ok) {
      const errorData = await response.json().catch(() => null)
      console.error('API Error Response:', errorData)
      throw new Error(errorData?.error?.message || `HTTP Error: ${response.status} ${response.statusText}`)
    }

    const result = await response.json()
    console.log('Save Response:', result)

    toast.add({
      severity: 'success',
      summary: 'Erfolg',
      detail: 'Methodische Reihe wurde aktualisiert',
      life: 3000
    })

    router.push(`/methodische-reihen/details/${route.params.id}`)
  } catch (error) {
    console.error('Error updating methodical series:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: error.message,
      life: 3000
    })
  } finally {
    isSaving.value = false
  }
}

// Initial Load
onMounted(() => {
  fetchMethodicalSeries()
  fetchExercises()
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

.content-grid {
  display: grid;
  gap: 2rem;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1.5rem;
}

.col-span-2 {
  grid-column: span 2;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.required::after {
  content: "*";
  color: var(--red-500);
  margin-left: 0.25rem;
}

.exercises-container {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.exercises-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.exercises-count {
  color: var(--text-color-secondary);
}

.exercise-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem;
}

.exercise-info {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.exercise-name {
  font-weight: 600;
}

.exercise-type {
  font-size: 0.875rem;
  color: var(--text-color-secondary);
}

.actions-section {
  display: flex;
  justify-content: flex-end;
  padding-top: 1rem;
}

:deep(.exercise-list) {
  border: 1px solid var(--surface-border);
  border-radius: var(--border-radius);
  background: var(--surface-ground);
}

@media (max-width: 768px) {
  .header-section {
    flex-direction: column;
    gap: 1rem;
    align-items: flex-start;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }

  .col-span-2 {
    grid-column: auto;
  }

  .button-group {
    width: 100%;
  }

  .button-group .p-button {
    width: 100%;
  }
}
</style> 