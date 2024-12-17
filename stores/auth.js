import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    token: null,
    role: null,
  }),

  getters: {
    isAuthenticated: (state) => !!state.token && !!state.user,
    isAdmin: (state) => {
      console.log('Checking admin role:', {
        role: state.role,
        matches: state.role === 'Admin' || state.role === 'admin' || state.role === 'Authenticated'
      })
      return state.role === 'Admin' || state.role === 'admin' || state.role === 'Authenticated'
    },
    isUser: (state) => state.role === 'User' || state.role === 'user',
  },

  actions: {
    async login(email, password) {
      try {
        const response = await $fetch('https://trainingsplaner-strapi.onrender.com/api/auth/local', {
          method: 'POST',
          body: JSON.stringify({
            identifier: email,
            password: password,
          }),
          headers: {
            'Content-Type': 'application/json',
          },
        })

        if (response.jwt && response.user) {
          this.token = response.jwt
          this.user = response.user
          
          console.log('User response:', {
            user: response.user,
            role: response.user.role,
            roles: response.user.roles
          })
          
          // Strapi v5 stores roles differently
          if (response.user.role) {
            this.role = response.user.role.name
            console.log('Setting role from user.role:', this.role)
          } 
          else if (response.user.roles && response.user.roles.length > 0) {
            this.role = response.user.roles[0].name
            console.log('Setting role from user.roles:', this.role)
          } 
          else {
            this.role = 'Authenticated'
            console.log('Setting default role:', this.role)
          }
          
          if (typeof window !== 'undefined') {
            localStorage.setItem('auth_token', response.jwt)
            localStorage.setItem('auth_user', JSON.stringify(response.user))
            localStorage.setItem('auth_role', this.role)
          }
        }

        return response
      } catch (error) {
        console.error('Login error:', error)
        throw error
      }
    },

    logout() {
      this.token = null
      this.user = null
      this.role = null
      
      if (typeof window !== 'undefined') {
        localStorage.removeItem('auth_token')
        localStorage.removeItem('auth_user')
        localStorage.removeItem('auth_role')
      }
      
      navigateTo('/login')
    },

    initializeFromStorage() {
      if (typeof window !== 'undefined') {
        const token = localStorage.getItem('auth_token')
        const user = localStorage.getItem('auth_user')
        const role = localStorage.getItem('auth_role')

        if (token && user) {
          this.token = token
          this.user = JSON.parse(user)
          this.role = role
          console.log('Initialized from storage:', {
            token: !!this.token,
            user: this.user,
            role: this.role
          })
        }
      }
    },
  },
}) 