import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const token = ref(null)
  const isAuthenticated = ref(false)

  const isAdmin = computed(() => user.value?.role?.type === 'admin')
  const isPlayer = computed(() => user.value?.role?.type === 'player')

  function setAuth(userData, tokenValue) {
    user.value = userData
    token.value = tokenValue
    isAuthenticated.value = true
    localStorage.setItem('jwt', tokenValue)
    localStorage.setItem('user', JSON.stringify(userData))
  }

  function clearAuth() {
    user.value = null
    token.value = null
    isAuthenticated.value = false
    localStorage.removeItem('jwt')
    localStorage.removeItem('user')
  }

  async function initAuth() {
    const storedToken = localStorage.getItem('jwt')
    const storedUser = localStorage.getItem('user')
    
    if (storedToken && storedUser) {
      token.value = storedToken
      user.value = JSON.parse(storedUser)
      isAuthenticated.value = true
    }
  }

  async function checkAuth() {
    const currentToken = localStorage.getItem('jwt')
    if (!currentToken) return false

    try {
      const response = await fetch('https://trainingsplaner-strapi.onrender.com/api/users/me', {
        headers: {
          Authorization: `Bearer ${currentToken}`
        }
      })

      if (!response.ok) {
        clearAuth()
        return false
      }

      const userData = await response.json()
      setAuth(userData, currentToken)
      return true
    } catch (error) {
      console.error('Auth check failed:', error)
      clearAuth()
      return false
    }
  }

  return {
    user,
    token,
    isAuthenticated,
    isAdmin,
    isPlayer,
    setAuth,
    clearAuth,
    initAuth,
    checkAuth
  }
}) 