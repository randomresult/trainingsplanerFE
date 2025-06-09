export default defineNuxtRouteMiddleware(async (to) => {
  // Nur im Client-Kontext ausführen
  if (process.client) {
    const authStore = useAuthStore()

    // Initialize auth state from localStorage if not already done
    if (!authStore.isAuthenticated) {
      authStore.initializeFromStorage()
    }

    // Öffentliche Routen für alle
    const publicRoutes = ['/', '/login', '/player-login']
    const isPublicRoute = publicRoutes.includes(to.path)

    // Wenn authentifiziert und auf Login-Seite, weiterleiten
    if (authStore.isAuthenticated) {
      if (to.path === '/login' || to.path === '/player-login') {
        if (authStore.isPlayerOnly) {
          return navigateTo('/player-dashboard')
        } else {
          return navigateTo('/')
        }
      }
      
      // Wenn Spieler auf die Startseite geht, zum Dashboard weiterleiten
      if (authStore.isPlayerOnly && to.path === '/') {
        return navigateTo('/player-dashboard')
      }
    }

    // Wenn nicht authentifiziert und nicht auf einer öffentlichen Seite
    if (!authStore.isAuthenticated && !isPublicRoute) {
      // Trainer/Admin-Routen: alles außer /player-*
      if (to.path.startsWith('/player')) {
        return navigateTo('/player-login')
      } else {
        return navigateTo('/')
      }
    }
  }
}) 