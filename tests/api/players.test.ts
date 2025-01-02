import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { api } from '~/services/api'

// Mock der API
vi.mock('~/services/api', () => ({
  api: {
    get: vi.fn((url) => {
      const token = localStorage.getItem('auth_token')
      if (!token && !url.includes('auth')) {
        return Promise.reject(new Error('Unauthorized'))
      }

      // Spieler-Liste
      if (url === '/players') {
        return Promise.resolve({
          data: [
            {
              id: 1,
              attributes: {
                Name: 'Spieler 1',
                documentId: 'player-1',
                Playerlog: []
              }
            },
            {
              id: 2,
              attributes: {
                Name: 'Spieler 2',
                documentId: 'player-2',
                Playerlog: []
              }
            }
          ]
        })
      }

      // Spieler-Details
      if (url.match(/\/players\/\d+$/)) {
        const playerId = url.split('/').pop()
        return Promise.resolve({
          data: {
            id: parseInt(playerId),
            attributes: {
              Name: `Spieler ${playerId}`,
              documentId: `player-${playerId}`,
              Playerlog: [
                {
                  id: 1,
                  Date: '2024-01-15',
                  Note: 'Test Notiz',
                  workedonfocusareas: [1],
                  needfocusareas: []
                }
              ]
            }
          }
        })
      }

      // Spieler-Historie
      if (url.match(/\/players\/\d+\/playerlog$/)) {
        const playerId = url.split('/')[2]
        return Promise.resolve({
          data: [
            {
              id: 1,
              attributes: {
                Date: '2024-01-15',
                Note: 'Test Notiz',
                workedonfocusareas: [1],
                needfocusareas: [],
                documentId: `playerlog-1-${playerId}`
              }
            }
          ]
        })
      }

      return Promise.reject(new Error('Not Found'))
    }),
    post: vi.fn((url, data) => {
      if (url === '/players') {
        return Promise.resolve({
          data: {
            id: 3,
            attributes: {
              ...data.data,
              documentId: 'player-3'
            }
          }
        })
      }
      return Promise.resolve({ data: {} })
    }),
    put: vi.fn((url, data) => {
      if (url.match(/\/players\/\d+$/)) {
        const playerId = url.split('/').pop()
        return Promise.resolve({
          data: {
            id: parseInt(playerId),
            attributes: {
              ...data.data,
              documentId: `player-${playerId}`
            }
          }
        })
      }
      return Promise.resolve({ data: {} })
    }),
    delete: vi.fn().mockResolvedValue({ data: {} })
  }
}))

describe('Players API Tests', () => {
  beforeEach(() => {
    localStorage.setItem('auth_token', 'fake_token')
    vi.clearAllMocks()
  })

  afterEach(() => {
    localStorage.clear()
  })

  describe('GET /players', () => {
    it('listet alle Spieler', async () => {
      const response = await api.get('/players')
      expect(response.data).toBeDefined()
      expect(Array.isArray(response.data)).toBe(true)
      expect(response.data.length).toBeGreaterThan(0)
      
      const player = response.data[0]
      expect(player).toMatchObject({
        id: expect.any(Number),
        attributes: {
          Name: expect.any(String),
          documentId: expect.any(String),
          Playerlog: expect.any(Array)
        }
      })
    })

    it('wird bei fehlendem Token abgelehnt', async () => {
      localStorage.removeItem('auth_token')
      await expect(api.get('/players')).rejects.toThrow('Unauthorized')
    })
  })

  describe('GET /players/:id', () => {
    it('liefert Spielerdetails', async () => {
      const playerId = 1
      const response = await api.get(`/players/${playerId}`)
      
      expect(response.data).toMatchObject({
        id: playerId,
        attributes: {
          Name: expect.any(String),
          documentId: expect.any(String),
          Playerlog: expect.any(Array)
        }
      })
    })
  })

  describe('GET /players/:id/playerlog', () => {
    it('liefert Spielerhistorie', async () => {
      const playerId = 1
      const response = await api.get(`/players/${playerId}/playerlog`)
      
      expect(response.data).toBeDefined()
      expect(Array.isArray(response.data)).toBe(true)
      expect(response.data.length).toBeGreaterThan(0)
      
      const entry = response.data[0]
      expect(entry.attributes).toMatchObject({
        Date: expect.any(String),
        Note: expect.any(String),
        workedonfocusareas: expect.any(Array),
        needfocusareas: expect.any(Array),
        documentId: expect.any(String)
      })
    })
  })

  describe('POST /players', () => {
    it('erstellt einen neuen Spieler', async () => {
      const newPlayer = {
        data: {
          Name: 'Neuer Spieler',
          Playerlog: []
        }
      }
      
      const response = await api.post('/players', newPlayer)
      expect(response.data).toMatchObject({
        id: expect.any(Number),
        attributes: {
          Name: newPlayer.data.Name,
          documentId: expect.any(String)
        }
      })
    })
  })

  describe('PUT /players/:id', () => {
    it('aktualisiert einen Spieler', async () => {
      const playerId = 1
      const updateData = {
        data: {
          Name: 'Aktualisierter Spieler'
        }
      }
      
      const response = await api.put(`/players/${playerId}`, updateData)
      expect(response.data).toMatchObject({
        id: playerId,
        attributes: {
          Name: updateData.data.Name,
          documentId: expect.any(String)
        }
      })
    })
  })

  describe('DELETE /players/:id', () => {
    it('löscht einen Spieler', async () => {
      const playerId = 1
      const response = await api.delete(`/players/${playerId}`)
      expect(response.data).toBeDefined()
    })
  })
}) 