// Force Cache wichtiger Ressourcen nach dem ersten Laden
export default defineNuxtPlugin(async () => {
  // Warte bis die Seite vollständig geladen ist
  if (typeof window !== 'undefined') {
    window.addEventListener('load', async () => {
      await forceCacheEverything()
    })
  }
})

async function forceCacheEverything() {
  try {
    console.log('🚀 Starting aggressive caching...')
    
    // Cache 1: Static assets
    const staticCache = await caches.open('static-v1')
    const staticResources = [
      '/',
      '/offline',
      '/favicon.ico',
      '/manifest.json'
    ]
    
    for (const resource of staticResources) {
      try {
        const response = await fetch(resource)
        if (response.ok) {
          await staticCache.put(resource, response)
          console.log('📦 Cached static:', resource)
        }
      } catch (e) {
        console.warn('Failed to cache static resource:', resource)
      }
    }
    
    // Cache 2: Important pages
    const pageCache = await caches.open('pages-v1')
    const pages = [
      '/player-dashboard',
      '/player-exercises', 
      '/player-trainings',
      '/player-login',
      '/login'
    ]
    
    for (const page of pages) {
      try {
        const response = await fetch(page, { cache: 'no-cache' })
        if (response.ok) {
          await pageCache.put(page, response)
          console.log('📄 Cached page:', page)
        }
      } catch (e) {
        console.warn('Failed to cache page:', page)
      }
    }
    
    // Cache 3: Nuxt assets (CSS/JS)
    const assetCache = await caches.open('assets-v1')
    const scripts = document.querySelectorAll('script[src]')
    const links = document.querySelectorAll('link[rel="stylesheet"]')
    
    // Cache alle geladenen Scripts
    for (const script of scripts) {
      const src = (script as HTMLScriptElement).src
      if (src && src.includes('/_nuxt/')) {
        try {
          const response = await fetch(src)
          if (response.ok) {
            await assetCache.put(src, response)
            console.log('📦 Cached script:', src)
          }
        } catch (e) {
          console.warn('Failed to cache script:', src)
        }
      }
    }
    
    // Cache alle geladenen Stylesheets
    for (const link of links) {
      const href = (link as HTMLLinkElement).href
      if (href && href.includes('/_nuxt/')) {
        try {
          const response = await fetch(href)
          if (response.ok) {
            await assetCache.put(href, response)
            console.log('📦 Cached stylesheet:', href)
          }
        } catch (e) {
          console.warn('Failed to cache stylesheet:', href)
        }
      }
    }
    
    console.log('✅ Aggressive caching completed!')
    
    // Setze Flag dass Caching abgeschlossen ist
    localStorage.setItem('app-cached', 'true')
    
  } catch (error) {
    console.error('❌ Aggressive caching failed:', error)
  }
}