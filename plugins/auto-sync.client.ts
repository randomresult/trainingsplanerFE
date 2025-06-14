// Automatic sync when going online
export default defineNuxtPlugin(() => {
  if (process.client) {
    let isProcessing = false
    
    const handleOnline = async () => {
      if (isProcessing) return
      isProcessing = true
      
      try {
        console.log('🌐 Network connection restored - checking for pending changes')
        
        const { pwaApi } = await import('~/services/pwa-api')
        const syncStatus = await pwaApi.getSyncStatus()
        
        if (syncStatus.hasPendingChanges) {
          console.log('🔄 Found', syncStatus.pendingCount, 'pending changes - starting sync')
          await pwaApi.processPendingChanges()
          console.log('✅ Auto-sync completed')
        } else {
          console.log('✅ No pending changes to sync')
        }
      } catch (error) {
        console.error('❌ Auto-sync failed:', error)
      } finally {
        isProcessing = false
      }
    }
    
    // Listen for online events
    window.addEventListener('online', handleOnline)
    
    // Also check on page focus (in case network status changed while app was in background)
    window.addEventListener('focus', () => {
      if (navigator.onLine) {
        setTimeout(handleOnline, 1000) // Small delay to ensure network is really ready
      }
    })
    
    console.log('🔄 Auto-sync plugin loaded')
  }
})