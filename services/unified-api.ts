import { api } from './api'
import { useOfflineStore } from '~/stores/offline'

class UnifiedAPI {
  private offlineStore: any = null
  private refreshCounter = 0

  private async getOfflineStore() {
    if (!this.offlineStore) {
      this.offlineStore = useOfflineStore()
    }
    return this.offlineStore
  }

  private triggerDataRefresh() {
    this.refreshCounter++
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('dataRefresh', { 
        detail: { counter: this.refreshCounter } 
      }))
    }
  }

  async get(endpoint: string) {
    const store = await this.getOfflineStore()
    const isOnline = navigator?.onLine ?? true

    // Try to sync pending items when we make a request
    if (isOnline) {
      store.forceSyncIfOnline()
    }

    try {
      if (isOnline) {
        // Try online first
        console.log('🌐 Online GET:', endpoint)
        const response = await api.get(endpoint)
        
        // Cache the response
        await this.cacheResponse(endpoint, response)
        
        return response
      } else {
        throw new Error('Offline mode')
      }
    } catch (error) {
      // Fall back to cache
      console.log('📱 Falling back to cache for:', endpoint)
      return await this.getCachedResponse(endpoint)
    }
  }

  async put(endpoint: string, data: any) {
    const store = await this.getOfflineStore()
    const isOnline = navigator?.onLine ?? true

    if (isOnline) {
      try {
        console.log('🌐 Online PUT:', endpoint)
        const response = await api.put(endpoint, data)
        
        // Update cache with successful response
        await this.cacheResponse(endpoint, response)
        
        return response
      } catch (error) {
        console.warn('Online PUT failed, queuing for sync:', error)
      }
    }

    // Offline mode or online failed - queue for sync and update cache
    console.log('📱 Offline PUT - queuing:', endpoint)
    
    // Add to sync queue
    const syncId = `${Date.now()}-${Math.random()}`
    store.addToSyncQueue({
      id: syncId,
      type: 'update',
      endpoint,
      data
    })

    // Update local cache immediately for UI responsiveness
    await this.updateLocalCache(endpoint, data)
    
    // Trigger refresh for all listening components
    this.triggerDataRefresh()
    
    return { data: data.data, __offline: true }
  }

  private async cacheResponse(endpoint: string, response: any) {
    const store = await this.getOfflineStore()
    
    try {
      if (endpoint.includes('/players/') && response?.data) {
        // Cache player data
        const playerId = endpoint.split('/')[2].split('?')[0]
        await store.cacheData('players', response.data)
        
        // Also cache related data
        if (response.data.individualExercises) {
          for (const exercise of response.data.individualExercises) {
            await store.cacheData('exercises', exercise)
          }
        }
      } else if (endpoint.includes('/exercises') && response?.data) {
        if (Array.isArray(response.data)) {
          for (const exercise of response.data) {
            await store.cacheData('exercises', exercise)
          }
        } else {
          await store.cacheData('exercises', response.data)
        }
      }
    } catch (error) {
      console.error('Error caching response:', error)
    }
  }

  private async getCachedResponse(endpoint: string) {
    const store = await this.getOfflineStore()
    
    try {
      if (endpoint.includes('/players/')) {
        const playerId = endpoint.split('/')[2].split('?')[0]
        const cachedPlayer = await store.getCachedData('players', playerId)
        
        if (cachedPlayer) {
          return { data: cachedPlayer }
        }
      } else if (endpoint.includes('/exercises')) {
        const cachedExercises = await store.getCachedData('exercises')
        if (cachedExercises && cachedExercises.length > 0) {
          return { data: cachedExercises }
        }
      }
      
      throw new Error('No cached data available')
    } catch (error) {
      console.error('Error getting cached data:', error)
      throw new Error('No data available offline')
    }
  }

  private async updateLocalCache(endpoint: string, data: any) {
    const store = await this.getOfflineStore()
    
    try {
      if (endpoint.includes('/players/')) {
        const playerId = endpoint.split('/')[2]
        const cachedPlayer = await store.getCachedData('players', playerId)
        
        if (cachedPlayer && data.data) {
          // Merge the update with existing data
          const updatedPlayer = {
            ...cachedPlayer,
            ...data.data,
            __pendingSync: true
          }
          
          await store.cacheData('players', updatedPlayer)
          console.log('📝 Updated player cache:', updatedPlayer)
        }
      }
    } catch (error) {
      console.error('Error updating local cache:', error)
    }
  }
}

export const unifiedApi = new UnifiedAPI()