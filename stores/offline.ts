import { defineStore } from 'pinia'

interface SyncItem {
  id: string
  type: 'create' | 'update' | 'delete'
  endpoint: string
  data: any
  timestamp: number
}

export const useOfflineStore = defineStore('offline', () => {
  const isOnline = ref(navigator?.onLine ?? true)
  const isSyncing = ref(false)
  const lastSyncTime = ref<Date | null>(null)
  const syncQueue = ref<SyncItem[]>([])

  const { $offlineStorage } = useNuxtApp()

  // Network status detection
  const updateOnlineStatus = () => {
    isOnline.value = navigator.onLine
    if (isOnline.value && syncQueue.value.length > 0) {
      syncData()
    }
  }

  onMounted(() => {
    window.addEventListener('online', updateOnlineStatus)
    window.addEventListener('offline', updateOnlineStatus)
    loadSyncQueue()
  })

  // Load sync queue from storage
  const loadSyncQueue = async () => {
    try {
      const queue = await $offlineStorage.syncQueue.getItem('queue')
      if (queue) {
        syncQueue.value = queue
      }
    } catch (error) {
      console.error('Error loading sync queue:', error)
    }
  }

  // Save sync queue to storage
  const saveSyncQueue = async () => {
    try {
      // Convert sync queue to plain objects to avoid DataClone errors
      const serializedQueue = syncQueue.value.map(item => ({
        id: item.id,
        type: item.type,
        endpoint: item.endpoint,
        data: JSON.parse(JSON.stringify(item.data)), // Deep clone to plain object
        timestamp: item.timestamp
      }))
      await $offlineStorage.syncQueue.setItem('queue', serializedQueue)
    } catch (error) {
      console.error('Error saving sync queue:', error)
    }
  }

  // Add item to sync queue
  const addToSyncQueue = (item: Omit<SyncItem, 'timestamp'>) => {
    const syncItem: SyncItem = {
      ...item,
      timestamp: Date.now()
    }
    syncQueue.value.push(syncItem)
    saveSyncQueue()
  }

  // Sync data with server
  const syncData = async () => {
    if (!isOnline.value || isSyncing.value || syncQueue.value.length === 0) {
      return
    }

    isSyncing.value = true
    
    try {
      const { $api } = useNuxtApp()
      
      for (const item of syncQueue.value) {
        try {
          let response
          switch (item.type) {
            case 'create':
              response = await $api(item.endpoint, {
                method: 'POST',
                body: item.data
              })
              break
            case 'update':
              response = await $api(item.endpoint, {
                method: 'PUT',
                body: item.data
              })
              break
            case 'delete':
              response = await $api(item.endpoint, {
                method: 'DELETE'
              })
              break
          }
          
          // Remove successfully synced item
          syncQueue.value = syncQueue.value.filter(queueItem => queueItem.id !== item.id)
        } catch (error) {
          console.error(`Error syncing item ${item.id}:`, error)
          // Keep failed items in queue for retry
        }
      }
      
      await saveSyncQueue()
      lastSyncTime.value = new Date()
      await $offlineStorage.metadata.setItem('lastSync', lastSyncTime.value)
      
    } catch (error) {
      console.error('Sync error:', error)
    } finally {
      isSyncing.value = false
    }
  }

  // Cache data locally
  const cacheData = async (type: 'exercises' | 'players' | 'trainings', data: any) => {
    try {
      const store = $offlineStorage[type]
      if (Array.isArray(data)) {
        // Cache multiple items
        for (const item of data) {
          if (item && (item.id || item.documentId)) {
            const key = (item.id || item.documentId).toString()
            await store.setItem(key, item)
          }
        }
      } else if (data && (data.id || data.documentId)) {
        // Cache single item
        const key = (data.id || data.documentId).toString()
        await store.setItem(key, data)
      }
    } catch (error) {
      console.error(`Error caching ${type}:`, error)
    }
  }

  // Get cached data
  const getCachedData = async (type: 'exercises' | 'players' | 'trainings', id?: string) => {
    try {
      const store = $offlineStorage[type]
      
      if (id) {
        return await store.getItem(id)
      } else {
        // Get all items
        const items = []
        await store.iterate((value, key) => {
          items.push(value)
        })
        return items
      }
    } catch (error) {
      console.error(`Error getting cached ${type}:`, error)
      return id ? null : []
    }
  }

  // Clear cache
  const clearCache = async (type?: 'exercises' | 'players' | 'trainings') => {
    try {
      if (type) {
        await $offlineStorage[type].clear()
      } else {
        await $offlineStorage.exercises.clear()
        await $offlineStorage.players.clear()
        await $offlineStorage.trainings.clear()
      }
    } catch (error) {
      console.error('Error clearing cache:', error)
    }
  }

  return {
    isOnline: readonly(isOnline),
    isSyncing: readonly(isSyncing),
    lastSyncTime: readonly(lastSyncTime),
    syncQueue: readonly(syncQueue),
    addToSyncQueue,
    syncData,
    cacheData,
    getCachedData,
    clearCache,
    updateOnlineStatus
  }
})