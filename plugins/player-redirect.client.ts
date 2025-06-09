export default defineNuxtPlugin(() => {
  const router = useRouter()
  const route = useRoute()
  
  // Only run on client-side
  if (process.client) {
    // Check localStorage directly for player status
    const token = localStorage.getItem('auth_token')
    const user = localStorage.getItem('auth_user')
    
    if (token && user) {
      try {
        const parsedUser = JSON.parse(user)
        // If user has a player profile and is on homepage, redirect
        if (parsedUser?.player && route.path === '/') {
          console.log('Player redirect plugin: Redirecting to dashboard')
          router.push('/player-dashboard')
        }
      } catch (error) {
        console.error('Error parsing user from localStorage:', error)
      }
    }
  }
})