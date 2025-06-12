export default defineNuxtRouteMiddleware(async (to, from) => {
  const { $router } = useNuxtApp()
  const authStore = useAuthStore()

  // Check if user is authenticated
  if (!authStore.isAuthenticated) {
    return navigateTo('/player-login')
  }

  // If offline and no player data, try to load from cache
  if (!navigator.onLine && !authStore.user?.player) {
    await authStore.loadPlayerFromCache()
  }

  // Check if user has a player profile (either from online or cache)
  if (!authStore.user?.player) {
    // If we're offline and still no player data, allow access with a warning
    if (!navigator.onLine) {
      console.warn('Offline: No cached player data available')
      // Could redirect to an offline-specific player page or allow limited access
      return
    }
    
    return navigateTo('/player-login')
  }

  // Allow access to player routes
  return
})