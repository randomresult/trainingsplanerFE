export default defineNuxtRouteMiddleware(async (to) => {
  // Öffentliche Routen, die ohne Authentifizierung zugänglich sind
  const publicRoutes = ['/login']
  
  if (process.client) {
    const authStore = useAuthStore()
    const isAuthenticated = await authStore.checkAuth()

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
  }
}) 