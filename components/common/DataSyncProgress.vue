<template>
  <div v-if="syncProgress.isLoading" class="sync-progress-overlay">
    <div class="sync-progress-modal">
      <div class="sync-header">
        <i class="pi pi-download sync-icon"></i>
        <h3>Daten werden geladen...</h3>
      </div>
      
      <div class="progress-container">
        <ProgressBar 
          :value="progressPercentage" 
          class="sync-progress-bar"
          :showValue="false"
        />
        <div class="progress-text">
          <span class="progress-label">{{ syncProgress.current }}</span>
          <span class="progress-stats">{{ syncProgress.completed }}/{{ syncProgress.total }}</span>
        </div>
      </div>

      <div class="sync-details">
        <div class="detail-items">
          <div 
            v-for="(step, index) in syncSteps" 
            :key="step.key"
            class="detail-item"
            :class="{
              'completed': index < syncProgress.completed,
              'current': index === syncProgress.completed,
              'pending': index > syncProgress.completed
            }"
          >
            <i 
              :class="getStepIcon(index)" 
              class="step-icon"
            ></i>
            <span class="step-label">{{ step.label }}</span>
          </div>
        </div>
      </div>

      <div class="sync-footer">
        <p class="sync-note">
          <i class="pi pi-info-circle"></i>
          Diese Daten werden für die Offline-Nutzung gespeichert
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useDataSyncStore } from '~/stores/dataSync'

const dataSyncStore = useDataSyncStore()
const { syncProgress, getProgressPercentage } = storeToRefs(dataSyncStore)

const progressPercentage = computed(() => getProgressPercentage.value)

const syncSteps = [
  { key: 'user', label: 'Benutzerdaten' },
  { key: 'player', label: 'Spielerprofil' },
  { key: 'playerExercises', label: 'Persönliche Übungen' },
  { key: 'exercises', label: 'Alle Übungen' },
  { key: 'trainings', label: 'Trainings' },
  { key: 'methodicalSeries', label: 'Methodische Reihen' },
  { key: 'categories', label: 'Kategorien' },
  { key: 'focusAreas', label: 'Schwerpunkte' },
  { key: 'materials', label: 'Material' }
]

const getStepIcon = (index) => {
  if (index < syncProgress.value.completed) {
    return 'pi pi-check-circle step-completed'
  } else if (index === syncProgress.value.completed) {
    return 'pi pi-spin pi-spinner step-current'
  } else {
    return 'pi pi-circle step-pending'
  }
}
</script>

<style scoped>
.sync-progress-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  backdrop-filter: blur(4px);
}

.sync-progress-modal {
  background: var(--surface-card);
  border-radius: 12px;
  padding: 2rem;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
  max-width: 400px;
  width: 90%;
  max-height: 80vh;
  overflow-y: auto;
}

.sync-header {
  text-align: center;
  margin-bottom: 1.5rem;
}

.sync-icon {
  font-size: 3rem;
  color: var(--primary-color);
  margin-bottom: 1rem;
  animation: bounce 2s infinite;
}

.sync-header h3 {
  margin: 0;
  color: var(--text-color);
  font-size: 1.25rem;
}

.progress-container {
  margin-bottom: 2rem;
}

.sync-progress-bar {
  height: 8px;
  margin-bottom: 0.5rem;
}

.progress-text {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.875rem;
}

.progress-label {
  color: var(--text-color);
  font-weight: 500;
}

.progress-stats {
  color: var(--text-color-secondary);
  font-family: monospace;
}

.sync-details {
  margin-bottom: 1.5rem;
}

.detail-items {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.detail-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.5rem 0;
  transition: all 0.3s ease;
}

.step-icon {
  font-size: 1rem;
  min-width: 1rem;
}

.step-completed .step-icon {
  color: #22c55e;
}

.step-current .step-icon {
  color: var(--primary-color);
}

.step-pending .step-icon {
  color: var(--text-color-secondary);
}

.step-label {
  font-size: 0.875rem;
}

.detail-item.completed .step-label {
  color: var(--text-color);
  font-weight: 500;
}

.detail-item.current .step-label {
  color: var(--primary-color);
  font-weight: 600;
}

.detail-item.pending .step-label {
  color: var(--text-color-secondary);
}

.sync-footer {
  text-align: center;
  border-top: 1px solid var(--surface-border);
  padding-top: 1rem;
}

.sync-note {
  margin: 0;
  font-size: 0.75rem;
  color: var(--text-color-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
}

@keyframes bounce {
  0%, 20%, 50%, 80%, 100% {
    transform: translateY(0);
  }
  40% {
    transform: translateY(-10px);
  }
  60% {
    transform: translateY(-5px);
  }
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.pi-spinner {
  animation: spin 1s linear infinite;
}

@media (max-width: 480px) {
  .sync-progress-modal {
    padding: 1.5rem;
    margin: 1rem;
  }
  
  .sync-icon {
    font-size: 2.5rem;
  }
  
  .sync-header h3 {
    font-size: 1.125rem;
  }
}
</style>