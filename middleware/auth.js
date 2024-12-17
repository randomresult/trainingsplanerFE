import { useAuthStore } from '~/stores/auth'

export default defineNuxtRouteMiddleware(async (to) => {
  const authStore = useAuthStore()
  const isAuthenticated = await authStore.checkAuth()

  // Öffentliche Routen, die ohne Authentifizierung zugänglich sind
  const publicRoutes = ['/login']

  if (!isAuthenticated && !publicRoutes.includes(to.path)) {
    return navigateTo('/login')
  }

  // Prüfen Sie Admin-Routen
  const adminRoutes = ['/admin']
  if (adminRoutes.includes(to.path) && !authStore.isAdmin) {
    return navigateTo('/')
  }

  // Wenn der Benutzer bereits eingeloggt ist und versucht, die Login-Seite aufzurufen
  if (isAuthenticated && to.path === '/login') {
    return navigateTo('/')
  }
}) 