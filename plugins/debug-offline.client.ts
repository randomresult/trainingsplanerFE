// Debug Plugin für Offline-Daten
export default defineNuxtPlugin(() => {
  if (process.client) {
    // Debug-Funktionen global verfügbar machen
    (window as any).debugOffline = {
      async checkIndexedDB() {
        try {
          const { offlineStorage } = await import('~/services/offline-storage')
          
          console.log('=== IndexedDB Debug ===')
          
          // Check players
          const players = await offlineStorage.getPlayer('any')
          console.log('Players in DB:', players)
          
          // Check exercises  
          const exercises = await offlineStorage.getExercises()
          console.log('Exercises in DB:', exercises?.length || 0, exercises)
          
          // Check trainings
          const trainings = await offlineStorage.getTrainings()
          console.log('Trainings in DB:', trainings?.length || 0, trainings)
          
          // Check pending changes
          const pending = await offlineStorage.getPendingChanges()
          console.log('Pending changes:', pending?.length || 0, pending)
          
          console.log('=== End Debug ===')
          
          return {
            players,
            exercises: exercises?.length || 0,
            trainings: trainings?.length || 0,
            pending: pending?.length || 0
          }
        } catch (error) {
          console.error('Debug error:', error)
          return { error: error.message }
        }
      },
      
      async testPWAAPI() {
        try {
          const { pwaApi } = await import('~/services/pwa-api')
          const { useAuthStore } = await import('~/stores/auth')
          
          const authStore = useAuthStore()
          console.log('=== PWA API Test ===')
          console.log('Auth user:', authStore.user)
          console.log('Player ID:', authStore.user?.player?.documentId)
          console.log('Online status:', navigator.onLine)
          
          if (authStore.user?.player?.documentId) {
            const result = await pwaApi.getPlayer(authStore.user.player.documentId)
            console.log('PWA API Result:', result)
            return result
          } else {
            console.log('No player ID available')
            return null
          }
        } catch (error) {
          console.error('PWA API Test error:', error)
          return { error: error.message }
        }
      },
      
      async clearCache() {
        try {
          const { offlineStorage } = await import('~/services/offline-storage')
          await offlineStorage.clearAll()
          console.log('✅ Cache cleared')
        } catch (error) {
          console.error('Clear cache error:', error)
        }
      }
    }
    
    console.log('🔧 Debug tools available:')
    console.log('- window.debugOffline.checkIndexedDB()')
    console.log('- window.debugOffline.testPWAAPI()')  
    console.log('- window.debugOffline.clearCache()')
  }
})