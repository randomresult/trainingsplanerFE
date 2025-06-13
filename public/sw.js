// Service Worker für Trainingsplaner PWA
const CACHE_NAME = 'trainingsplaner-v1'
const API_CACHE = 'trainingsplaner-api-v1'

// Assets die immer gecacht werden sollen
const STATIC_ASSETS = [
  '/',
  '/offline',
  '/player-dashboard',
  '/player-exercises',
  '/player-trainings',
  '/exercises',
  '/favicon.ico'
]

// API Endpoints die gecacht werden sollen
const CACHEABLE_APIS = [
  '/api/players/',
  '/api/exercises',
  '/api/trainings'
]

// Install Event - Cache static assets
self.addEventListener('install', event => {
  console.log('📦 Service Worker installing...')
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('📦 Caching static assets')
        return cache.addAll(STATIC_ASSETS)
      })
      .then(() => {
        console.log('✅ Service Worker installed')
        return self.skipWaiting()
      })
  )
})

// Activate Event - Clean up old caches
self.addEventListener('activate', event => {
  console.log('🔄 Service Worker activating...')
  
  event.waitUntil(
    caches.keys()
      .then(cacheNames => {
        return Promise.all(
          cacheNames.map(cacheName => {
            if (cacheName !== CACHE_NAME && cacheName !== API_CACHE) {
              console.log('🗑️ Deleting old cache:', cacheName)
              return caches.delete(cacheName)
            }
          })
        )
      })
      .then(() => {
        console.log('✅ Service Worker activated')
        return self.clients.claim()
      })
  )
})

// Fetch Event - Intercept network requests
self.addEventListener('fetch', event => {
  const { request } = event
  const url = new URL(request.url)

  // Handle API requests
  if (url.pathname.startsWith('/api/') || url.origin.includes('trainingsplaner-strapi.onrender.com')) {
    event.respondWith(handleApiRequest(request))
    return
  }

  // Handle static assets
  if (request.method === 'GET') {
    event.respondWith(handleStaticRequest(request))
  }
})

// Handle API requests with cache-first strategy for offline capability
async function handleApiRequest(request) {
  const cache = await caches.open(API_CACHE)
  
  try {
    // Try network first
    console.log('🌐 API Request:', request.url)
    const response = await fetch(request)
    
    if (response.ok) {
      // Cache successful responses
      const isPlayerOrExercise = CACHEABLE_APIs.some(api => request.url.includes(api))
      if (isPlayerOrExercise) {
        console.log('💾 Caching API response:', request.url)
        cache.put(request, response.clone())
      }
    }
    
    return response
  } catch (error) {
    // Network failed, try cache
    console.log('📱 Network failed, trying cache for:', request.url)
    const cachedResponse = await cache.match(request)
    
    if (cachedResponse) {
      console.log('✅ Serving from cache:', request.url)
      return cachedResponse
    }
    
    // If it's a player/exercise request and we have no cache, return offline data
    if (request.url.includes('/api/players/') || request.url.includes('/api/exercises')) {
      return new Response(JSON.stringify({
        data: [],
        meta: { offline: true }
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
    }
    
    throw error
  }
}

// Handle static requests with cache-first strategy
async function handleStaticRequest(request) {
  const cache = await caches.open(CACHE_NAME)
  
  // Try cache first
  const cachedResponse = await cache.match(request)
  if (cachedResponse) {
    return cachedResponse
  }
  
  try {
    // Try network
    const response = await fetch(request)
    
    if (response.ok) {
      // Cache the response
      cache.put(request, response.clone())
    }
    
    return response
  } catch (error) {
    // Network failed, return offline page for navigation requests
    if (request.mode === 'navigate') {
      const offlineResponse = await cache.match('/offline')
      if (offlineResponse) {
        return offlineResponse
      }
    }
    
    throw error
  }
}

// Background Sync for offline actions
self.addEventListener('sync', event => {
  console.log('🔄 Background sync triggered:', event.tag)
  
  if (event.tag === 'player-data-sync') {
    event.waitUntil(syncPlayerData())
  }
})

// Sync offline player data changes
async function syncPlayerData() {
  try {
    console.log('🔄 Starting background sync...')
    
    // Get pending changes from IndexedDB
    const db = await openIndexedDB()
    const transaction = db.transaction(['pending_changes'], 'readonly')
    const store = transaction.objectStore('pending_changes')
    const pendingChanges = await getAllFromStore(store)
    
    console.log('📝 Found', pendingChanges.length, 'pending changes')
    
    for (const change of pendingChanges) {
      try {
        const response = await fetch(change.url, {
          method: change.method,
          headers: {
            'Content-Type': 'application/json',
            'Authorization': change.headers.Authorization
          },
          body: JSON.stringify(change.data)
        })
        
        if (response.ok) {
          // Remove successfully synced change
          const deleteTransaction = db.transaction(['pending_changes'], 'readwrite')
          const deleteStore = deleteTransaction.objectStore('pending_changes')
          await deleteStore.delete(change.id)
          
          console.log('✅ Synced change:', change.id)
        }
      } catch (error) {
        console.error('❌ Failed to sync change:', change.id, error)
      }
    }
    
    console.log('✅ Background sync completed')
  } catch (error) {
    console.error('❌ Background sync failed:', error)
  }
}

// Helper function to open IndexedDB
function openIndexedDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('TrainingsplanerDB', 1)
    
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
    
    request.onupgradeneeded = event => {
      const db = event.target.result
      
      // Create object stores
      if (!db.objectStoreNames.contains('pending_changes')) {
        db.createObjectStore('pending_changes', { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains('player_data')) {
        db.createObjectStore('player_data', { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains('exercises')) {
        db.createObjectStore('exercises', { keyPath: 'id' })
      }
    }
  })
}

// Helper function to get all items from store
function getAllFromStore(store) {
  return new Promise((resolve, reject) => {
    const request = store.getAll()
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
  })
}

// Message handling for manual sync
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SYNC_NOW') {
    console.log('🔄 Manual sync requested')
    syncPlayerData()
  }
  
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})