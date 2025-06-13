// Clean IndexedDB interface for offline data storage
class OfflineStorage {
  private db: IDBDatabase | null = null
  private dbName = 'TrainingsplanerDB'
  private version = 5 // Increased to be higher than existing version

  async init() {
    if (this.db) return this.db

    return new Promise<IDBDatabase>((resolve, reject) => {
      // First, check what version exists
      const request = indexedDB.open(this.dbName)
      
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const existingDb = request.result
        const currentVersion = existingDb.version
        existingDb.close()
        
        // Now open with correct version
        const openRequest = indexedDB.open(this.dbName, Math.max(currentVersion, this.version))
        
        openRequest.onerror = () => reject(openRequest.error)
        openRequest.onsuccess = () => {
          this.db = openRequest.result
          resolve(this.db)
        }

        openRequest.onupgradeneeded = (event) => {
          const db = (event.target as IDBOpenDBRequest).result

          // Player data store
          if (!db.objectStoreNames.contains('players')) {
            const playersStore = db.createObjectStore('players', { keyPath: 'id' })
            playersStore.createIndex('documentId', 'documentId', { unique: false })
            console.log('📦 Created players store')
          }

          // Exercises store
          if (!db.objectStoreNames.contains('exercises')) {
            const exercisesStore = db.createObjectStore('exercises', { keyPath: 'id' })
            exercisesStore.createIndex('documentId', 'documentId', { unique: false })
            console.log('📦 Created exercises store')
          }

          // Trainings store
          if (!db.objectStoreNames.contains('trainings')) {
            const trainingsStore = db.createObjectStore('trainings', { keyPath: 'id' })
            trainingsStore.createIndex('documentId', 'documentId', { unique: false })
            console.log('📦 Created trainings store')
          }

          // Pending changes store (for offline modifications)
          if (!db.objectStoreNames.contains('pending_changes')) {
            db.createObjectStore('pending_changes', { keyPath: 'id' })
            console.log('📦 Created pending_changes store')
          }

          // Metadata store
          if (!db.objectStoreNames.contains('metadata')) {
            db.createObjectStore('metadata', { keyPath: 'key' })
            console.log('📦 Created metadata store')
          }

          console.log('📦 IndexedDB upgrade completed to version', db.version)
        }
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
    try {
      const db = await this.init()
      const storeNames = Array.from(db.objectStoreNames)
      
      if (storeNames.length > 0) {
        const transaction = db.transaction(storeNames, 'readwrite')
        
        const promises = storeNames.map(storeName => {
          const store = transaction.objectStore(storeName)
          return store.clear()
        })
        
        await Promise.all(promises)
      }
      
      console.log('🗑️ Cleared all offline data')
    } catch (error) {
      console.error('Error clearing data:', error)
    }
  }

  // Reset database (delete and recreate)
  async resetDatabase() {
    try {
      if (this.db) {
        this.db.close()
        this.db = null
      }
      
      await new Promise<void>((resolve, reject) => {
        const deleteRequest = indexedDB.deleteDatabase(this.dbName)
        deleteRequest.onerror = () => reject(deleteRequest.error)
        deleteRequest.onsuccess = () => {
          console.log('🗑️ Database deleted successfully')
          resolve()
        }
      })
      
      // Reinitialize
      await this.init()
      console.log('✅ Database reset completed')
    } catch (error) {
      console.error('Error resetting database:', error)
    }
  }
}

export const offlineStorage = new OfflineStorage()