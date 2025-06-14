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
          console.log('Auth token:', authStore.token ? 'exists' : 'missing')
          
          if (authStore.user?.player?.documentId) {
            // Test with the exact populate parameters used in player dashboard
            const populateString = 'populate[trainings][populate][exercises][populate][categories]=true&populate[trainings][populate][exercises][populate][focusareas]=true&populate[trainings][populate][exercises][populate][Steps]=true&populate[trainings][populate][clubs]=true&populate[trainings][populate][players]=true&populate[trainings][sort][0]=Date:desc&populate[Material]=true&populate[playerlevel]=true&populate[teams]=true&populate[traininggroups]=true&populate[individualExercises][populate][categories]=true&populate[individualExercises][populate][focusareas]=true'
            
            console.log('🔍 Testing with populate parameters:', populateString)
            const result = await pwaApi.getPlayer(authStore.user.player.documentId, populateString)
            console.log('PWA API Result:', result)
            
            if (result?.data) {
              console.log('📊 Data analysis:')
              console.log('- Individual exercises:', result.data.individualExercises?.length || 0, result.data.individualExercises)
              console.log('- Trainings:', result.data.trainings?.length || 0)
              console.log('- Material:', result.data.Material?.length || 0)
              console.log('- Offline mode:', result.data._offline || false)
              console.log('- No cache mode:', result.data._noCache || false)
              
              if (!result.data.individualExercises || result.data.individualExercises.length === 0) {
                console.warn('⚠️ ISSUE FOUND: No individualExercises in player data!')
                console.log('🔍 Full player object keys:', Object.keys(result.data))
                console.log('🔍 Full player data:', result.data)
              }
            }
            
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
      
      async testDirectAPI() {
        try {
          const { api } = await import('~/services/api')
          const { useAuthStore } = await import('~/stores/auth')
          
          const authStore = useAuthStore()
          console.log('=== Direct API Test ===')
          
          if (authStore.user?.player?.documentId) {
            console.log('Testing direct API call...')
            const result = await api.get(`/players/${authStore.user.player.documentId}`)
            console.log('Direct API Result:', result)
            return result
          } else {
            console.log('No player ID for direct test')
            return null
          }
        } catch (error) {
          console.error('Direct API Test error:', error)
          return { error: error.message, status: error.status }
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
    console.log('- window.debugOffline.testDirectAPI()')
    console.log('- window.debugOffline.clearCache()')
  }
})