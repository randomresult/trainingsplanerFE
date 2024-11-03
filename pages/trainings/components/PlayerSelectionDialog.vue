// pages/trainings/components/PlayerSelectionDialog.vue
<template>
  <Dialog
      :visible="modelValue"
      @update:visible="$emit('update:modelValue', $event)"
      modal
      header="Spieler auswählen"
      :style="{ width: '50vw' }"
      :closable="false"
  >
    <div class="player-selection">
      <!-- Suchfeld -->
      <div class="p-mb-3">
        <InputText
            v-model="searchQuery"
            placeholder="Spieler suchen..."
            class="w-full"
        />
      </div>

      <!-- Spielerliste -->
      <div class="player-list p-mb-3">
        <div v-for="player in filteredPlayers" :key="player.id" class="player-item p-mb-2">
          <Checkbox
              v-model="selectedPlayers"
              :value="player.documentId"
              :binary="false"
              class="p-mr-2"
          />
          <label>{{ player.firstname }} {{ player.Name }}
            <span v-if="player.QTTR" class="text-sm text-gray-500">(TTR: {{ player.QTTR }})</span>
          </label>
        </div>
      </div>

      <!-- Debug Info -->
      <div class="debug-info p-mb-3">
        <small>Ausgewählte Spieler IDs: {{ selectedPlayers }}</small>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <Button
            label="Abbrechen"
            icon="pi pi-times"
            @click="onCancel"
            class="p-button-text"
        />
        <Button
            label="Training starten"
            icon="pi pi-check"
            @click="onConfirm"
            :disabled="selectedPlayers.length === 0"
        />
      </div>
    </template>
  </Dialog>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useToast } from 'primevue/usetoast'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Checkbox from 'primevue/checkbox'
import { useRouter } from 'vue-router'

const router = useRouter()

const props = defineProps({
  modelValue: {
    type: Boolean,
    required: true
  },
  trainingId: {
    type: Number,
    required: true,
    default: 0
  },
  documentId: {
    type: String,
    required: true
  }
})

const emit = defineEmits(['update:modelValue', 'confirm', 'cancel'])

const toast = useToast()
const searchQuery = ref('')
const selectedPlayers = ref([])

// Spieler laden
const { data: playersData } = await useFetch('https://trainingsplaner-strapi.onrender.com/api/players')
const players = computed(() => playersData.value?.data || [])

// Gefilterte Spielerliste
const filteredPlayers = computed(() => {
  return players.value.filter(player => {
    const searchTerm = searchQuery.value.toLowerCase()
    const fullName = `${player.firstname} ${player.Name}`.toLowerCase()
    return fullName.includes(searchTerm)
  })
})

// Training starten
const onConfirm = async () => {
  try {
    const requestData = {
      data: {
        training_status: 'in_progress',
        startedAt: new Date().toISOString(),
        players: selectedPlayers.value
      }
    }

    console.log('Sending request data:', JSON.stringify(requestData, null, 2))

    const { data } = await useFetch(`https://trainingsplaner-strapi.onrender.com/api/trainings/${props.documentId}`, {
      method: 'PUT',
      body: requestData,
      headers: {
        'Content-Type': 'application/json'
      }
    })

    if (data.value) {
      toast.add({
        severity: 'success',
        summary: 'Training gestartet',
        detail: 'Das Training wurde erfolgreich gestartet',
        life: 3000
      })

      emit('update:modelValue', false)

      // Direkt zur Detailseite navigieren
      router.push(`/trainings/details/${props.documentId}`)
    }
  } catch (error) {
    console.error('Error starting training:', error)
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: `Beim Starten des Trainings ist ein Fehler aufgetreten: ${error.message}`,
      life: 3000
    })
  }
}

const onCancel = () => {
  selectedPlayers.value = []
  emit('cancel')
  emit('update:modelValue', false)
}
</script>

<style scoped>
.player-selection {
  max-height: 60vh;
  overflow-y: auto;
}

.player-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.player-item {
  display: flex;
  align-items: center;
  padding: 0.5rem;
  border-radius: 4px;
  background-color: #f8f9fa;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}

.text-sm {
  font-size: 0.875rem;
}

.text-gray-500 {
  color: #6c757d;
}

.w-full {
  width: 100%;
}

.debug-info {
  padding: 0.5rem;
  background-color: #f8f9fa;
  border-radius: 4px;
  font-family: monospace;
}

.p-mb-2 {
  margin-bottom: 0.5rem !important;
}

.p-mb-3 {
  margin-bottom: 1rem !important;
}

.p-mr-2 {
  margin-right: 0.5rem !important;
}
</style>