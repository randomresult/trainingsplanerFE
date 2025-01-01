<template>
  <div class="page-container">
    <ConfirmDialog />
    
    <div class="page-header">
      <h1 class="page-title">
        Übungen {{ filteredExercises?.length ? `(${filteredExercises.length})` : '' }}
      </h1>
      <Button
        icon="pi pi-plus"
        class="p-button-rounded p-button-primary"
        @click="navigateToCreate"
        aria-label="Übung erstellen"
      />
    </div>

    <div class="search-container">
      <span class="p-input-icon-left w-full">
        <i class="pi pi-search" />
        <InputText
          v-model="searchQuery"
          placeholder="Übungen durchsuchen..."
          class="w-full"
        />
      </span>
    </div>

    <Panel header="Filter" :toggleable="true" :collapsed="true" class="mb-lg">
      <FilterSection
        @filter-change="handleFilterChange"
      />
    </Panel>

    <div v-if="pending" class="flex flex-col items-center gap-md p-xl">
      <ProgressSpinner />
      <span>Lädt Übungen...</span>
    </div>

    <div v-else-if="error" class="flex flex-col items-center gap-md p-xl text-danger">
      <i class="pi pi-exclamation-triangle text-xl"></i>
      <span>Fehler beim Laden der Übungen: {{ error }}</span>
    </div>

    <div v-else-if="filteredExercises?.length" class="card">
      <DataTable
        :value="filteredExercises"
        :loading="pending"
        stripedRows
        showGridlines
        :paginator="true"
        :rows="1000"
        :rowsPerPageOptions="[25,50,100,1000]"
        tableStyle="min-width: 50rem"
      >
        <Column header="Info" style="width: 5%">
          <template #body="{ data }">
            <i class="pi pi-info-circle cursor-pointer"
               @click.stop="showDescription(data)"
               v-tooltip.top="'Beschreibung anzeigen'"
            />
          </template>
        </Column>

        <Column field="Name" header="Name" sortable style="width: 25%">
          <template #body="{ data }">
            <div class="flex items-center gap-sm">
              <span class="font-bold">{{ data.Name }}</span>
            </div>
          </template>
        </Column>

        <Column field="Minutes" header="Dauer" sortable style="width: 10%">
          <template #body="{ data }">
            <Tag :value="`${data.Minutes} Min`" severity="info" />
          </template>
        </Column>

        <Column field="categories" header="Kategorien" style="width: 20%">
          <template #body="{ data }">
            <div class="flex flex-wrap gap-xs">
              <Tag v-for="cat in data.categories"
                   :key="cat.id"
                   :value="cat.Name"
                   severity="secondary"
              />
            </div>
          </template>
        </Column>

        <Column field="focusareas" header="Schwerpunkte" style="width: 20%">
          <template #body="{ data }">
            <div class="flex flex-wrap gap-xs">
              <Tag v-for="focus in data.focusareas"
                   :key="focus.id"
                   :value="focus.Name"
                   severity="warning"
              />
            </div>
          </template>
        </Column>

        <Column header="Aktionen" style="width: 25%">
          <template #body="{ data }">
            <div class="flex gap-sm">
              <Button
                icon="pi pi-list"
                class="p-button-primary p-button-sm"
                @click="navigateToDetails(data.documentId)"
                v-tooltip.top="'Details anzeigen'"
              />
              <Button
                icon="pi pi-pencil"
                class="p-button-secondary p-button-sm"
                @click="navigateToEdit(data.documentId)"
                v-tooltip.top="'Bearbeiten'"
              />
              <Button
                icon="pi pi-copy"
                class="p-button-secondary p-button-sm"
                @click="copyExercise(data.documentId)"
                v-tooltip.top="'Kopieren'"
              />
              <Button
                icon="pi pi-trash"
                class="p-button-danger p-button-sm"
                @click="deleteExercise(data.documentId)"
                v-tooltip.top="'Löschen'"
              />
              <Button
                v-if="data.VideoUrl"
                icon="pi pi-play"
                class="p-button-success p-button-sm"
                @click="showVideo(data)"
                v-tooltip.top="'Video abspielen'"
              />
            </div>
          </template>
        </Column>
      </DataTable>
    </div>

    <div v-else class="flex flex-col items-center gap-md p-xl text-secondary">
      <i class="pi pi-info-circle text-xl"></i>
      <span>Keine Übungen verfügbar</span>
    </div>

    <Dialog 
      v-model:visible="showDescriptionDialog"
      modal
      header="Übungsbeschreibung"
      :style="{ width: '50vw' }"
      :breakpoints="{ '960px': '75vw', '641px': '90vw' }"
    >
      <template v-if="selectedExercise">
        <h3 class="mb-md">{{ selectedExercise.Name }}</h3>
        <div v-if="selectedExercise.Description" 
             class="description-content"
             v-html="selectedExercise.Description">
        </div>
        <div v-else class="text-secondary">
          Keine Beschreibung verfügbar
        </div>
      </template>
    </Dialog>

    <Dialog
      v-model:visible="showVideoDialog"
      modal
      header="Übungsvideo"
      :style="{ width: '80vw' }"
      :breakpoints="{ '960px': '75vw', '641px': '90vw' }"
    >
      <div v-if="selectedExercise?.VideoUrl" class="aspect-video w-full">
        <iframe
          :src="selectedExercise.VideoUrl.replace('watch?v=', 'embed/')"
          frameborder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen
          class="w-full h-full"
        ></iframe>
      </div>
    </Dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import Card from 'primevue/card'
