<template>
  <div class="page-container">
    <Toast position="top-right" />
    <ConfirmDialog />
    
    <div class="page-header">
      <h1 class="page-title">Gegner</h1>
      <Button
        icon="pi pi-plus"
        label="Neuer Gegner"
        class="p-button-primary"
        @click="navigateToCreate"
      />
    </div>

    <div class="search-container">
      <span class="p-input-icon-left w-full">
        <i class="pi pi-search" />
        <InputText
          v-model="searchQuery"
          placeholder="Nach Name suchen..."
          class="w-full"
        />
      </span>
    </div>

    <div class="grid grid-cols-1 grid-cols-2 grid-cols-3">
      <Card v-for="opponent in filteredOpponents"
            :key="opponent.documentId"
            class="card-container">
        <template #header>
          <div class="image-container">
            <img
              :src="getPlayerImage(opponent)"
              :alt="opponent.Name"
            />
          </div>
        </template>

        <template #title>
          <div class="text-lg font-semibold">
            {{ opponent.Name || 'Name nicht verfügbar' }}
          </div>
        </template>

        <template #content>
          <div class="flex flex-col gap-md">
            <span class="flex items-center gap-sm">
              <i class="pi pi-user"></i>
              Spielhand: {{ opponent.Playhand }}
            </span>
            <span class="flex items-center gap-sm">
              <i class="pi pi-star"></i>
              Playstyle: {{ opponent.Playstyle }}
            </span>
            <span class="flex items-center gap-sm text-sm text-secondary">
              <i class="pi pi-calendar"></i>
              Aktualisiert am: {{ opponent.updatedAt }}
            </span>
          </div>
        </template>

        <template #footer>
          <div class="card-footer">
            <Button
              icon="pi pi-pencil"
              class="p-button-secondary p-button-sm"
              @click="navigateToEdit(opponent.documentId)"
            />
            <Button
              icon="pi pi-trash"
              class="p-button-danger p-button-sm"
              @click="confirmDelete(opponent)"
            />
            <Button
              icon="pi pi-arrow-right"
              label="Details"
              class="p-button-primary p-button-sm"
              @click="navigateToPlayer(opponent.documentId)"
            />
          </div>
        </template>
      </Card>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useConfirm } from "primevue/useconfirm"
import { useToast } from "primevue/usetoast"
import ConfirmDialog from 'primevue/confirmdialog'
import { api } from '~/services/api'

const router = useRouter()
const confirm = useConfirm()
const toast = useToast()
const opponents = ref([])
const opponentToDelete = ref(null)
const API_URL = 'https://trainingsplaner-strapi.onrender.com'

// Suchzustand
const searchQuery = ref('')
const selectedPlaystyle = ref(null)

// Navigation functions
const navigateToPlayer = (documentId) => {
  router.push(`/opponent/details/${documentId}`)
}

const navigateToEdit = (documentId) => {
  router.push(`/opponent/edit/${documentId}`)
}

const navigateToCreate = () => {
  router.push('/opponent/create')
}

// Delete functions

const deleteOpponent = async (documentId) => {
  try {
    await api.delete(`/opponents/${documentId}`)
    await loadOpponents()
    toast.add({
      severity: 'success',
      summary: 'Erfolg',
      detail: 'Gegner erfolgreich gelöscht',
      life: 3000
    })
  } catch (error) {
    console.error('Error deleting opponent:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Fehler beim Löschen des Gegners',
      life: 3000
    })
  }
}

const confirmDelete = (opponent) => {
  opponentToDelete.value = opponent
  confirm.require({
    accept: () => deleteOpponent(opponent.documentId),
    reject: () => {
      opponentToDelete.value = null
    },
    message: 'Möchtest du diesen Gegner wirklich löschen?'
  })
}

// Computed properties
const playstyleOptions = computed(() => {
  const styles = new Set(opponents.value.map(opp => opp.Playstyle))
  return ['Alle', ...Array.from(styles)].filter(Boolean)
})

const filteredOpponents = computed(() => {
  return opponents.value.filter(opponent => {
    const matchesSearch = opponent.Name?.toLowerCase().includes(searchQuery.value.toLowerCase())
    const matchesPlaystyle = !selectedPlaystyle.value ||
        selectedPlaystyle.value === 'Alle' ||
        opponent.Playstyle === selectedPlaystyle.value
    return matchesSearch && matchesPlaystyle
  })
})

const getPlayerImage = (opponent) => {
  if (opponent.Image?.url) {
    return opponent.Image.url.startsWith('/')
        ? `${API_URL}${opponent.Image.url}`
        : opponent.Image.url
  }
  return `https://www.gravatar.com/avatar/${opponent.documentId}?d=mp`
}

const loadOpponents = async () => {
  try {
    const response = await api.get('/opponents?populate=*')
    if (response?.data) {
      opponents.value = response.data.map(opponent => ({
        ...opponent,
        club: opponent.club
      }))
    }
  } catch (error) {
    console.error('Error loading opponents:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Fehler beim Laden der Gegner',
      life: 3000
    })
  }
}

onMounted(() => {
  loadOpponents()
})
</script>

<style>
/* Keine individuellen Styles mehr nötig, da alles über globale Klassen gesteuert wird */
</style>