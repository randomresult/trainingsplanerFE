// Clean IndexedDB interface for offline data storage
class OfflineStorage {
  private db: IDBDatabase | null = null
  private dbName = 'TrainingsplanerDB'
  private version = 1

  async init() {
    if (this.db) return this.db

    return new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version)

      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        this.db = request.result
        resolve(this.db)
      }

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result

        // Player data store
        if (!db.objectStoreNames.contains('players')) {
          const playersStore = db.createObjectStore('players', { keyPath: 'id' })
          playersStore.createIndex('documentId', 'documentId', { unique: false })
        }

        // Exercises store
        if (!db.objectStoreNames.contains('exercises')) {
          const exercisesStore = db.createObjectStore('exercises', { keyPath: 'id' })
          exercisesStore.createIndex('documentId', 'documentId', { unique: false })
        }

        // Trainings store
        if (!db.objectStoreNames.contains('trainings')) {
          const trainingsStore = db.createObjectStore('trainings', { keyPath: 'id' })
          trainingsStore.createIndex('documentId', 'documentId', { unique: false })
        }

        // Pending changes store (for offline modifications)
        if (!db.objectStoreNames.contains('pending_changes')) {
          db.createObjectStore('pending_changes', { keyPath: 'id' })
        }

        // Metadata store
        if (!db.objectStoreNames.contains('metadata')) {
          db.createObjectStore('metadata', { keyPath: 'key' })
        }

        console.log('📦 IndexedDB stores created')
      }
    })
  }

  // Store player data
  async storePlayer(player: any) {
    const db = await this.init()
    const transaction = db.transaction(['players'], 'readwrite')
    const store = transaction.objectStore('players')
    
    await store.put({
      ...player,
      _lastUpdated: Date.now()
    })
    
    console.log('💾 Stored player:', player.id)
  }

  // Get player data
  async getPlayer(playerId: string) {
    const db = await this.init()
    const transaction = db.transaction(['players'], 'readonly')
    const store = transaction.objectStore('players')
    
    return new Promise<any>((resolve, reject) => {
      const request = store.get(playerId)
      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve(request.result)
    })
  }

  // Store exercises
  async storeExercises(exercises: any[]) {
    const db = await this.init()
    const transaction = db.transaction(['exercises'], 'readwrite')
    const store = transaction.objectStore('exercises')
    
    for (const exercise of exercises) {
      await store.put({
        ...exercise,
        _lastUpdated: Date.now()
      })
    }
    
    console.log('💾 Stored', exercises.length, 'exercises')
  }

  // Get all exercises
  async getExercises() {
    const db = await this.init()
    const transaction = db.transaction(['exercises'], 'readonly')
    const store = transaction.objectStore('exercises')
    
    return new Promise<any[]>((resolve, reject) => {
      const request = store.getAll()
      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve(request.result || [])
    })
  }

  // Add pending change for offline sync
  async addPendingChange(change: {
    url: string
    method: string
    data: any
    headers: any
  }) {
    const db = await this.init()
    const transaction = db.transaction(['pending_changes'], 'readwrite')
    const store = transaction.objectStore('pending_changes')
    
    const changeRecord = {
      id: `${Date.now()}-${Math.random()}`,
      ...change,
      timestamp: Date.now()
    }
    
    await store.add(changeRecord)
    
    console.log('📝 Added pending change:', changeRecord.id)
    
    // Register for background sync if supported
    if ('serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype) {
      const registration = await navigator.serviceWorker.ready
      await registration.sync.register('player-data-sync')
    }
    
    return changeRecord.id
  }

  // Get all pending changes
  async getPendingChanges() {
    const db = await this.init()
    const transaction = db.transaction(['pending_changes'], 'readonly')
    const store = transaction.objectStore('pending_changes')
    
    return new Promise<any[]>((resolve, reject) => {
      const request = store.getAll()
      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve(request.result || [])
    })
  }

  // Remove synced change
  async removePendingChange(changeId: string) {
    const db = await this.init()
    const transaction = db.transaction(['pending_changes'], 'readwrite')
    const store = transaction.objectStore('pending_changes')
    
    await store.delete(changeId)
    console.log('✅ Removed synced change:', changeId)
  }

  // Update metadata
  async setMetadata(key: string, value: any) {
    const db = await this.init()
    const transaction = db.transaction(['metadata'], 'readwrite')
    const store = transaction.objectStore('metadata')
    
    await store.put({ key, value, timestamp: Date.now() })
  }

  // Get metadata
  async getMetadata(key: string) {
    const db = await this.init()
    const transaction = db.transaction(['metadata'], 'readonly')
    const store = transaction.objectStore('metadata')
    
    return new Promise<any>((resolve, reject) => {
      const request = store.get(key)
      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve(request.result?.value)
    })
  }

  // Clear all data (for logout)
  async clearAll() {
    const db = await this.init()
    const transaction = db.transaction(['players', 'exercises', 'trainings', 'pending_changes'], 'readwrite')
    
    await Promise.all([
      transaction.objectStore('players').clear(),
      transaction.objectStore('exercises').clear(),
      transaction.objectStore('trainings').clear(),
      transaction.objectStore('pending_changes').clear()
    ])
    
    console.log('🗑️ Cleared all offline data')
  }
}

export const offlineStorage = new OfflineStorage()