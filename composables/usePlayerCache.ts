export const usePlayerCache = () => {
  const cachePlayerWithDetails = async (playerId: string, playerData: any) => {
    try {
      const { $offlineStorage } = useNuxtApp()
      if (!$offlineStorage?.players) return

      // Cache the full player data with all populated fields
      await $offlineStorage.players.setItem(playerId, playerData)
      
      // Also cache individual trainings and exercises from the player data
      if (playerData.trainings && Array.isArray(playerData.trainings)) {
        for (const training of playerData.trainings) {
          await $offlineStorage.trainings.setItem(training.id.toString(), training)
          
          // Cache exercises from training
          if (training.exercises && Array.isArray(training.exercises)) {
            for (const exercise of training.exercises) {
              await $offlineStorage.exercises.setItem(exercise.id.toString(), exercise)
            }
          }
        }
      }

      // Cache individual exercises assigned to player
      if (playerData.individualExercises && Array.isArray(playerData.individualExercises)) {
        for (const exercise of playerData.individualExercises) {
          await $offlineStorage.exercises.setItem(exercise.id.toString(), exercise)
        }
      }

      console.log(`Cached player ${playerId} with ${playerData.trainings?.length || 0} trainings and ${playerData.individualExercises?.length || 0} individual exercises`)
    } catch (error) {
      console.error('Error caching player data:', error)
    }
  }

  const getCachedPlayerWithDetails = async (playerId: string) => {
    try {
      const { $offlineStorage } = useNuxtApp()
      if (!$offlineStorage?.players) return null

      const playerData = await $offlineStorage.players.getItem(playerId)
      
      if (playerData) {
        console.log(`Retrieved cached player ${playerId} with data:`, playerData)
        return playerData
      }
      
      return null
    } catch (error) {
      console.error('Error getting cached player data:', error)
      return null
    }
  }

  return {
    cachePlayerWithDetails,
    getCachedPlayerWithDetails
  }
}