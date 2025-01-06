import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    token: null,
    role: null,
    activeClubDocumentId: null,
    userClubs: []
  }),

  getters: {
    isAuthenticated: (state) => !!state.token && !!state.user,
    isAdmin: (state) => state.role === 'Admin' || state.role === 'admin' || state.role === 'Authenticated',
    isUser: (state) => state.role === 'User' || state.role === 'user',
    activeClub: (state) => state.userClubs.find(club => club.documentId === state.activeClubDocumentId),
    hasMultipleClubs: (state) => state.userClubs.length > 1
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
          
          // Strapi v5 stores roles differently
          if (response.user.role) {
            this.role = response.user.role.name
          } 
          else if (response.user.roles && response.user.roles.length > 0) {
            this.role = response.user.roles[0].name
          } 
          else {
            this.role = 'Authenticated'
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
      this.activeClubDocumentId = null
      this.userClubs = []
      
      if (typeof window !== 'undefined') {
        localStorage.removeItem('auth_token')
        localStorage.removeItem('auth_user')
        localStorage.removeItem('auth_role')
        localStorage.removeItem('activeClubDocumentId')
      }
      
      navigateTo('/login')
    },

    initializeFromStorage() {
      if (typeof window !== 'undefined') {
        const token = localStorage.getItem('auth_token')
        const user = localStorage.getItem('auth_user')
        const role = localStorage.getItem('auth_role')
        const clubId = localStorage.getItem('activeClubDocumentId')

        if (token && user) {
          this.token = token
          this.user = JSON.parse(user)
          this.role = role
          if (clubId) {
            this.activeClubDocumentId = clubId
          }
        }
      }
    },

    async setActiveClub(clubDocumentId) {
      this.activeClubDocumentId = clubDocumentId
      // Speichern in localStorage für Persistenz
      localStorage.setItem('activeClubDocumentId', clubDocumentId)
    },

    async loadUserClubs() {
      try {
        const response = await $fetch('https://trainingsplaner-strapi.onrender.com/api/Clubs?populate=Managers', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${this.token}`,
            'Content-Type': 'application/json'
          }
        })

        if (!response.data) {
          console.error('Keine Daten in der API-Antwort')
          return
        }

        // Debug
        console.log('API Response:', response)
        
        // Strapi v5 Response-Struktur
        const clubs = response.data.map(club => {
          console.log('Processing club:', club)
          return {
            id: club.id,
            documentId: club.documentId,
            Name: club.Name,
            ClubId: club.ClubId,
            Managers: club.Managers || []
          }
        })
        
        console.log('Processed clubs:', clubs)
        
        this.userClubs = clubs.filter(club => {
          console.log('Checking club:', club, 'User ID:', this.user?.id)
          return club.Managers?.some(manager => manager.id === this.user?.id)
        })
        
        console.log('Filtered clubs for user:', this.userClubs)
        
        // Lade gespeicherten Club aus localStorage
        const savedClubId = localStorage.getItem('activeClubDocumentId')
        if (savedClubId && this.userClubs.some(club => club.documentId === savedClubId)) {
          this.activeClubDocumentId = savedClubId
        } else if (this.userClubs.length > 0) {
          // Setze den ersten Club als aktiv, wenn keiner gespeichert ist
          this.setActiveClub(this.userClubs[0].documentId)
        }
      } catch (error) {
        console.error('Fehler beim Laden der Vereine:', error)
        console.error('Stack:', error.stack)
        this.userClubs = []
      }
    }
  },
}) 