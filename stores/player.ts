import { defineStore } from 'pinia'
import { api } from '../services/api'

interface Player {
  id: number
  documentId: string
  attributes: {
    Name: string
    [key: string]: any
  }
}

export const usePlayerStore = defineStore('player', {
  state: () => ({
    players: [] as Player[],
    currentPlayer: null as Player | null,
    isLoading: false,
    error: null as string | null
  }),

  actions: {
    async fetchPlayers() {
      this.isLoading = true
      this.error = null
      try {
        const response = await api.get('/players')
        this.players = response.data
      } catch (error) {
        this.players = []
        this.error = error instanceof Error ? error.message : 'Ein Fehler ist aufgetreten'
        throw error
      } finally {
        this.isLoading = false
      }
    },

    async fetchPlayerByDocumentId(documentId: string) {
      this.isLoading = true
      this.error = null
      try {
        const response = await api.get(`/players/${documentId}`)
        this.currentPlayer = response.data
      } catch (error) {
        this.currentPlayer = null
        this.error = error instanceof Error ? error.message : 'Spieler nicht gefunden'
        throw error
      } finally {
        this.isLoading = false
      }
    },

    async updatePlayer(documentId: string, data: any) {
      this.error = null
      try {
        const response = await api.put(`/players/${documentId}`, data)
        return response.data
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'Aktualisierung fehlgeschlagen'
        throw error
      }
    },

    async createPlayer(data: any) {
      this.error = null
      try {
        const response = await api.post('/players', data)
        return response.data
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'Erstellung fehlgeschlagen'
        throw error
      }
    },

    async deletePlayer(documentId: string) {
      this.error = null
      try {
        await api.delete(`/players/${documentId}`)
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'Löschen fehlgeschlagen'
        throw error
      }
    }
  }
}) 