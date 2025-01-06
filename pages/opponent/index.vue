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

    <div v-if="isLoading" class="loading-state">
      <ProgressSpinner />
      <p>Lade Gegner...</p>
    </div>
    <div v-else>
      <div class="grid">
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
              <span v-if="opponent.Playhand" class="flex items-center gap-sm">
                <i class="pi pi-user"></i>
                Spielhand: {{ opponent.Playhand }}
              </span>
              <span v-if="opponent.Playstyle" class="flex items-center gap-sm">
                <i class="pi pi-star"></i>
                Spielstil: {{ opponent.Playstyle }}
              </span>
              <span class="flex items-center gap-sm text-sm text-secondary">
                <i class="pi pi-calendar"></i>
                Aktualisiert: {{ formatDate(opponent.updatedAt) }}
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
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useConfirm } from "primevue/useconfirm"
import { useToast } from "primevue/usetoast"
import Card from 'primevue/card'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import ProgressSpinner from 'primevue/progressspinner'
import ConfirmDialog from 'primevue/confirmdialog'
import Toast from 'primevue/toast'
import { api } from '~/services/api'
import { useAuthStore } from '~/stores/auth'

const router = useRouter()
const confirm = useConfirm()
const toast = useToast()
const opponents = ref([])
const isLoading = ref(true)
const opponentToDelete = ref(null)
const API_URL = 'https://trainingsplaner-strapi.onrender.com'
const authStore = useAuthStore()

// Suchzustand
const searchQuery = ref('')

const formatDate = (dateString) => {
  if (!dateString) return '-'
  return new Date(dateString).toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

const getPlayerImage = (opponent) => {
  if (opponent.Image?.url) {
    return opponent.Image.url.startsWith('/')
        ? `${API_URL}${opponent.Image.url}`
        : opponent.Image.url
  }
  return `https://www.gravatar.com/avatar/${opponent.documentId}?d=mp`
}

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

const filteredOpponents = computed(() => {
  return opponents.value.filter(opponent => {
    const matchesSearch = opponent.Name?.toLowerCase().includes(searchQuery.value.toLowerCase())
    return matchesSearch
  })
})

const loadOpponents = async () => {
  isLoading.value = true
  try {
    if (!authStore.activeClub?.documentId) {
      console.warn('Kein aktiver Club ausgewählt')
      toast.add({
        severity: 'error',
        summary: 'Fehler',
        detail: 'Kein aktiver Club ausgewählt',
        life: 3000
      })
      return
    }

    // Lade die Gegner über die Club documentId
    const response = await api.get(`/clubs?filters[documentId][$eq]=${authStore.activeClub.documentId}&populate[Opponents][populate]=*`)
    
    if (response?.data?.[0]?.Opponents) {
      opponents.value = response.data[0].Opponents
      console.log('Loaded opponents:', opponents.value)
    } else {
      opponents.value = []
    }
  } catch (error) {
    console.error('Error loading opponents:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Fehler beim Laden der Gegner',
      life: 3000
    })
  } finally {
    isLoading.value = false
  }
}

// Watch für activeClub
watch(() => authStore.activeClub, (newClub) => {
  console.log('Active club changed:', newClub)
  if (newClub?.documentId) {
    loadOpponents()
  } else {
    opponents.value = []
  }
}, { deep: true })

onMounted(async () => {
  await loadOpponents()
})
</script>

<style scoped>
.page-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem 1.5rem;
}

.page-header {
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

.search-container {
  margin-bottom: 2rem;
}

.grid {
  display: grid;
  grid-template-columns: repeat(1, 1fr);
  gap: 1.5rem;
}

@media (min-width: 768px) {
  .grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 1024px) {
  .grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

.card-container {
  height: 100%;
  background: var(--surface-800);
  border-radius: 8px;
  overflow: hidden;
  transition: transform 0.2s;
}

.card-container:hover {
  transform: translateY(-2px);
}

.image-container {
  width: 100%;
  height: 200px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--surface-900);
}

.image-container img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.card-footer {
  display: flex;
  gap: 0.5rem;
  justify-content: flex-end;
  padding: 1rem;
  background: var(--surface-700);
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 4rem 2rem;
  color: var(--surface-200);
}

:deep(.p-card) {
  background: var(--surface-800);
  height: 100%;
  display: flex;
  flex-direction: column;
}

:deep(.p-card-body) {
  flex: 1;
  display: flex;
  flex-direction: column;
}

:deep(.p-card-content) {
  flex: 1;
  padding: 1.5rem !important;
}

:deep(.p-card-footer) {
  margin-top: auto;
}

:deep(.p-inputtext) {
  background: var(--surface-900);
  border-color: var(--surface-700);
  color: var(--surface-0);
}

.text-secondary {
  color: var(--surface-400);
}

.gap-md {
  gap: 1rem;
}

.gap-sm {
  gap: 0.5rem;
}

@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    gap: 1rem;
  }
}
</style>