export default defineNuxtRouteMiddleware((to, from) => {
  const { $router } = useNuxtApp()
  const authStore = useAuthStore()

  // Check if user is authenticated
  if (!authStore.isAuthenticated) {
    return navigateTo('/player-login')
  }

  // Check if user has a player profile
  if (!authStore.user?.player) {
    return navigateTo('/player-login')
  }

  // Allow access to player routes
  return
})