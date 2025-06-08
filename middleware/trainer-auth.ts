import { defineNuxtRouteMiddleware } from '#app'
import { useAuthStore } from '~/stores/auth'

export default defineNuxtRouteMiddleware((to, from) => {
  const authStore = useAuthStore() as any

  // Check if user is authenticated
  if (!authStore.isAuthenticated) {
    return navigateTo('/login')
  }

  // Check if user is admin/trainer (not a player-only user)
  if (authStore.isAdmin || !authStore.user?.player) {
    // Allow access - user is either admin or trainer without player profile
    return
  }

  // If user only has player access, redirect to player dashboard
  if (authStore.user?.player) {
    return navigateTo('/player-dashboard')
  }

  // Fallback - redirect to login
  return navigateTo('/login')
})