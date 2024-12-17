export default defineNuxtRouteMiddleware(async (to) => {
  // Nur im Client-Kontext ausführen
  if (process.client) {
    const authStore = useAuthStore()
    
    // Initialize auth state from localStorage if not already done
    if (!authStore.isAuthenticated) {
      authStore.initializeFromStorage()
    }

    // Wenn wir auf der Login-Seite sind und bereits authentifiziert sind,
    // leiten wir zum Dashboard weiter
    if (to.path === '/login' && authStore.isAuthenticated) {
      return navigateTo('/')
    }

    // Wenn wir nicht auf der Login-Seite sind und nicht authentifiziert sind,
    // leiten wir zur Login-Seite weiter
    if (to.path !== '/login' && !authStore.isAuthenticated) {
      return navigateTo('/login')
    }
  }
}) 