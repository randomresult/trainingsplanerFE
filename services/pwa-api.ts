import { api } from './api'
import { offlineStorage } from './offline-storage'
import { useAuthStore } from '~/stores/auth'
import { useDataSyncStore } from '~/stores/dataSync'

// Clean PWA API that handles online/offline seamlessly
class PWAApi {
  
  async getPlayer(playerId: string, populate?: string, trackProgress = false) {
    const isOnline = navigator?.onLine ?? true
    const endpoint = `/players/${playerId}${populate ? `?${populate}` : ''}`
    
    if (trackProgress) {
      const dataSyncStore = useDataSyncStore()
      dataSyncStore.updateProgress('player')
    }
    
    try {
      if (isOnline) {
        console.log('🌐 Fetching player online:', playerId)
        const response = await api.get(endpoint)
        
        if (response.data) {
          // Store in IndexedDB for offline use
          await offlineStorage.storePlayer(response.data)
          console.log('💾 Player data cached for offline use:', {
            id: response.data.id,
            individualExercises: response.data.individualExercises?.length || 0,
            trainings: response.data.trainings?.length || 0,
            material: response.data.Material?.length || 0
          })
          
          if (trackProgress) {
            const dataSyncStore = useDataSyncStore()
            dataSyncStore.updateProgress('playerExercises')
          }
        }
        
        return response
      } else {
        throw new Error('Offline mode')
      }
    } catch (error) {
      console.log('📱 Loading player from offline storage:', playerId)
      try {
        const cachedPlayer = await offlineStorage.getPlayer(playerId)
        
        if (cachedPlayer) {
          console.log('✅ Found cached player data:', cachedPlayer)
          return { data: cachedPlayer }
        } else {
          console.log('❌ No cached player found for ID:', playerId)
          
          // Try to find any cached player data
          const db = await offlineStorage.init()
          const transaction = db.transaction(['players'], 'readonly')
          const store = transaction.objectStore('players')
          
          const allPlayers = await new Promise<any[]>((resolve, reject) => {
            const request = store.getAll()
            request.onerror = () => reject(request.error)
            request.onsuccess = () => resolve(request.result || [])
          })
          
          console.log('All cached players:', allPlayers)
          
          if (allPlayers.length > 0) {
            // Use the first available player if exact match not found
            console.log('🔄 Using first available cached player')
            return { data: allPlayers[0] }
          }
        }
      } catch (dbError) {
        console.error('Error accessing offline storage:', dbError)
      }
      
      // Return empty player structure if no cache available
      console.log('⚠️ No cached player data, returning empty structure')
      return { 
        data: {
          id: playerId,
          individualExercises: [],
          trainings: [],
          Material: [],
          _offline: true,
          _noCache: true
        }
      }
    }
  }

  async getExercises(filters?: string, trackProgress = false) {
    const isOnline = navigator?.onLine ?? true
    const endpoint = `/exercises${filters ? `?${filters}` : ''}`
    
    if (trackProgress) {
      const dataSyncStore = useDataSyncStore()
      dataSyncStore.updateProgress('exercises')
    }
    
    try {
      if (isOnline) {
        console.log('🌐 Fetching exercises online')
        const response = await api.get(endpoint)
        
        if (response.data) {
          // Store in IndexedDB for offline use
          const exercises = Array.isArray(response.data) ? response.data : [response.data]
          await offlineStorage.storeExercises(exercises)
          console.log('💾 Exercises cached for offline use')
          
          if (trackProgress) {
            const dataSyncStore = useDataSyncStore()
            dataSyncStore.updateProgress('trainings')
          }
        }
        
        return response
      } else {
        throw new Error('Offline mode')
      }
    } catch (error) {
      console.log('📱 Loading exercises from offline storage')
      try {
        const cachedExercises = await offlineStorage.getExercises()
        
        if (cachedExercises && cachedExercises.length > 0) {
          console.log('✅ Found', cachedExercises.length, 'cached exercises')
          return { data: cachedExercises }
        }
      } catch (dbError) {
        console.error('Error accessing cached exercises:', dbError)
      }
      
      // Return empty array if no cache available
      console.log('⚠️ No cached exercises, returning empty array')
      return { 
        data: [],
        _offline: true,
        _noCache: true
      }
    }
  }

