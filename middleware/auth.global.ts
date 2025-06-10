export default defineNuxtRouteMiddleware(async (to) => {
  // Nur im Client-Kontext ausführen
  if (process.client) {
    const authStore = useAuthStore()

    // Check localStorage directly first for faster player detection
    const token = localStorage.getItem('auth_token')
    const user = localStorage.getItem('auth_user')
    
    if (token && user && to.path === '/') {
      try {
        const parsedUser = JSON.parse(user)
        if (parsedUser?.player) {
          console.log('Auth middleware: Direct player redirect')
          return navigateTo('/player-dashboard')
        }
      } catch (error) {
        console.error('Error parsing user in middleware:', error)
      }
    }

    // Initialize auth state from localStorage if not already done
    if (!authStore.isAuthenticated) {
      await authStore.initializeFromStorage()
    }

    // Öffentliche Routen für alle
    const publicRoutes = ['/', '/login', '/player-login', '/register']
    const isPublicRoute = publicRoutes.includes(to.path)

    // Wenn authentifiziert und auf Login/Register-Seite, weiterleiten
    if (authStore.isAuthenticated) {
      if (to.path === '/login' || to.path === '/player-login' || to.path === '/register') {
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