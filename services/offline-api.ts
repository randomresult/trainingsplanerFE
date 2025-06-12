import { api } from './api'
import { useOfflineStore } from '~/stores/offline'

interface OfflineApiOptions {
  skipCache?: boolean
  forceOnline?: boolean
}

export const offlineApi = {
  async get(endpoint: string, options: OfflineApiOptions = {}) {
    const offlineStore = useOfflineStore()
    
    // If online and not forcing cache usage, try online first
    if (offlineStore.isOnline && !options.skipCache) {
      try {
        const data = await api.get(endpoint)
        
        // Cache the data based on endpoint
        if (endpoint.includes('/exercises')) {
          await offlineStore.cacheData('exercises', data.data || data)
        } else if (endpoint.includes('/players')) {
          const playerData = data.data || data
          await offlineStore.cacheData('players', playerData)
        } else if (endpoint.includes('/trainings')) {
          await offlineStore.cacheData('trainings', data.data || data)
        }
        
        return data
      } catch (error) {
        console.warn('Online request failed, falling back to cache:', error)
      }
    }
    
    // Fallback to cached data
    try {
      let cachedData
      if (endpoint.includes('/exercises')) {
        cachedData = await offlineStore.getCachedData('exercises')
      } else if (endpoint.includes('/players')) {
        // For player endpoints, try to get specific player or all players
        if (endpoint.match(/\/players\/[^?]+/)) {
          const playerId = endpoint.split('/')[2].split('?')[0]
          cachedData = await offlineStore.getCachedData('players', playerId)
        } else {
          cachedData = await offlineStore.getCachedData('players')
        }
      } else if (endpoint.includes('/trainings')) {
        cachedData = await offlineStore.getCachedData('trainings')
      }
      
      if (cachedData) {
        return { data: cachedData }
      }
    } catch (error) {
      console.error('Error retrieving cached data:', error)
    }
    
    throw new Error('No data available offline')
  },

  async post(endpoint: string, data: any, options: OfflineApiOptions = {}) {
    const offlineStore = useOfflineStore()
    
    if (offlineStore.isOnline && !options.forceOnline) {
      try {
        const response = await api.post(endpoint, data)
        
        // Cache the created item
        const item = response.data || response
        if (endpoint.includes('/exercises')) {
          await offlineStore.cacheData('exercises', item)
        } else if (endpoint.includes('/players')) {
          await offlineStore.cacheData('players', item)
        } else if (endpoint.includes('/trainings')) {
          await offlineStore.cacheData('trainings', item)
        }
        
        return response
      } catch (error) {
        console.warn('Online POST failed, queuing for sync:', error)
      }
    }
    
    // Add to sync queue for offline processing
    const syncId = `${Date.now()}-${Math.random()}`
    offlineStore.addToSyncQueue({
      id: syncId,
      type: 'create',
      endpoint,
      data
    })
    
    // Create temporary local item with negative ID
    const tempItem = {
      ...data,
      id: -Date.now(),
      __pending: true
    }
    
    // Cache temporarily
    if (endpoint.includes('/exercises')) {
      await offlineStore.cacheData('exercises', tempItem)
    } else if (endpoint.includes('/players')) {
      await offlineStore.cacheData('players', tempItem)
    } else if (endpoint.includes('/trainings')) {
      await offlineStore.cacheData('trainings', tempItem)
    }
    
    return { data: tempItem }
  },

  async put(endpoint: string, data: any, options: OfflineApiOptions = {}) {
    const offlineStore = useOfflineStore()
    
    if (offlineStore.isOnline && !options.forceOnline) {
      try {
        const response = await api.put(endpoint, data)
        
        // Update cache
        const item = response.data || response
        if (endpoint.includes('/exercises')) {
          await offlineStore.cacheData('exercises', item)
        } else if (endpoint.includes('/players')) {
          await offlineStore.cacheData('players', item)
        } else if (endpoint.includes('/trainings')) {
          await offlineStore.cacheData('trainings', item)
        }
        
        return response
      } catch (error) {
        console.warn('Online PUT failed, queuing for sync:', error)
      }
    }
    
    // Add to sync queue
    const syncId = `${Date.now()}-${Math.random()}`
    offlineStore.addToSyncQueue({
      id: syncId,
      type: 'update',
      endpoint,
      data
    })
    
    // For player updates, update the player in cache with new data
    if (endpoint.includes('/players')) {
      // Get current player data and merge with update
      const playerId = endpoint.split('/')[2]
      const cachedPlayer = await offlineStore.getCachedData('players', playerId)
      
      if (cachedPlayer) {
        // Merge the update data with cached player data
        const updatedPlayer = {
          ...cachedPlayer,
          ...data.data, // Merge the new data
          __pending: true
        }
        await offlineStore.cacheData('players', updatedPlayer)
        return { data: updatedPlayer }
      }
    } else {
      // Update cache with pending flag for other types
      const updatedItem = {
        ...data,
        __pending: true
      }
      
      if (endpoint.includes('/exercises')) {
        await offlineStore.cacheData('exercises', updatedItem)
      } else if (endpoint.includes('/trainings')) {
        await offlineStore.cacheData('trainings', updatedItem)
      }
      
      return { data: updatedItem }
    }
    
    return { data: data }
  },

  async delete(endpoint: string, options: OfflineApiOptions = {}) {
    const offlineStore = useOfflineStore()
    
    if (offlineStore.isOnline && !options.forceOnline) {
      try {
        const response = await api.delete(endpoint)
        
        // Remove from cache
        const id = endpoint.split('/').pop()
        if (id && endpoint.includes('/exercises')) {
          const { $offlineStorage } = useNuxtApp()
          await $offlineStorage.exercises.removeItem(id)
        } else if (id && endpoint.includes('/players')) {
          const { $offlineStorage } = useNuxtApp()
          await $offlineStorage.players.removeItem(id)
        } else if (id && endpoint.includes('/trainings')) {
          const { $offlineStorage } = useNuxtApp()
          await $offlineStorage.trainings.removeItem(id)
        }
        
        return response
      } catch (error) {
        console.warn('Online DELETE failed, queuing for sync:', error)
      }
    }
    
    // Add to sync queue
    const syncId = `${Date.now()}-${Math.random()}`
    offlineStore.addToSyncQueue({
      id: syncId,
      type: 'delete',
      endpoint,
      data: null
    })
    
    // Mark as deleted in cache
    const id = endpoint.split('/').pop()
    if (id) {
      let cachedItem
      if (endpoint.includes('/exercises')) {
        cachedItem = await offlineStore.getCachedData('exercises', id)
      } else if (endpoint.includes('/players')) {
        cachedItem = await offlineStore.getCachedData('players', id)
      } else if (endpoint.includes('/trainings')) {
        cachedItem = await offlineStore.getCachedData('trainings', id)
      }
      
      if (cachedItem) {
        const deletedItem = {
          ...cachedItem,
          __deleted: true,
          __pending: true
        }
        
        if (endpoint.includes('/exercises')) {
          await offlineStore.cacheData('exercises', deletedItem)
        } else if (endpoint.includes('/players')) {
          await offlineStore.cacheData('players', deletedItem)
        } else if (endpoint.includes('/trainings')) {
          await offlineStore.cacheData('trainings', deletedItem)
        }
      }
    }
    
    return { success: true }
  }
}