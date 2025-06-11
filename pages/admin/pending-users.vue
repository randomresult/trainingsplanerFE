<template>
  <div class="pending-users-page">
    <div class="page-header">
      <h1 class="page-title">Pending User Approvals</h1>
      <p class="page-subtitle">Bestätige neue Benutzer und weise sie Vereinen zu</p>
    </div>

    <Card class="users-card">
      <template #content>
        <DataTable 
          :value="pendingUsers" 
          :loading="loading"
          paginator 
          :rows="10"
          responsiveLayout="scroll"
          class="pending-users-table"
        >
          <Column field="username" header="Benutzername" sortable></Column>
          <Column field="email" header="E-Mail" sortable></Column>
          <Column field="firstName" header="Vorname" sortable></Column>
          <Column field="lastName" header="Nachname" sortable></Column>
          <Column header="Angefragter Verein" sortable>
            <template #body="slotProps">
              {{ slotProps.data.requestedClub?.Name || 'Kein Verein angegeben' }}
            </template>
          </Column>
          <Column field="createdAt" header="Registriert am" sortable>
            <template #body="slotProps">
              {{ new Date(slotProps.data.createdAt).toLocaleDateString('de-DE') }}
            </template>
          </Column>
          <Column header="Aktionen">
            <template #body="slotProps">
              <div class="action-buttons">
                <Button 
                  icon="pi pi-check" 
                  class="p-button-success p-button-sm" 
                  @click="approveUser(slotProps.data)"
                  :loading="slotProps.data.approving"
                  v-tooltip.top="'Benutzer bestätigen'"
                />
                <Button 
                  icon="pi pi-times" 
                  class="p-button-danger p-button-sm" 
                  @click="rejectUser(slotProps.data)"
                  :loading="slotProps.data.rejecting"
                  v-tooltip.top="'Benutzer ablehnen'"
                />
              </div>
            </template>
          </Column>
        </DataTable>
      </template>
    </Card>

    <!-- Approval Dialog -->
    <Dialog 
      v-model:visible="showApprovalDialog" 
      :modal="true" 
      header="Benutzer bestätigen"
      class="approval-dialog"
    >
      <div v-if="selectedUser" class="dialog-content">
        <div class="user-info">
          <h3>{{ selectedUser.firstName }} {{ selectedUser.lastName }}</h3>
          <p><strong>Username:</strong> {{ selectedUser.username }}</p>
          <p><strong>E-Mail:</strong> {{ selectedUser.email }}</p>
          <p><strong>Angefragter Verein:</strong> {{ selectedUser.requestedClub?.Name }}</p>
        </div>

        <div class="approval-options">
          <div class="form-field">
            <label for="assignedClub" class="field-label">Verein zuweisen:</label>
            <Dropdown 
              id="assignedClub" 
              v-model="selectedClubForApproval" 
              :options="clubs" 
              optionLabel="Name" 
              optionValue="documentId"
              placeholder="Verein auswählen"
              class="w-full"
            />
            <small class="info-text" v-if="selectedUser?.requestedClub?.Name">
              <i class="pi pi-info-circle"></i>
              Angefragt wurde: {{ selectedUser.requestedClub.Name }}
            </small>
          </div>

          <div class="form-field">
            <label for="userRole" class="field-label">Benutzerrolle:</label>
            <Dropdown 
              id="userRole" 
              v-model="selectedRole" 
              :options="userRoles" 
              optionLabel="label" 
              optionValue="value"
              placeholder="Rolle auswählen"
              class="w-full"
            />
          </div>

          <div class="form-field" v-if="selectedRole === 'player'">
            <label class="field-label">Player-Profil:</label>
            <div class="player-options">
              <div class="radio-option">
                <RadioButton v-model="playerOption" inputId="createNew" value="create" />
                <label for="createNew">Neues Player-Profil erstellen</label>
              </div>
              <div class="radio-option">
                <RadioButton v-model="playerOption" inputId="assignExisting" value="assign" />
                <label for="assignExisting">Existierendes Player-Profil zuweisen</label>
              </div>
            </div>
          </div>

          <div class="form-field" v-if="selectedRole === 'player' && playerOption === 'assign'">
            <label for="existingPlayer" class="field-label">Player auswählen:</label>
            <Dropdown 
              id="existingPlayer" 
              v-model="selectedExistingPlayer" 
              :options="availablePlayers" 
              :optionLabel="(player) => `${player.firstname} ${player.Name}${player.user ? ' (bereits zugewiesen)' : ''}`"
              optionValue="documentId"
              placeholder="Player auswählen"
              class="w-full"
              :loading="loadingPlayers"
              filter
            />
            <small class="info-text">
              <i class="pi pi-info-circle"></i>
              Spieler mit "(bereits zugewiesen)" haben schon einen User-Account
            </small>
          </div>
        </div>
      </div>

      <template #footer>
        <Button 
          label="Abbrechen" 
          icon="pi pi-times" 
          class="p-button-text" 
          @click="showApprovalDialog = false" 
        />
        <Button 
          label="Bestätigen" 
          icon="pi pi-check" 
          class="p-button-success" 
          @click="confirmApproval"
          :loading="approving"
        />
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useToast } from 'primevue/usetoast'
import { useAuthStore } from '~/stores/auth'
import Card from 'primevue/card'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Dropdown from 'primevue/dropdown'
import Checkbox from 'primevue/checkbox'
import RadioButton from 'primevue/radiobutton'