  async updatePlayer(playerId: string, data: any) {
    const isOnline = navigator?.onLine ?? true
    const authStore = useAuthStore()
    
    if (isOnline) {
      try {
        console.log('🌐 Updating player online:', playerId)
        
        // Add timeout to prevent infinite loading
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Request timeout')), 5000)
        )
        
        const response = await Promise.race([
          api.put(`/players/${playerId}`, data),
          timeoutPromise
        ])
        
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
    
    // Get current player data and merge changes properly
    const currentPlayer = await offlineStorage.getPlayer(playerId)
    if (currentPlayer) {
      // Merge data carefully, preserving arrays like individualExercises
      const updatedPlayer = {
        ...currentPlayer,
        ...data.data,
        // Handle individualExercises specially - if it's an array of IDs, convert to full objects
        individualExercises: (() => {
          if (data.data.individualExercises) {
            // If it's an array of IDs, convert to full exercise objects
            if (Array.isArray(data.data.individualExercises) && data.data.individualExercises.length > 0) {
              const firstItem = data.data.individualExercises[0]
              if (typeof firstItem === 'string' || typeof firstItem === 'number') {
                // It's an array of IDs - need to convert to full objects
                console.log('Converting exercise IDs to full objects')
                return currentPlayer.individualExercises?.filter(ex => 
                  data.data.individualExercises.includes(ex.id)
                ) || []
              } else {
                // It's already full objects
                return data.data.individualExercises
              }
            }
            return data.data.individualExercises
          }
          return currentPlayer.individualExercises
        })(),
        trainings: data.data.trainings || currentPlayer.trainings,
        Material: data.data.Material || currentPlayer.Material,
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
    } else {
      // Fallback: sync directly
      await this.processPendingChanges()
    }
  }

  // Process pending changes manually
  async processPendingChanges() {
    try {
      const pendingChanges = await offlineStorage.getPendingChanges()
      console.log('🔄 Processing', pendingChanges.length, 'pending changes')
      
      for (const change of pendingChanges) {
        try {
          console.log('🌐 Syncing change:', change.method, change.url)
          
          const response = await fetch(change.url, {
            method: change.method,
            headers: change.headers,
            body: change.method !== 'GET' ? JSON.stringify(change.data) : undefined
          })
          
          if (response.ok) {
            console.log('✅ Change synced successfully')
            await offlineStorage.removePendingChange(change.id)
            
            // If it's a player update, refresh the player data
            if (change.url.includes('/players/')) {
              const result = await response.json()
              if (result.data) {
                await offlineStorage.storePlayer(result.data)
                this.triggerDataRefresh()
              }
            }
          } else {
            console.error('❌ Sync failed:', response.status, response.statusText)
          }
        } catch (error) {
          console.error('❌ Error syncing change:', error)
        }
      }
      
      return true
    } catch (error) {
      console.error('❌ Error processing pending changes:', error)
      return false
    }
  }

  async getTrainings(filters?: string, trackProgress = false) {
    const isOnline = navigator?.onLine ?? true
    const endpoint = `/trainings${filters ? `?${filters}` : ''}`
    
    if (trackProgress) {
      const dataSyncStore = useDataSyncStore()
      dataSyncStore.updateProgress('trainings')
    }
    
    try {
      if (isOnline) {
        console.log('🌐 Fetching trainings online')
        const response = await api.get(endpoint)
        
        if (response.data) {
          const trainings = Array.isArray(response.data) ? response.data : [response.data]
          await offlineStorage.storeTrainings(trainings)
          console.log('💾 Trainings cached for offline use')
        }
        
        return response
      } else {
        throw new Error('Offline mode')
      }
    } catch (error) {
      console.log('📱 Loading trainings from offline storage')
      try {
        const cachedTrainings = await offlineStorage.getTrainings()
        
        if (cachedTrainings && cachedTrainings.length > 0) {
          console.log('✅ Found', cachedTrainings.length, 'cached trainings')
          return { data: cachedTrainings }
        }
      } catch (dbError) {
        console.error('Error accessing cached trainings:', dbError)
      }
      
      console.log('⚠️ No cached trainings, returning empty array')
      return { 
        data: [],
        _offline: true,
        _noCache: true
      }
    }
  }

  async getMethodicalSeries(filters?: string, trackProgress = false) {
    const isOnline = navigator?.onLine ?? true
    const endpoint = `/methodical-series${filters ? `?${filters}` : ''}`
    
    if (trackProgress) {
      const dataSyncStore = useDataSyncStore()
      dataSyncStore.updateProgress('methodicalSeries')
    }
    
    try {
      if (isOnline) {
        console.log('🌐 Fetching methodical series online')
        const response = await api.get(endpoint)
        
        if (response.data) {
          const series = Array.isArray(response.data) ? response.data : [response.data]
          await offlineStorage.storeMethodicalSeries(series)
          console.log('💾 Methodical series cached for offline use')
        }
        
        return response
      } else {
        throw new Error('Offline mode')
      }
    } catch (error) {
      console.log('📱 Loading methodical series from offline storage')
      try {
        const cachedSeries = await offlineStorage.getMethodicalSeries()
        
        if (cachedSeries && cachedSeries.length > 0) {
          console.log('✅ Found', cachedSeries.length, 'cached methodical series')
          return { data: cachedSeries }
        }
      } catch (dbError) {
        console.error('Error accessing cached methodical series:', dbError)
      }
      
      console.log('⚠️ No cached methodical series, returning empty array')
      return { 
        data: [],
        _offline: true,
        _noCache: true
      }
    }
  }

  async getCategories(filters?: string, trackProgress = false) {
    const isOnline = navigator?.onLine ?? true
    const endpoint = `/categories${filters ? `?${filters}` : ''}`
    
    if (trackProgress) {
      const dataSyncStore = useDataSyncStore()
      dataSyncStore.updateProgress('categories')
    }
    
    try {
      if (isOnline) {
        console.log('🌐 Fetching categories online')
        const response = await api.get(endpoint)
        
        if (response.data) {
          const categories = Array.isArray(response.data) ? response.data : [response.data]
          await offlineStorage.storeCategories(categories)
          console.log('💾 Categories cached for offline use')
        }
        
        return response
      } else {
        throw new Error('Offline mode')
      }
    } catch (error) {
      console.log('📱 Loading categories from offline storage')
      try {
        const cachedCategories = await offlineStorage.getCategories()
        
        if (cachedCategories && cachedCategories.length > 0) {
          console.log('✅ Found', cachedCategories.length, 'cached categories')
          return { data: cachedCategories }
        }
      } catch (dbError) {
        console.error('Error accessing cached categories:', dbError)
      }
      
      console.log('⚠️ No cached categories, returning empty array')
      return { 
        data: [],
        _offline: true,
        _noCache: true
      }
    }
  }

  async getFocusAreas(filters?: string, trackProgress = false) {
    const isOnline = navigator?.onLine ?? true
    const endpoint = `/focusareas${filters ? `?${filters}` : ''}`
    
    if (trackProgress) {
      const dataSyncStore = useDataSyncStore()
      dataSyncStore.updateProgress('focusAreas')
    }
    
    try {
      if (isOnline) {
        console.log('🌐 Fetching focus areas online')
        const response = await api.get(endpoint)
        
        if (response.data) {
          const focusAreas = Array.isArray(response.data) ? response.data : [response.data]
          await offlineStorage.storeFocusAreas(focusAreas)
          console.log('💾 Focus areas cached for offline use')
        }
        
        return response
      } else {
        throw new Error('Offline mode')
      }
    } catch (error) {
      console.log('📱 Loading focus areas from offline storage')
      try {
        const cachedFocusAreas = await offlineStorage.getFocusAreas()
        
        if (cachedFocusAreas && cachedFocusAreas.length > 0) {
          console.log('✅ Found', cachedFocusAreas.length, 'cached focus areas')
          return { data: cachedFocusAreas }
        }
      } catch (dbError) {
        console.error('Error accessing cached focus areas:', dbError)
      }
      
      console.log('⚠️ No cached focus areas, returning empty array')
      return { 
        data: [],
        _offline: true,
        _noCache: true
      }
    }
  }

  // Initial data sync with progress tracking
  async performInitialSync(playerId: string) {
    const dataSyncStore = useDataSyncStore()
    
    try {
      dataSyncStore.startSync()
      
      // Step 0: Validate database
      const isValid = await offlineStorage.validateDatabase()
      if (!isValid) {
        console.log('🔧 Database was reset, continuing with sync')
      }
      
      // Step 1: Load player data (MOST IMPORTANT)
      console.log('📥 Syncing player data...')
      await this.getPlayer(playerId, 'populate[trainings][populate][exercises][populate][categories]=true&populate[trainings][populate][exercises][populate][focusareas]=true&populate[trainings][populate][exercises][populate][Steps]=true&populate[trainings][populate][clubs]=true&populate[trainings][populate][players]=true&populate[trainings][sort][0]=Date:desc&populate[Material]=true&populate[playerlevel]=true&populate[teams]=true&populate[traininggroups]=true&populate[individualExercises][populate][categories]=true&populate[individualExercises][populate][focusareas]=true', true)
      
      // Step 2: Load all exercises
      console.log('📥 Syncing exercises...')
      await this.getExercises('populate[Videos]=*&populate[categories]=*&populate[focusareas]=*&pagination[pageSize]=100', true)
      
      // Step 3: Load all trainings
      console.log('📥 Syncing trainings...')
      await this.getTrainings('populate[exercises][populate][categories]=*&populate[exercises][populate][focusareas]=*&pagination[pageSize]=100', true)
      
      // Step 4: Load methodical series (optional - might fail)
      try {
        console.log('📥 Syncing methodical series...')
        await this.getMethodicalSeries('populate[exercises][populate][categories]=*&populate[exercises][populate][focusareas]=*&pagination[pageSize]=100', true)
      } catch (error) {
        console.warn('⚠️ Methodical series sync failed (permissions?):', error)
      }
      
      // Step 5: Load categories (optional - might fail due to permissions)
      try {
        console.log('📥 Syncing categories...')
        await this.getCategories('pagination[pageSize]=100', true)
      } catch (error) {
        console.warn('⚠️ Categories sync failed (permissions?):', error)
      }
      
      // Step 6: Load focus areas (optional - might fail due to permissions)
      try {
        console.log('📥 Syncing focus areas...')
        await this.getFocusAreas('pagination[pageSize]=100', true)
      } catch (error) {
        console.warn('⚠️ Focus areas sync failed (permissions?):', error)
      }
      
      // Step 7: Mark materials as loaded
      dataSyncStore.updateProgress('materials')
      
      // Finish sync
      dataSyncStore.finishSync()
      
      console.log('✅ Initial sync completed (core data synced)')
      return true
    } catch (error) {
      console.error('❌ Initial sync failed:', error)
      dataSyncStore.finishSync()
      return false
    }
  }
}

export const pwaApi = new PWAApi()