import Button from 'primevue/button'
import Panel from 'primevue/panel'
import ProgressSpinner from 'primevue/progressspinner'
import FilterSection from '~/components/filters/FilterSection.vue'
import ExerciseForm from '~/components/exercises/ExerciseForm.vue'
import InputText from 'primevue/inputtext'
import { useConfirm } from "primevue/useconfirm"
import ConfirmDialog from 'primevue/confirmdialog'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Tag from 'primevue/tag'
import Dialog from 'primevue/dialog'
import { useToast } from 'primevue/usetoast'
import { api } from '~/services/api'

const confirm = useConfirm()
const toast = useToast()
const exercises = ref([])
const loading = ref(true)
const error = ref(null)
const pending = ref(false)

// Filter State
const activeFilters = ref({
  categories: [],
  focusAreas: [],
  levels: []
})

const searchQuery = ref('')

const loadExercises = async () => {
  pending.value = true
  try {
    const response = await api.get('/exercises?populate=*')
    exercises.value = response.data.map(exercise => ({
      ...exercise,
      categories: exercise.categories || [],
      focusareas: exercise.focusareas || []
    })).filter(exercise => !exercise.deleted)
  } catch (error) {
    console.error('Error loading exercises:', error)
    error.value = error.message
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Fehler beim Laden der Übungen',
      life: 3000
    })
  } finally {
    loading.value = false
    pending.value = false
  }
}

// Gefilterte Exercises
const filteredExercises = computed(() => {
  let filtered = exercises.value

  // Suche
  if (searchQuery.value.trim()) {
    const query = searchQuery.value.toLowerCase()
    filtered = filtered.filter(exercise => 
      exercise.Name?.toLowerCase().includes(query) ||
      exercise.Description?.toLowerCase().includes(query)
    )
  }

  const hasActiveFilters =
      activeFilters.value.categories.length > 0 ||
      activeFilters.value.focusAreas.length > 0 ||
      activeFilters.value.levels.length > 0

  // Wenn keine Filter aktiv sind, zeige alle Übungen
  if (!hasActiveFilters) {
    return filtered
  }

  // Additive Filterung: Übung muss mindestens einen der gewählten Filter pro Kategorie erfüllen
  return filtered.filter(exercise => {
    let matchesCategories = true
    let matchesFocusAreas = true
    let matchesLevels = true

    // Prüfe Kategorien nur wenn Filter aktiv
    if (activeFilters.value.categories.length > 0) {
      matchesCategories = exercise.categories?.some(cat =>
        activeFilters.value.categories.includes(cat.id)
      ) || false
    }

    // Prüfe Schwerpunkte nur wenn Filter aktiv
    if (activeFilters.value.focusAreas.length > 0) {
      matchesFocusAreas = exercise.focusareas?.some(focus =>
        activeFilters.value.focusAreas.includes(focus.id)
      ) || false
    }

    // Prüfe Level nur wenn Filter aktiv
    if (activeFilters.value.levels.length > 0) {
      matchesLevels = exercise.playerlevels?.some(level =>
        activeFilters.value.levels.includes(level.id)
      ) || false
    }

    // Eine Übung wird angezeigt, wenn sie alle aktiven Filterkriterien erfüllt
    return matchesCategories && matchesFocusAreas && matchesLevels
  })
})

const deleteExercise = async (documentId) => {
  try {
    await api.delete(`/exercises/${documentId}`)
    await loadExercises()
    toast.add({
      severity: 'success',
      summary: 'Erfolg',
      detail: 'Übung erfolgreich gelöscht',
      life: 3000
    })
  } catch (error) {
    console.error('Error deleting exercise:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Fehler beim Löschen der Übung',
      life: 3000
    })
  }
}

// Filter Change Handler
const handleFilterChange = (filters) => {
  console.log('Filter Changed:', filters)
  activeFilters.value = {
    categories: filters.categories.map(id => Number(id)) || [],
    focusAreas: filters.focusAreas.map(id => Number(id)) || [],
    levels: filters.levels.map(id => Number(id)) || []
  }
}

// Helpers
const truncateDescription = (description, length) => {
  if (!description) return ''
  const strippedText = description.replace(/<[^>]*>/g, '')
  if (strippedText.length <= length) return strippedText
  return strippedText.slice(0, length) + '...'
}

// Navigation
const navigateToCreate = () => navigateTo('/exercises/create')
const navigateToDetails = (documentId) => navigateTo(`/exercises/details/${documentId}`)
const navigateToEdit = (documentId) => navigateTo(`/exercises/edit/${documentId}`)
const copyExercise = (documentId) => navigateTo(`/exercises/create?template=${documentId}`)

const duplicateExercise = (exercise) => {
  const duplicatedExercise = { ...exercise }
  delete duplicatedExercise.documentId
  duplicatedExercise.Name = `Kopie von ${exercise.Name}`
  
  console.log('Saving to localStorage:', duplicatedExercise)
  localStorage.setItem('duplicatedExercise', JSON.stringify(duplicatedExercise))
  navigateTo('/exercises/create')
}

const showDescriptionDialog = ref(false)
const selectedExercise = ref(null)

const showDescription = (exercise) => {
  selectedExercise.value = exercise
  showDescriptionDialog.value = true
}

const showVideoDialog = ref(false)

const showVideo = (exercise) => {
  selectedExercise.value = exercise
  showVideoDialog.value = true
}

onMounted(() => {
  loadExercises()
})
</script>

<style>
/* Keine individuellen Styles mehr nötig, da alles über globale Klassen gesteuert wird */
</style>