definePageMeta({
  middleware: 'trainer-auth'
})

const toast = useToast()
const authStore = useAuthStore()

const pendingUsers = ref([])
const clubs = ref([])
const availablePlayers = ref([])
const loading = ref(false)
const loadingPlayers = ref(false)
const showApprovalDialog = ref(false)
const selectedUser = ref(null)
const selectedClubForApproval = ref(null)
const selectedRole = ref('player')
const playerOption = ref('create')
const selectedExistingPlayer = ref(null)
const approving = ref(false)

const userRoles = [
  { label: 'Spieler', value: 'player' },
  { label: 'Trainer', value: 'trainer' }
]

onMounted(async () => {
  await loadPendingUsers()
  await loadClubs()
  await loadPlayers()
})

const loadPendingUsers = async () => {
  try {
    loading.value = true
    console.log('Loading pending users...')
    
    // First, let's see ALL users to debug
    const allUsersResponse = await $fetch("https://trainingsplaner-strapi.onrender.com/api/users", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${authStore.token}`,
        "Content-Type": "application/json",
      },
    })
    
    console.log('All users:', allUsersResponse)
    console.log('All users count:', allUsersResponse?.length || 0)
    
    // Check confirmed status of all users
    if (allUsersResponse) {
      allUsersResponse.forEach((user, index) => {
        console.log(`User ${index + 1}:`, {
          id: user.id,
          email: user.email,
          username: user.username,
          confirmed: user.confirmed,
          firstName: user.firstName,
          lastName: user.lastName,
          requestedClub: user.requestedClub
        })
      })
    }
    
    // Now try the actual pending users query with populated requestedClub
    const response = await $fetch("https://trainingsplaner-strapi.onrender.com/api/users?filters[confirmed][$eq]=false&populate=requestedClub", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${authStore.token}`,
        "Content-Type": "application/json",
      },
    })
    
    console.log('Pending users response:', response)
    console.log('Pending users count:', response?.length || 0)
    
    if (response) {
      pendingUsers.value = response.map(user => ({
        ...user,
        approving: false,
        rejecting: false
      }))
    }
  } catch (error) {
    console.error('Error loading pending users:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Pending users konnten nicht geladen werden.',
      life: 3000
    })
  } finally {
    loading.value = false
  }
}

const loadClubs = async () => {
  try {
    const response = await $fetch("https://trainingsplaner-strapi.onrender.com/api/clubs", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${authStore.token}`,
        "Content-Type": "application/json",
      },
    })
    
    if (response?.data) {
      clubs.value = response.data
    }
  } catch (error) {
    console.error('Error loading clubs:', error)
  }
}

const loadPlayers = async () => {
  try {
    loadingPlayers.value = true
    console.log('Loading players with token:', authStore.token ? 'Token exists' : 'No token')
    
    // Try the same approach that works for clubs
    const response = await $fetch("https://trainingsplaner-strapi.onrender.com/api/players", {
      headers: {
        Authorization: `Bearer ${authStore.token}`,
        "Content-Type": "application/json",
      },
    })
    
    console.log('Players response:', response)
    
    if (response?.data) {
      availablePlayers.value = response.data.map(player => ({
        ...player,
        id: player.id,
        documentId: player.documentId,
        Name: player.Name || 'Unbekannt',
        firstname: player.firstname || 'Unbekannt',
        // Mark players that already have a user assigned (will be undefined for now)
        hasUser: false // We'll check this later when we get user data
      }))
      console.log('Available players loaded:', availablePlayers.value.length)
    }
  } catch (error) {
    console.error('Error loading players:', error)
    console.error('Full error object:', error)
    
    // Fallback: Create empty array so the feature still works for creating new players
    availablePlayers.value = []
    console.warn('Using fallback: Players list empty, but new player creation will still work')
  } finally {
    loadingPlayers.value = false
  }
}

const approveUser = (user) => {
  selectedUser.value = user
  selectedClubForApproval.value = user.requestedClub?.documentId || null
  selectedRole.value = 'player'
  playerOption.value = 'create'
  selectedExistingPlayer.value = null
  showApprovalDialog.value = true
}

const rejectUser = async (user) => {
  try {
    user.rejecting = true
    
    await $fetch(`https://trainingsplaner-strapi.onrender.com/api/users/${user.id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${authStore.token}`,
        "Content-Type": "application/json",
      },
    })
    
    toast.add({
      severity: 'success',
      summary: 'Erfolg',
      detail: 'Benutzer wurde abgelehnt und gelöscht.',
      life: 3000
    })
    
    await loadPendingUsers()
  } catch (error) {
    console.error('Error rejecting user:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Benutzer konnte nicht abgelehnt werden.',
      life: 3000
    })
  } finally {
    user.rejecting = false
  }
}

