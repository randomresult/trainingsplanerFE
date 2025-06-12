import localforage from 'localforage'

export default defineNuxtPlugin(() => {
  // Configure localforage
  localforage.config({
    driver: localforage.INDEXEDDB,
    name: 'TrainingsplanerDB',
    version: 1.0,
    storeName: 'offline_data'
  })

  // Create separate stores for different data types
  const exercisesStore = localforage.createInstance({
    name: 'TrainingsplanerDB',
    storeName: 'exercises'
  })

  const playersStore = localforage.createInstance({
    name: 'TrainingsplanerDB',
    storeName: 'players'
  })

  const trainingsStore = localforage.createInstance({
    name: 'TrainingsplanerDB',
    storeName: 'trainings'
  })

  const syncQueueStore = localforage.createInstance({
    name: 'TrainingsplanerDB',
    storeName: 'sync_queue'
  })

  const metadataStore = localforage.createInstance({
    name: 'TrainingsplanerDB',
    storeName: 'metadata'
  })

  return {
    provide: {
      offlineStorage: {
        exercises: exercisesStore,
        players: playersStore,
        trainings: trainingsStore,
        syncQueue: syncQueueStore,
        metadata: metadataStore
      }
    }
  }
})