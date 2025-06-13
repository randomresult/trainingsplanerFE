import { defineStore } from 'pinia'

interface SyncProgress {
  total: number
  completed: number
  current: string
  isLoading: boolean
}

export const useDataSyncStore = defineStore('dataSync', () => {
  const syncProgress = ref<SyncProgress>({
    total: 0,
    completed: 0,
    current: '',
    isLoading: false
  })

  const syncSteps = [
    { key: 'user', label: 'Benutzerdaten laden...' },
    { key: 'player', label: 'Spielerprofil laden...' },
    { key: 'playerExercises', label: 'Persönliche Übungen laden...' },
    { key: 'exercises', label: 'Alle Übungen laden...' },
    { key: 'trainings', label: 'Trainings laden...' },
    { key: 'methodicalSeries', label: 'Methodische Reihen laden...' },
    { key: 'categories', label: 'Kategorien laden...' },
    { key: 'focusAreas', label: 'Schwerpunkte laden...' },
    { key: 'materials', label: 'Material laden...' }
  ]

  const startSync = () => {
    syncProgress.value = {
      total: syncSteps.length,
      completed: 0,
      current: syncSteps[0].label,
      isLoading: true
    }
  }

  const updateProgress = (stepKey: string) => {
    const stepIndex = syncSteps.findIndex(step => step.key === stepKey)
    if (stepIndex !== -1) {
      syncProgress.value.completed = stepIndex + 1
      
      if (stepIndex + 1 < syncSteps.length) {
        syncProgress.value.current = syncSteps[stepIndex + 1].label
      } else {
        syncProgress.value.current = 'Fertig!'
        syncProgress.value.isLoading = false
      }
    }
  }

  const finishSync = () => {
    syncProgress.value.completed = syncProgress.value.total
    syncProgress.value.current = 'Fertig!'
    syncProgress.value.isLoading = false
  }

  const getProgressPercentage = computed(() => {
    if (syncProgress.value.total === 0) return 0
    return Math.round((syncProgress.value.completed / syncProgress.value.total) * 100)
  })

  return {
    syncProgress: readonly(syncProgress),
    getProgressPercentage,
    startSync,
    updateProgress,
    finishSync
  }
})