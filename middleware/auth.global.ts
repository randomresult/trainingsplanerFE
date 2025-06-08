export default defineNuxtRouteMiddleware(async (to) => {
  // Nur im Client-Kontext ausführen
  if (process.client) {
    const authStore = useAuthStore()
    
    // Initialize auth state from localStorage if not already done
    if (!authStore.isAuthenticated) {
      authStore.initializeFromStorage()
    }

    // Allow public routes for unauthenticated users
    const publicRoutes = ['/', '/login', '/player-login']
    const isPublicRoute = publicRoutes.includes(to.path)

    // Wenn wir auf einer Login-Seite sind und bereits authentifiziert sind,
    // leiten wir entsprechend weiter
    if (authStore.isAuthenticated) {
      if (to.path === '/login' || to.path === '/player-login') {
        // Spieler zum Dashboard, Trainer zur Hauptseite
        if (authStore.isPlayerOnly) {
          return navigateTo('/player-dashboard')
        } else {
          return navigateTo('/')
        }
      }
    }

    // Wenn wir nicht authentifiziert sind und nicht auf einer öffentlichen Seite,
    // leiten wir zur Login-Seite weiter (Standard für Trainer/Admin)
    if (!authStore.isAuthenticated && !isPublicRoute) {
      return navigateTo('/login')
    }
  }
}) 