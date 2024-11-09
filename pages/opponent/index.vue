<template>
  <div class="page-container">
    <Toast position="top-right" />
    <ConfirmDialog />
    <h1 class="page-title">Gegner</h1>
    <!-- Neue Button-Container Sektion -->
    <div class="header-section">
      <Button
          icon="pi pi-plus"
          label="Neuer Gegner"
          class="p-button-primary"
          @click="navigateToCreate"
      />
    </div>
    <!-- Suchbereich -->
    <div class="search-container">
      <span class="p-input-icon-left search-field">
        <i class="pi pi-search" />
        <InputText
            v-model="searchQuery"
            placeholder="Nach Name suchen..."
            class="w-full"
        />
      </span>
    </div>

    <div class="player-grid">
      <Card v-for="opponent in filteredOpponents"
            :key="opponent.documentId"
            class="player-card">
        <template #header>
          <div class="player-image-container">
            <img
                :src="getPlayerImage(opponent)"
                :alt="opponent.Name"
                class="player-image"
            />
          </div>
        </template>

        <template #title>
          <div class="player-name">
            {{ opponent.Name || 'Name nicht verfügbar' }}
          </div>
        </template>

        <template #content>
          <div class="player-details">
            <span>Spielhand: {{ opponent.Playhand}}</span>
            <span>Playstyle: {{ opponent.Playstyle}}</span>
            <span>Aktualisiert am:<br>{{ opponent.updatedAt}}</span>
          </div>
        </template>

        <template #footer>
          <div class="card-footer">
            <Button
                icon="pi pi-pencil"
                severity="secondary"
                @click="navigateToEdit(opponent.documentId)"
                class="mr-2"
            />
            <Button
                icon="pi pi-trash"
                severity="danger"
                @click="confirmDelete(opponent)"
                class="mr-2"
            />
            <Button
                icon="pi pi-arrow-right"
                label="Details"
                class="p-button-primary"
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

const deleteOpponent = async (opponent) => {
  try {
    const response = await fetch(`${API_URL}/api/opponents/${opponent.documentId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json'
      }
    })

    if (response.status === 204) {
      opponents.value = opponents.value.filter(o => o.documentId !== opponent.documentId)

      toast.add({
        severity: 'success',
        summary: 'Gelöscht',
        detail: `${opponent.Name} wurde erfolgreich gelöscht`,
        life: 3000
      })
    } else {
      throw new Error(`Unerwarteter Status: ${response.status}`)
    }

  } catch (error) {
    console.error('Delete error:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Beim Löschen ist ein Fehler aufgetreten',
      life: 3000
    })
  }
}


const confirmDelete = (opponent) => {
  opponentToDelete.value = opponent
  confirm.require({
    accept: () => deleteOpponent(opponent),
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

onMounted(async () => {
  try {
    const response = await fetch(`${API_URL}/api/opponents?populate=*`)
    const result = await response.json()
    opponents.value = result.data
  } catch (error) {
    console.error('Error fetching opponents:', error)
  }
})
</script>

<style scoped>
.page-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem 1.5rem;
  color: var(--surface-0);
}

.header-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
  gap: 2rem;
}

.page-title {
  color: var(--primary-color);
  font-size: 2.25rem;
  font-weight: 700;
  margin: 0;
}

.search-container {
  width: 100%;
  max-width: 400px;
  margin: 2rem 0;
}

.search-field {
  width: 100%;
  display: block;
}

.player-grid {
  display: grid;
  grid-template-columns: repeat(1, 1fr);
  gap: 2rem;
}

@media (min-width: 640px) {
  .player-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 1024px) {
  .player-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

.player-card {
  height: auto;
  background: var(--surface-800);
  border: 1px solid var(--surface-700);
  border-radius: 8px;
  transition: transform 0.2s, box-shadow 0.2s;
  margin-bottom: 1rem;
}

.player-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.player-image-container {
  height: 12rem;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--surface-900);
  border-radius: 8px 8px 0 0;
  padding: 1.5rem;
  overflow: hidden;
}

.player-image {
  width: 8rem;
  height: 8rem;
  object-fit: cover;
  border-radius: 50%;
  border: 3px solid var(--primary-400);
}

.player-name {
  color: var(--surface-0);
  font-size: 1.25rem;
  font-weight: 600;
  margin: 1rem 0;
}

.player-details {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  color: var(--surface-200);
  margin-bottom: 1rem;
}

.card-footer {
  display: flex;
  justify-content: flex-end;
  padding-top: 1rem;
  border-top: 1px solid var(--surface-700);
  margin-top: auto;
}

:deep(.search-input) {
  width: 100%;
  background: var(--surface-800);
  border: 2px solid var(--surface-700);
  border-radius: 8px;
  color: var(--surface-0);
  padding: 0.75rem 1rem 0.75rem 3rem;
  font-size: 1rem;
  transition: all 0.3s ease;
}

:deep(.search-input:hover) {
  border-color: var(--primary-400);
}

:deep(.search-input:focus) {
  outline: none;
  border-color: var(--primary-400);
  box-shadow: 0 0 0 2px rgba(var(--primary-400-rgb), 0.2);
}

:deep(.p-input-icon-left > i) {
  left: 1rem;
  color: var(--surface-300);
  font-size: 1.2rem;
}

:deep(.p-input-icon-left > .search-input:focus ~ i) {
  color: var(--primary-400);
}

/* PrimeVue Card Overrides */
:deep(.p-card) {
  background: var(--surface-800);
  color: var(--surface-200);
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

:deep(.p-card-body) {
  padding: 1.25rem !important;
  display: flex;
  flex-direction: column;
  flex: 1;
}

:deep(.p-card-content) {
  padding: 0 !important;
  margin: 0 !important;
  flex: 1;
}

:deep(.p-card-header) {
  padding: 0;
  background: var(--surface-900);
}

:deep(.p-card-title) {
  color: var(--surface-0) !important;
}

:deep(.p-button.p-button-primary) {
  background: var(--primary-600);
  border-color: var(--primary-700);
  color: var(--surface-0);
  margin: 0;
}

:deep(.p-button.p-button-primary:hover) {
  background: var(--primary-500);
  border-color: var(--primary-600);
}

@media (max-width: 768px) {
  .header-section {
    flex-direction: column;
    align-items: stretch;
    gap: 1rem;
  }

  .search-container {
    flex: 1;
  }
}

@media (max-width: 640px) {
  .page-container {
    padding: 1.5rem 1rem;
  }

  .player-image-container {
    height: 10rem;
  }

  .player-image {
    width: 7rem;
    height: 7rem;
  }

  .player-grid {
    gap: 1.5rem;
  }
}
</style>