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

          // Methodical series store
          if (!db.objectStoreNames.contains('methodical_series')) {
            const methodicalStore = db.createObjectStore('methodical_series', { keyPath: 'id' })
            methodicalStore.createIndex('documentId', 'documentId', { unique: false })
            console.log('📦 Created methodical_series store')
          }

          // Categories store
          if (!db.objectStoreNames.contains('categories')) {
            const categoriesStore = db.createObjectStore('categories', { keyPath: 'id' })
            categoriesStore.createIndex('documentId', 'documentId', { unique: false })
            console.log('📦 Created categories store')
          }

          // Focus areas store
          if (!db.objectStoreNames.contains('focusareas')) {
            const focusareasStore = db.createObjectStore('focusareas', { keyPath: 'id' })
            focusareasStore.createIndex('documentId', 'documentId', { unique: false })
            console.log('📦 Created focusareas store')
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
    try {
      const db = await this.init()
      
      // Use documentId as the primary key for Strapi v5 compatibility
      const playerId = player.documentId || player.id
      if (!playerId) {
        console.error('Player has no valid ID:', player)
        return
      }
      
      const transaction = db.transaction(['players'], 'readwrite')
      const store = transaction.objectStore('players')
      
      // Clean player data to avoid DataCloneError
      const playerData = {
        id: playerId,
        documentId: player.documentId || playerId,
        Name: player.Name || '',
        firstname: player.firstname || '',
        QTTR: player.QTTR || null,
        dateofbirth: player.dateofbirth || null,
        playerlevel: player.playerlevel ? {
          id: player.playerlevel.id,
          Name: player.playerlevel.Name
        } : null,
        teams: Array.isArray(player.teams) ? player.teams.map(team => ({
          id: team.id,
          Name: team.Name,
          documentId: team.documentId
        })) : [],
        traininggroups: Array.isArray(player.traininggroups) ? player.traininggroups.map(group => ({
          id: group.id,
          Name: group.Name,
          documentId: group.documentId
        })) : [],
        individualExercises: Array.isArray(player.individualExercises) ? player.individualExercises.map(exercise => ({
          id: exercise.id,
          documentId: exercise.documentId,
          Name: exercise.Name || '',
          Description: exercise.Description || '',
          Minutes: exercise.Minutes || null,
          categories: Array.isArray(exercise.categories) ? exercise.categories.map(cat => ({
            id: cat.id,
            Name: cat.Name,
            documentId: cat.documentId
          })) : [],
          focusareas: Array.isArray(exercise.focusareas) ? exercise.focusareas.map(focus => ({
            id: focus.id,
            Name: focus.Name,
            documentId: focus.documentId
          })) : [],
          Steps: Array.isArray(exercise.Steps) ? exercise.Steps.map(step => ({
            id: step.id,
            Description: step.Description || ''
          })) : []
        })) : [],
        trainings: Array.isArray(player.trainings) ? player.trainings.map(training => ({
          id: training.id,
          documentId: training.documentId,
          Name: training.Name || '',
          Description: training.Description || '',
          Date: training.Date || null,
          training_status: training.training_status || 'draft'
        })) : [],
        Material: Array.isArray(player.Material) ? player.Material.map(material => ({
          __component: 'material.racket',
          Racket: material.Racket || '',
          Rubberfront: material.Rubberfront || '',
          Rubberback: material.Rubberback || ''
        })) : [],
        _lastUpdated: Date.now(),
        _pendingSync: player._pendingSync || false,
        _lastModified: player._lastModified || Date.now()
      }
      
      await new Promise<void>((resolve, reject) => {
        const request = store.put(playerData) // Don't provide key - using in-line key (keyPath: 'id')
        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
      })
      
      console.log('💾 Stored player:', playerId)
    } catch (error) {
      console.error('Error storing player:', error)
    }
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
    try {
      const db = await this.init()
      const transaction = db.transaction(['exercises'], 'readwrite')
      const store = transaction.objectStore('exercises')
      
      for (const exercise of exercises) {
        const exerciseId = exercise.id || exercise.documentId
        if (!exerciseId) {
          console.warn('Exercise has no valid ID, skipping:', exercise)
          continue
        }
        
        const exerciseData = {
          ...exercise,
          id: exerciseId, // Ensure id is set
          _lastUpdated: Date.now()
        }
        
        await new Promise<void>((resolve, reject) => {
          const request = store.put(exerciseData) // Don't provide key - using in-line key (keyPath: 'id')
          request.onsuccess = () => resolve()
          request.onerror = () => reject(request.error)
        })
      }
      
      console.log('💾 Stored', exercises.length, 'exercises')
    } catch (error) {
      console.error('Error storing exercises:', error)
    }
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

  // Store trainings
  async storeTrainings(trainings: any[]) {
    try {
      const db = await this.init()
      const transaction = db.transaction(['trainings'], 'readwrite')
      const store = transaction.objectStore('trainings')
      
      for (const training of trainings) {
        const trainingId = training.documentId || training.id
        if (!trainingId) {
          console.warn('Training has no valid ID, skipping:', training)
          continue
        }
        
        const trainingData = {
          ...training,
          id: trainingId,
          _lastUpdated: Date.now()
        }
        
        await new Promise<void>((resolve, reject) => {
          const request = store.put(trainingData) // Don't provide key - using in-line key (keyPath: 'id')
          request.onsuccess = () => resolve()
          request.onerror = () => reject(request.error)
        })
      }
      
      console.log('💾 Stored', trainings.length, 'trainings')
    } catch (error) {
      console.error('Error storing trainings:', error)
    }
  }

  // Get all trainings
  async getTrainings() {
    try {
      const db = await this.init()
      const transaction = db.transaction(['trainings'], 'readonly')
      const store = transaction.objectStore('trainings')
      
      return new Promise<any[]>((resolve, reject) => {
        const request = store.getAll()
        request.onerror = () => reject(request.error)
        request.onsuccess = () => resolve(request.result || [])
      })
    } catch (error) {
      console.error('Error getting trainings:', error)
      return []
    }
  }

  // Store methodical series
  async storeMethodicalSeries(series: any[]) {
    try {
      const db = await this.init()
      const transaction = db.transaction(['methodical_series'], 'readwrite')
      const store = transaction.objectStore('methodical_series')
      
      for (const item of series) {
        const itemId = item.documentId || item.id
        if (!itemId) {
          console.warn('Methodical series has no valid ID, skipping:', item)
          continue
        }
        
        const itemData = {
          ...item,
          id: itemId,
          _lastUpdated: Date.now()
        }
        
        await new Promise<void>((resolve, reject) => {
          const request = store.put(itemData) // Don't provide key - using in-line key (keyPath: 'id')
          request.onsuccess = () => resolve()
          request.onerror = () => reject(request.error)
        })
      }
      
      console.log('💾 Stored', series.length, 'methodical series')
    } catch (error) {
      console.error('Error storing methodical series:', error)
    }
  }

  // Get all methodical series
  async getMethodicalSeries() {
    try {
      const db = await this.init()
      const transaction = db.transaction(['methodical_series'], 'readonly')
      const store = transaction.objectStore('methodical_series')
      
      return new Promise<any[]>((resolve, reject) => {
        const request = store.getAll()
        request.onerror = () => reject(request.error)
        request.onsuccess = () => resolve(request.result || [])
      })
    } catch (error) {
      console.error('Error getting methodical series:', error)
      return []
    }
  }

  // Store categories
  async storeCategories(categories: any[]) {
    try {
      const db = await this.init()
      const transaction = db.transaction(['categories'], 'readwrite')
      const store = transaction.objectStore('categories')
      
      for (const category of categories) {
        const categoryId = category.documentId || category.id
        if (!categoryId) {
          console.warn('Category has no valid ID, skipping:', category)
          continue
        }
        
        const categoryData = {
          ...category,
          id: categoryId,
          _lastUpdated: Date.now()
        }
        
        await new Promise<void>((resolve, reject) => {
          const request = store.put(categoryData) // Don't provide key - using in-line key (keyPath: 'id')
          request.onsuccess = () => resolve()
          request.onerror = () => reject(request.error)
        })
      }
      
      console.log('💾 Stored', categories.length, 'categories')
    } catch (error) {
      console.error('Error storing categories:', error)
    }
  }

  // Get all categories
  async getCategories() {
    try {
      const db = await this.init()
      const transaction = db.transaction(['categories'], 'readonly')
      const store = transaction.objectStore('categories')
      
      return new Promise<any[]>((resolve, reject) => {
        const request = store.getAll()
        request.onerror = () => reject(request.error)
        request.onsuccess = () => resolve(request.result || [])
      })
    } catch (error) {
      console.error('Error getting categories:', error)
      return []
    }
  }

  // Store focus areas
  async storeFocusAreas(focusAreas: any[]) {
    try {
      const db = await this.init()
      const transaction = db.transaction(['focusareas'], 'readwrite')
      const store = transaction.objectStore('focusareas')
      
      for (const focusArea of focusAreas) {
        const focusAreaId = focusArea.documentId || focusArea.id
        if (!focusAreaId) {
          console.warn('Focus area has no valid ID, skipping:', focusArea)
          continue
        }
        
        const focusAreaData = {
          ...focusArea,
          id: focusAreaId,
          _lastUpdated: Date.now()
        }
        
        await new Promise<void>((resolve, reject) => {
          const request = store.put(focusAreaData) // Don't provide key - using in-line key (keyPath: 'id')
          request.onsuccess = () => resolve()
          request.onerror = () => reject(request.error)
        })
      }
      
      console.log('💾 Stored', focusAreas.length, 'focus areas')
    } catch (error) {
      console.error('Error storing focus areas:', error)
    }
  }

  // Get all focus areas
  async getFocusAreas() {
    try {
      const db = await this.init()
      const transaction = db.transaction(['focusareas'], 'readonly')
      const store = transaction.objectStore('focusareas')
      
      return new Promise<any[]>((resolve, reject) => {
        const request = store.getAll()
        request.onerror = () => reject(request.error)
        request.onsuccess = () => resolve(request.result || [])
      })
    } catch (error) {
      console.error('Error getting focus areas:', error)
      return []
    }
  }

  // Add pending change for offline sync
  async addPendingChange(change: {
    url: string
    method: string
    data: any
    headers: any
  }) {
    try {
      const db = await this.init()
      
      // Check if pending_changes store exists
      if (!db.objectStoreNames.contains('pending_changes')) {
        console.warn('pending_changes store does not exist')
        return null
      }
      
      const transaction = db.transaction(['pending_changes'], 'readwrite')
      const store = transaction.objectStore('pending_changes')
      
      const changeRecord = {
        id: `${Date.now()}-${Math.random()}`,
        ...change,
        timestamp: Date.now()
      }
      
      await new Promise<void>((resolve, reject) => {
        const request = store.add(changeRecord)
        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
      })
      
      console.log('📝 Added pending change:', changeRecord.id)
      
      // Register for background sync if supported
      if ('serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype) {
        try {
          const registration = await navigator.serviceWorker.ready
          await registration.sync.register('player-data-sync')
        } catch (syncError) {
          console.warn('Background sync registration failed:', syncError)
        }
      }
      
      return changeRecord.id
    } catch (error) {
      console.error('Error adding pending change:', error)
      return null
    }
  }

  // Get all pending changes
  async getPendingChanges() {
    try {
      const db = await this.init()
      
      // Check if pending_changes store exists
      if (!db.objectStoreNames.contains('pending_changes')) {
        console.warn('pending_changes store does not exist, returning empty array')
        return []
      }
      
      const transaction = db.transaction(['pending_changes'], 'readonly')
      const store = transaction.objectStore('pending_changes')
      
      return new Promise<any[]>((resolve, reject) => {
        const request = store.getAll()
        request.onerror = () => reject(request.error)
        request.onsuccess = () => resolve(request.result || [])
      })
    } catch (error) {
      console.error('Error getting pending changes:', error)
      return []
    }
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

  // Validate and repair database if needed
  async validateDatabase() {
    try {
      const db = await this.init()
      const requiredStores = ['players', 'exercises', 'trainings', 'methodical_series', 'categories', 'focusareas', 'pending_changes', 'metadata']
      const existingStores = Array.from(db.objectStoreNames)
      
      const missingStores = requiredStores.filter(store => !existingStores.includes(store))
      
      if (missingStores.length > 0) {
        console.warn('Missing object stores:', missingStores)
        console.log('Database needs reset to create missing stores')
        await this.resetDatabase()
        return false
      }
      
      return true
    } catch (error) {
      console.error('Database validation failed:', error)
      console.log('Resetting database due to validation failure')
      await this.resetDatabase()
      return false
    }
  }
}

export const offlineStorage = new OfflineStorage()