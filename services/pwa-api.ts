import { api } from './api'
import { offlineStorage } from './offline-storage'
import { useAuthStore } from '~/stores/auth'

// Clean PWA API that handles online/offline seamlessly
class PWAApi {
  
  async getPlayer(playerId: string, populate?: string) {
    const isOnline = navigator?.onLine ?? true
    const endpoint = `/players/${playerId}${populate ? `?${populate}` : ''}`
    
    try {
      if (isOnline) {
        console.log('🌐 Fetching player online:', playerId)
        const response = await api.get(endpoint)
        
        if (response.data) {
          // Store in IndexedDB for offline use
          await offlineStorage.storePlayer(response.data)
          console.log('💾 Player data cached for offline use')
        }
        
        return response
      } else {
        throw new Error('Offline mode')
      }
    } catch (error) {
      console.log('📱 Loading player from offline storage:', playerId)
      const cachedPlayer = await offlineStorage.getPlayer(playerId)
      
      if (cachedPlayer) {
        return { data: cachedPlayer }
      }
      
      throw new Error('No player data available offline')
    }
  }

  async getExercises(filters?: string) {
    const isOnline = navigator?.onLine ?? true
    const endpoint = `/exercises${filters ? `?${filters}` : ''}`
    
    try {
      if (isOnline) {
        console.log('🌐 Fetching exercises online')
        const response = await api.get(endpoint)
        
        if (response.data) {
          // Store in IndexedDB for offline use
          const exercises = Array.isArray(response.data) ? response.data : [response.data]
          await offlineStorage.storeExercises(exercises)
          console.log('💾 Exercises cached for offline use')
        }
        
        return response
      } else {
        throw new Error('Offline mode')
      }
    } catch (error) {
      console.log('📱 Loading exercises from offline storage')
      const cachedExercises = await offlineStorage.getExercises()
      
      return { data: cachedExercises }
    }
  }

  async updatePlayer(playerId: string, data: any) {
    const isOnline = navigator?.onLine ?? true
    const authStore = useAuthStore()
    
    if (isOnline) {
      try {
        console.log('🌐 Updating player online:', playerId)
        const response = await api.put(`/players/${playerId}`, data)
        
        if (response.data) {
          // Update local cache immediately
          await offlineStorage.storePlayer(response.data)
        }
        
        return response
      } catch (error) {
        console.warn('Online update failed, storing for offline sync:', error)
      }
    }

    // Offline mode or online failed - store for later sync
    console.log('📱 Storing player update for offline sync')
    
    // Get current player data and merge changes
    const currentPlayer = await offlineStorage.getPlayer(playerId)
    if (currentPlayer) {
      const updatedPlayer = {
        ...currentPlayer,
        ...data.data,
        _pendingSync: true,
        _lastModified: Date.now()
      }
      
      // Update local storage immediately for UI responsiveness
      await offlineStorage.storePlayer(updatedPlayer)
      
      // Store the change for background sync
      await offlineStorage.addPendingChange({
        url: `https://trainingsplaner-strapi.onrender.com/api/players/${playerId}`,
        method: 'PUT',
        data: data,
        headers: {
          'Authorization': `Bearer ${authStore.token}`,
          'Content-Type': 'application/json'
        }
      })
      
      // Trigger refresh event for UI
      this.triggerDataRefresh()
      
      return { 
        data: updatedPlayer,
        offline: true 
      }
    }
    
    throw new Error('Unable to update player data')
  }

  private triggerDataRefresh() {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('pwa-data-refresh', { 
        detail: { timestamp: Date.now() } 
      }))
    }
  }

  // Get sync status
  async getSyncStatus() {
    const pendingChanges = await offlineStorage.getPendingChanges()
    return {
      hasPendingChanges: pendingChanges.length > 0,
      pendingCount: pendingChanges.length,
      changes: pendingChanges
    }
  }

  // Manual sync trigger
  async syncNow() {
    const { $trainingsApp } = useNuxtApp()
    if ($trainingsApp?.syncNow) {
      $trainingsApp.syncNow()
    }
  }
}

export const pwaApi = new PWAApi()