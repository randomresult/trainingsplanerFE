import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { usePlayerStore } from '../../../stores/player'
import { api } from '../../../services/api'

// Mock der API
vi.mock('../../../services/api', () => ({
  api: {
    get: vi.fn(),
    put: vi.fn(),
    post: vi.fn(),
    delete: vi.fn()
  }
}))

describe('Player Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('initialisiert mit leeren Spielerdaten', () => {
    const store = usePlayerStore()
    expect(store.players).toEqual([])
    expect(store.currentPlayer).toBe(null)
    expect(store.isLoading).toBe(false)
    expect(store.error).toBe(null)
  })

  describe('Spieler laden', () => {
    it('lädt Spieler erfolgreich', async () => {
      const mockPlayers = [
        { id: 1, documentId: 'player-1', attributes: { Name: 'Spieler 1' } },
        { id: 2, documentId: 'player-2', attributes: { Name: 'Spieler 2' } }
      ]
      
      vi.mocked(api.get).mockResolvedValueOnce({ data: mockPlayers })
      
      const store = usePlayerStore()
      await store.fetchPlayers()
      
      expect(store.players).toEqual(mockPlayers)
      expect(store.isLoading).toBe(false)
      expect(store.error).toBe(null)
      expect(api.get).toHaveBeenCalledWith('/players')
    })

    it('setzt Loading-Status während des Ladens', async () => {
      const store = usePlayerStore()
      vi.mocked(api.get).mockImplementationOnce(() => new Promise(resolve => {
        expect(store.isLoading).toBe(true)
        resolve({ data: [] })
      }))
      
      await store.fetchPlayers()
      expect(store.isLoading).toBe(false)
    })

    it('behandelt API-Fehler beim Laden der Spieler', async () => {
      const errorMessage = 'API Error'
      vi.mocked(api.get).mockRejectedValueOnce(new Error(errorMessage))
      
      const store = usePlayerStore()
      await expect(store.fetchPlayers()).rejects.toThrow(errorMessage)
      
      expect(store.players).toEqual([])
      expect(store.isLoading).toBe(false)
      expect(store.error).toBe(errorMessage)
    })
  })

  describe('Einzelner Spieler', () => {
    it('lädt einzelnen Spieler nach documentId', async () => {
      const mockPlayer = {
        id: 1,
        documentId: 'player-1',
        attributes: { Name: 'Spieler 1' }
      }
      
      vi.mocked(api.get).mockResolvedValueOnce({ data: mockPlayer })
      
      const store = usePlayerStore()
      await store.fetchPlayerByDocumentId('player-1')
      
      expect(store.currentPlayer).toEqual(mockPlayer)
      expect(store.isLoading).toBe(false)
      expect(api.get).toHaveBeenCalledWith('/players/player-1')
    })

    it('behandelt Fehler beim Laden eines einzelnen Spielers', async () => {
      const errorMessage = 'Spieler nicht gefunden'
      vi.mocked(api.get).mockRejectedValueOnce(new Error(errorMessage))
      
      const store = usePlayerStore()
      await expect(store.fetchPlayerByDocumentId('invalid-id'))
        .rejects.toThrow(errorMessage)
      
      expect(store.currentPlayer).toBe(null)
      expect(store.error).toBe(errorMessage)
    })
  })

  describe('Spieler CRUD Operationen', () => {
    it('aktualisiert Spielerdaten erfolgreich', async () => {
      const mockPlayer = {
        id: 1,
        documentId: 'player-1',
        attributes: { 
          Name: 'Spieler 1',
          Note: 'Neue Notiz'
        }
      }
      
      vi.mocked(api.put).mockResolvedValueOnce({ data: mockPlayer })
      
      const store = usePlayerStore()
      await store.updatePlayer('player-1', { Note: 'Neue Notiz' })
      
      expect(api.put).toHaveBeenCalledWith(
        '/players/player-1',
        expect.objectContaining({ Note: 'Neue Notiz' })
      )
      expect(store.error).toBe(null)
    })

    it('erstellt einen neuen Spieler', async () => {
      const newPlayer = {
        documentId: 'new-player',
        attributes: { Name: 'Neuer Spieler' }
      }
      
      vi.mocked(api.post).mockResolvedValueOnce({ 
        data: { ...newPlayer, id: 3 }
      })
      
      const store = usePlayerStore()
      await store.createPlayer(newPlayer.attributes)
      
      expect(api.post).toHaveBeenCalledWith(
        '/players',
        expect.objectContaining(newPlayer.attributes)
      )
    })

    it('löscht einen Spieler', async () => {
      const documentId = 'player-to-delete'
      vi.mocked(api.delete).mockResolvedValueOnce({})
      
      const store = usePlayerStore()
      await store.deletePlayer(documentId)
      
      expect(api.delete).toHaveBeenCalledWith(`/players/${documentId}`)
    })

    it('behandelt Fehler beim Löschen eines Spielers', async () => {
      const errorMessage = 'Löschen fehlgeschlagen'
      vi.mocked(api.delete).mockRejectedValueOnce(new Error(errorMessage))
      
      const store = usePlayerStore()
      await expect(store.deletePlayer('invalid-id'))
        .rejects.toThrow(errorMessage)
      
      expect(store.error).toBe(errorMessage)
    })
  })
}) 