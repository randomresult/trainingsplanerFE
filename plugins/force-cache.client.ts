// Force Cache wichtiger Ressourcen nach dem ersten Laden
export default defineNuxtPlugin(() => {
  // Nur im Browser ausführen
  if (process.client) {
    // Warte bis Service Worker aktiviert ist
    setTimeout(async () => {
      await warmupCache()
    }, 2000)
  }
})

async function warmupCache() {
  try {
    console.log('🚀 Warming up cache...')
    
    // Prüfe ob Service Worker verfügbar ist
    if (!('serviceWorker' in navigator)) {
      console.warn('Service Worker not supported')
      return
    }
    
    const registration = await navigator.serviceWorker.ready
    if (!registration.active) {
      console.warn('No active service worker')
      return
    }
    
    // Cache wichtige Seiten durch einfache Fetch-Requests
    const pagesToWarm = [
      '/offline',
      '/player-dashboard',
      '/player-exercises', 
      '/player-trainings',
      '/player-login'
    ]
    
    for (const page of pagesToWarm) {
      try {
        // Einfacher fetch - Service Worker cached automatisch
        await fetch(page, { 
          cache: 'no-cache',
          mode: 'no-cors' 
        })
        console.log('🔥 Warmed up:', page)
      } catch (e) {
        console.warn('Failed to warm up:', page)
      }
    }
    
    console.log('✅ Cache warmup completed!')
    localStorage.setItem('cache-warmed', 'true')
    
  } catch (error) {
    console.error('❌ Cache warmup failed:', error)
  }
}