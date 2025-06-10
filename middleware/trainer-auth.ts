export default defineNuxtRouteMiddleware((to) => {
  const authStore = useAuthStore()
  
  if (!authStore.isAuthenticated) {
    return navigateTo('/login')
  }
  
  if (!authStore.isAdmin && !authStore.isTrainer) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Zugriff verweigert. Nur Trainer und Admins haben Zugriff auf diese Seite.'
    })
  }
})