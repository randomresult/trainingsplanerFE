<template>
  <div class="club-details">
    <div class="header">
      <Button 
        icon="pi pi-arrow-left" 
        class="p-button-text" 
        @click="router.back()"
        tooltip="Zurück"
      />
      <h1>{{ club?.Name || 'Club Details' }}</h1>
    </div>

    <div v-if="loading" class="loading-state">
      <ProgressSpinner />
      <span>Lade Club-Details...</span>
    </div>

    <div v-else-if="error" class="error-state">
      <Message severity="error" :content="error" />
    </div>

    <div v-else class="content">
      <Card>
        <template #title>
          <div class="card-header">
            <span>Club Informationen</span>
            <Tag 
              :severity="club?.ClubStatus === 'active' ? 'success' : 'danger'"
              :value="club?.ClubStatus"
            />
          </div>
        </template>

        <template #content>
          <div class="club-info">
            <div class="info-group logo-group" v-if="club?.Logo?.url">
              <label>Logo:</label>
              <img 
                :src="club.Logo.url" 
                :alt="`Logo ${club.Name}`"
                class="club-logo"
              />
            </div>

            <div class="info-group">
              <label>Name:</label>
              <span>{{ club?.Name }}</span>
            </div>

            <div class="info-group">
              <label>Club ID:</label>
              <span>{{ club?.ClubId }}</span>
            </div>

            <div class="info-group">
              <label>E-Mail:</label>
              <span>{{ club?.Email }}</span>
            </div>

            <div class="info-group">
              <label>Adresse:</label>
              <span>{{ club?.Address || 'Keine Adresse hinterlegt' }}</span>
            </div>

            <div class="info-group">
              <label>Manager:</label>
              <span>{{ club?.Managers?.[0]?.username || 'Kein Manager zugewiesen' }}</span>
            </div>
          </div>
        </template>
      </Card>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { api } from '~/services/api'
import Card from 'primevue/card'
import Button from 'primevue/button'
import ProgressSpinner from 'primevue/progressspinner'
import Message from 'primevue/message'
import Tag from 'primevue/tag'

definePageMeta({
  layout: 'default'
})

const route = useRoute()
const router = useRouter()
const toast = useToast()

const club = ref(null)
const loading = ref(true)
const error = ref(null)

onMounted(async () => {
  await loadClub()
})

const loadClub = async () => {
  try {
    loading.value = true
    error.value = null
    
    const response = await api.get(`/clubs?filters[documentId][$eq]=${route.params.documentId}&populate=Managers&populate=Logo`)
    console.log('API Response:', response)
    
    if (response?.data?.[0]) {
      club.value = response.data[0]
    } else {
      error.value = 'Club nicht gefunden'
      toast.add({
        severity: 'error',
        summary: 'Fehler',
        detail: 'Club konnte nicht gefunden werden',
        life: 3000
      })
    }
  } catch (err) {
    console.error('Error loading club:', err)
    error.value = 'Fehler beim Laden der Club-Details'
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: `Club konnte nicht geladen werden: ${err.message}`,
      life: 3000
    })
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.club-details {
  padding: 1rem;
}

.header {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 2rem;
}

h1 {
  margin: 0;
  color: var(--text-color);
}

.loading-state,
.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  margin-top: 2rem;
}

.content {
  max-width: 800px;
  margin: 0 auto;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.club-info {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.info-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.info-group label {
  font-weight: bold;
  color: var(--text-color-secondary);
}

.info-group span {
  color: var(--text-color);
}

.club-logo {
  max-width: 200px;
  max-height: 200px;
  object-fit: contain;
  border-radius: 8px;
}

.logo-group {
  margin-bottom: 1rem;
}
</style> 