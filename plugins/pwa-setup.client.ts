export default defineNuxtPlugin(() => {
  if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
    // Register Service Worker
    navigator.serviceWorker.register('/sw.js')
      .then(registration => {
        console.log('✅ Service Worker registered:', registration.scope)
        
        // Listen for updates
        registration.addEventListener('updatefound', () => {
          console.log('🔄 Service Worker update found')
          
          const newWorker = registration.installing
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                console.log('📱 New Service Worker available - asking to update')
                
                // Show update notification
                if (confirm('Eine neue Version der App ist verfügbar. Jetzt aktualisieren?')) {
                  newWorker.postMessage({ type: 'SKIP_WAITING' })
                  window.location.reload()
                }
              }
            })
          }
        })
      })
      .catch(error => {
        console.error('❌ Service Worker registration failed:', error)
      })

    // Listen for service worker messages
    navigator.serviceWorker.addEventListener('message', event => {
      if (event.data?.type === 'SYNC_COMPLETE') {
        console.log('✅ Background sync completed')
        // Could show a toast notification here
      }
    })

    // PWA Install Prompt
    let deferredPrompt: any = null

    window.addEventListener('beforeinstallprompt', (e) => {
      console.log('📱 PWA Install prompt available')
      e.preventDefault()
      deferredPrompt = e
      
      // Show custom install button or banner
      showInstallPrompt()
    })

    function showInstallPrompt() {
      // Create a subtle install banner
      if (document.querySelector('.pwa-install-banner')) return

      const banner = document.createElement('div')
      banner.className = 'pwa-install-banner'
      banner.innerHTML = `
        <div style="
          position: fixed;
          bottom: 20px;
          left: 20px;
          right: 20px;
          background: #1976d2;
          color: white;
          padding: 16px;
          border-radius: 8px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.3);
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-family: sans-serif;
        ">
          <div>
            <div style="font-weight: 600;">📱 App installieren</div>
            <div style="font-size: 14px; opacity: 0.9;">Für bessere Offline-Nutzung</div>
          </div>
          <div>
            <button class="install-btn" style="
              background: white;
              color: #1976d2;
              border: none;
              padding: 8px 16px;
              border-radius: 4px;
              font-weight: 600;
              margin-right: 8px;
              cursor: pointer;
            ">Installieren</button>
            <button class="dismiss-btn" style="
              background: transparent;
              color: white;
              border: 1px solid rgba(255,255,255,0.3);
              padding: 8px 12px;
              border-radius: 4px;
              cursor: pointer;
            ">Später</button>
          </div>
        </div>
      `

      banner.querySelector('.install-btn')?.addEventListener('click', async () => {
        if (deferredPrompt) {
          deferredPrompt.prompt()
          const result = await deferredPrompt.userChoice
          console.log('PWA Install result:', result.outcome)
          deferredPrompt = null
        }
        banner.remove()
      })

      banner.querySelector('.dismiss-btn')?.addEventListener('click', () => {
        banner.remove()
        // Don't show again for 7 days
        localStorage.setItem('pwa-install-dismissed', String(Date.now() + 7 * 24 * 60 * 60 * 1000))
      })

      // Only show if not dismissed recently
      const dismissed = localStorage.getItem('pwa-install-dismissed')
      if (!dismissed || Date.now() > parseInt(dismissed)) {
        document.body.appendChild(banner)
        
        // Auto-hide after 10 seconds
        setTimeout(() => {
          if (banner.parentNode) {
            banner.remove()
          }
        }, 10000)
      }
    }

    // Handle app installed
    window.addEventListener('appinstalled', () => {
      console.log('✅ PWA installed successfully')
      deferredPrompt = null
      
      // Remove any install banners
      document.querySelector('.pwa-install-banner')?.remove()
    })
  }

  // Global offline data management
  return {
    provide: {
      trainingsApp: {
        // Manual sync trigger
        syncNow: () => {
          if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
            navigator.serviceWorker.controller.postMessage({ type: 'SYNC_NOW' })
          }
        },
        
        // Check if app is installed
        isInstalled: () => {
          return window.matchMedia && window.matchMedia('(display-mode: standalone)').matches
        },
        
        // Force install prompt
        showInstallPrompt: () => {
          if (deferredPrompt) {
            deferredPrompt.prompt()
          }
        }
      }
    }
  }
})