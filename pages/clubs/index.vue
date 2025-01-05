<template>
  <div class="clubs-page">
    <div class="header">
      <h1>Vereine</h1>
      <Button 
        label="Neuer Verein" 
        icon="pi pi-plus" 
        @click="navigateToCreate"
        v-if="authStore.role === 'Admin' || authStore.role === 'admin' || authStore.role === 'Authenticated'"
      />
    </div>

    <DataTable
      :value="clubs"
      :loading="loading"
      dataKey="id"
      :paginator="true"
      :rows="10"
      :rowsPerPageOptions="[5, 10, 20, 50]"
      responsiveLayout="scroll"
      class="club-table"
    >
      <!-- Name -->
      <Column field="Name" header="Name" sortable>
        <template #body="{ data }">
          <NuxtLink :to="'/clubs/' + data.documentId">{{ data.Name }}</NuxtLink>
        </template>
      </Column>

      <!-- Status -->
      <Column field="ClubStatus" header="Status" sortable>
        <template #body="{ data }">
          <Tag 
            :severity="data.ClubStatus === 'active' ? 'success' : 'danger'"
            :value="data.ClubStatus"
          />
        </template>
      </Column>

      <!-- Manager -->
      <Column field="Managers" header="Manager" sortable>
        <template #body="{ data }">
          {{ data.Managers?.[0]?.username || '-' }}
        </template>
      </Column>

      <!-- Aktionen -->
      <Column header="Aktionen" :exportable="false" style="min-width: 8rem">
        <template #body="{ data }">
          <div class="actions">
            <Button 
              icon="pi pi-pencil" 
              class="p-button-rounded p-button-text"
              @click="navigateToEdit(data.documentId)"
              v-if="authStore.role === 'Admin' || authStore.role === 'admin' || authStore.role === 'Authenticated'"
            />
            <Button 
              icon="pi pi-trash" 
              class="p-button-rounded p-button-text p-button-danger"
              @click="confirmDelete(data)"
              v-if="authStore.role === 'Admin' || authStore.role === 'admin' || authStore.role === 'Authenticated'"
            />
          </div>
        </template>
      </Column>
    </DataTable>

    <!-- Lösch-Dialog -->
    <Dialog 
      v-model:visible="deleteDialogVisible" 
      header="Bestätigung" 
      modal
    >
      <p>Möchten Sie diesen Verein wirklich löschen?</p>
      <template #footer>
        <Button 
          label="Nein" 
          icon="pi pi-times" 
          class="p-button-text"
          @click="deleteDialogVisible = false" 
        />
        <Button 
          label="Ja" 
          icon="pi pi-check" 
          class="p-button-danger" 
          @click="deleteClub" 
          :loading="deleting"
        />
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { api } from '~/services/api'
import { useAuthStore } from '~/stores/auth'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Tag from 'primevue/tag'

const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()

// Daten
const clubs = ref([])
const loading = ref(true)
const deleteDialogVisible = ref(false)
const clubToDelete = ref(null)
const deleting = ref(false)

// Lifecycle
onMounted(async () => {
  await loadClubs()
})

// Methoden
const loadClubs = async () => {
  try {
    loading.value = true
    const response = await api.get('/clubs?populate=Managers')
    console.log('API Response:', response)
    
    if (response?.data) {
      // Konvertiere die Proxy-Struktur in ein normales Array und füge debug-Ausgabe hinzu
      const rawData = JSON.parse(JSON.stringify(response.data))
      console.log('Raw Club Data:', rawData)
      
      // Stelle sicher, dass wir ein Array haben
      clubs.value = Array.isArray(rawData) ? rawData : []
      
      // Debug-Ausgabe für die verarbeiteten Clubs
      console.log('Final Clubs Data:', clubs.value)
      console.log('Sample Club Fields:', clubs.value[0] ? Object.keys(clubs.value[0]) : 'No clubs')
    } else {
      console.error('Unexpected API response format:', response)
      clubs.value = []
    }
  } catch (error) {
    console.error('Error loading clubs:', error.response?.data || error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: `Vereine konnten nicht geladen werden: ${error.message}`,
      life: 3000
    })
    clubs.value = []
  } finally {
    loading.value = false
  }
}

const navigateToCreate = () => {
  router.push('/clubs/create')
}

const navigateToEdit = (documentId) => {
  router.push(`/clubs/${documentId}/edit`)
}

const confirmDelete = (club) => {
  clubToDelete.value = club
  deleteDialogVisible.value = true
}

const deleteClub = async () => {
  if (!clubToDelete.value) return

  try {
    deleting.value = true
    await api.delete(`/clubs/${clubToDelete.value.id}`)
    
    toast.add({
      severity: 'success',
      summary: 'Gelöscht',
      detail: 'Verein wurde erfolgreich gelöscht',
      life: 3000
    })
    
    await loadClubs()
    deleteDialogVisible.value = false
  } catch (error) {
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Verein konnte nicht gelöscht werden',
      life: 3000
    })
  } finally {
    deleting.value = false
    clubToDelete.value = null
  }
}
</script>

<style scoped>
.clubs-page {
  padding: 1rem;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.club-table {
  margin-top: 1rem;
}

.actions {
  display: flex;
  gap: 0.5rem;
  justify-content: center;
}

h1 {
  margin: 0;
  color: var(--text-color);
}
</style> 