const confirmApproval = async () => {
  if (!selectedUser.value || !selectedClubForApproval.value) return
  
  // Validation for player assignment
  if (selectedRole.value === 'player' && playerOption.value === 'assign' && !selectedExistingPlayer.value) {
    toast.add({
      severity: 'warn',
      summary: 'Hinweis',
      detail: 'Bitte wähle einen existierenden Player aus.',
      life: 3000
    })
    return
  }
  
  try {
    approving.value = true
    
    console.log('Updating user:', selectedUser.value.documentId)
    console.log('Update payload:', {
      confirmed: true,
      role: selectedRole.value === 'player' ? 'hs84t9libivm1pftu4ixv4oo' : 'g67vcqddmxkfk5c6wrapsley'
    })
    
    // Update user confirmation and role
    const roleId = selectedRole.value === 'player' ? 'hs84t9libivm1pftu4ixv4oo' : 'g67vcqddmxkfk5c6wrapsley'
    await $fetch(`https://trainingsplaner-strapi.onrender.com/api/users/${selectedUser.value.documentId}`, {
      method: "PUT",
      body: JSON.stringify({
        confirmed: true,
        role: roleId
      }),
      headers: {
        Authorization: `Bearer ${authStore.token}`,
        "Content-Type": "application/json",
      },
    })
    
    console.log('User confirmation updated successfully')
    
    // Handle player profile
    if (selectedRole.value === 'player') {
      if (playerOption.value === 'create') {
        console.log('Creating new player profile...')
        console.log('Player data:', {
          Name: selectedUser.value.lastName,
          firstname: selectedUser.value.firstName,
          user: selectedUser.value.documentId,
          Club: selectedClubForApproval.value,
        })
        
        // Create new player profile
        const playerResponse = await $fetch("https://trainingsplaner-strapi.onrender.com/api/players", {
          method: "POST",
          body: JSON.stringify({
            data: {
              Name: selectedUser.value.lastName || 'Unbekannt',
              firstname: selectedUser.value.firstName || 'Unbekannt',
              user: selectedUser.value.documentId,
              Club: selectedClubForApproval.value,
              publishedAt: new Date().toISOString()
            }
          }),
          headers: {
            Authorization: `Bearer ${authStore.token}`,
            "Content-Type": "application/json",
          },
        })
        console.log('Player created successfully:', playerResponse)
        
      } else if (playerOption.value === 'assign') {
        console.log('Assigning existing player profile...')
        console.log('Player ID:', selectedExistingPlayer.value)
        console.log('User ID:', selectedUser.value.documentId)
        
        // Assign existing player profile to user
        const assignResponse = await $fetch(`https://trainingsplaner-strapi.onrender.com/api/players/${selectedExistingPlayer.value}`, {
          method: "PUT",
          body: JSON.stringify({
            data: {
              user: selectedUser.value.documentId
            }
          }),
          headers: {
            Authorization: `Bearer ${authStore.token}`,
            "Content-Type": "application/json",
          },
        })
        console.log('Player assigned successfully:', assignResponse)
      }
    }
    
    toast.add({
      severity: 'success',
      summary: 'Erfolg',
      detail: selectedRole.value === 'player' && playerOption.value === 'assign' 
        ? 'Benutzer wurde bestätigt und mit existierendem Player-Profil verknüpft.'
        : 'Benutzer wurde erfolgreich bestätigt.',
      life: 3000
    })
    
    showApprovalDialog.value = false
    await loadPendingUsers()
    await loadPlayers() // Refresh players list
    
  } catch (error) {
    console.error('Error approving user:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Benutzer konnte nicht bestätigt werden.',
      life: 3000
    })
  } finally {
    approving.value = false
  }
}
</script>

<style scoped>
.pending-users-page {
  padding: 2rem;
}

.page-header {
  margin-bottom: 2rem;
}

.page-title {
  margin: 0 0 0.5rem 0;
  font-size: 2rem;
  color: var(--text-color);
}

.page-subtitle {
  margin: 0;
  color: var(--text-color-secondary);
}

.users-card {
  background: var(--surface-card);
  border-radius: var(--border-radius);
  box-shadow: var(--card-shadow);
}

.action-buttons {
  display: flex;
  gap: 0.5rem;
}

.approval-dialog {
  width: 500px;
  max-width: 90vw;
}

.dialog-content {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.user-info h3 {
  margin: 0 0 1rem 0;
  color: var(--primary-color);
}

.user-info p {
  margin: 0.5rem 0;
  color: var(--text-color);
}

.approval-options {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.form-field {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.field-label {
  font-weight: 600;
  color: var(--text-color);
}

.checkbox-field {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.player-options {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.radio-option {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.info-text {
  color: var(--text-color-secondary);
  font-size: 0.8rem;
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.w-full {
  width: 100%;
}

:deep(.pending-users-table .p-datatable-tbody > tr > td) {
  padding: 0.75rem;
}

:deep(.pending-users-table .p-datatable-thead > tr > th) {
  background: var(--surface-section);
  color: var(--text-color);
  font-weight: 600;
}
</style>