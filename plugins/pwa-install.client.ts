// PWA Installation und Service Worker Management
export default defineNuxtPlugin(async () => {
  if ('serviceWorker' in navigator) {
    try {
      // Registriere Service Worker sofort
      const registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/',
        updateViaCache: 'none'
      })
      
      console.log('📦 Service Worker registered:', registration.scope)
      
      // Force update des Service Workers
      if (registration.waiting) {
        registration.waiting.postMessage({ type: 'SKIP_WAITING' })
      }
      
      // Höre auf Service Worker Updates
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing
        if (newWorker) {
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              console.log('🔄 New service worker available, reloading...')
              window.location.reload()
            }
          })
        }
      })
      
      // Cache wichtige Seiten sofort nach Registration
      await cacheImportantPages()
      
    } catch (error) {
      console.warn('Service Worker registration failed:', error)
    }
  }
  
  // Install prompt handling
  let deferredPrompt: any = null
  
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferredPrompt = e
    console.log('💾 PWA install prompt available')
    
    // Zeige Install-Button nach 10 Sekunden
    setTimeout(() => {
      showInstallPrompt()
    }, 10000)
  })
  
  async function showInstallPrompt() {
    if (deferredPrompt && !localStorage.getItem('pwa-install-dismissed')) {
      try {
        const result = await deferredPrompt.prompt()
        console.log('Install prompt result:', result.outcome)
        deferredPrompt = null
      } catch (error) {
        console.log('Install prompt error:', error)
      }
    }
  }
  
  // Cache wichtige Seiten
  async function cacheImportantPages() {
    try {
      const cache = await caches.open('pages-precache-v1')
      const pagesToCache = [
        '/',
        '/offline',
        '/player-dashboard', 
        '/player-exercises',
        '/player-trainings',
        '/player-login',
        '/login'
      ]
      
      for (const page of pagesToCache) {
        try {
          const response = await fetch(page, { cache: 'no-cache' })
          if (response.ok) {
            await cache.put(page, response)
            console.log('📄 Cached page:', page)
          }
        } catch (error) {
          console.warn('Failed to cache page:', page, error)
        }
      }
    } catch (error) {
      console.warn('Page caching failed:', error)
    }
  }
})