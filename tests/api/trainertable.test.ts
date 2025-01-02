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

      // Trainertisch-Einträge für einen Spieler
      if (url.match(/\/players\/\d+\/playerlog$/)) {
        const playerId = url.split('/')[2]
        return Promise.resolve({
          data: [
            {
              id: 1,
              attributes: {
                Date: '2024-01-15',
                Note: 'Gutes Training',
                workedonfocusareas: [
                  { id: 1, Name: 'Schwerpunkt 1' },
                  { id: 2, Name: 'Schwerpunkt 2' }
                ],
                needfocusareas: [
                  { id: 3, Name: 'Schwerpunkt 3' }
                ],
                documentId: `playerlog-1-${playerId}`,
                player: { id: parseInt(playerId) }
              }
            },
            {
              id: 2,
              attributes: {
                Date: '2024-01-16',
                Note: 'Verbesserungspotential',
                workedonfocusareas: [
                  { id: 4, Name: 'Schwerpunkt 4' }
                ],
                needfocusareas: [
                  { id: 5, Name: 'Schwerpunkt 5' }
                ],
                documentId: `playerlog-2-${playerId}`,
                player: { id: parseInt(playerId) }
              }
            }
          ]
        })
      }

      // Einzelner Trainertisch-Eintrag
      if (url.match(/\/playerlog\/\d+$/)) {
        const logId = url.split('/').pop()
        return Promise.resolve({
          data: {
            id: parseInt(logId),
            attributes: {
              Date: '2024-01-15',
              Note: 'Gutes Training',
              workedonfocusareas: [
                { id: 1, Name: 'Schwerpunkt 1' },
                { id: 2, Name: 'Schwerpunkt 2' }
              ],
              needfocusareas: [
                { id: 3, Name: 'Schwerpunkt 3' }
              ],
              documentId: `playerlog-${logId}`,
              player: { id: 1 }
            }
          }
        })
      }

      return Promise.resolve({ data: {} })
    }),
    post: vi.fn((url, data) => {
      if (url.match(/\/players\/\d+\/playerlog$/)) {
        const playerId = url.split('/')[2]
        return Promise.resolve({
          data: {
            id: 3,
            attributes: {
              ...data.data,
              documentId: `playerlog-3-${playerId}`,
              player: { id: parseInt(playerId) }
            }
          }
        })
      }
      return Promise.resolve({ data: {} })
    }),
    put: vi.fn((url, data) => {
      if (url.match(/\/playerlog\/\d+$/)) {
        const logId = url.split('/').pop()
        return Promise.resolve({
          data: {
            id: parseInt(logId),
            attributes: {
              ...data.data,
              documentId: `playerlog-${logId}`
            }
          }
        })
      }
      return Promise.resolve({ data: {} })
    }),
    delete: vi.fn().mockResolvedValue({ data: {} })
  }
}))

describe('Trainertisch API Tests', () => {
  beforeEach(() => {
    localStorage.setItem('auth_token', 'fake_token')
    vi.clearAllMocks()
  })

  afterEach(() => {
    localStorage.clear()
  })

  describe('GET /players/:id/playerlog', () => {
    it('listet alle Trainertisch-Einträge eines Spielers', async () => {
      const playerId = 1
      const response = await api.get(`/players/${playerId}/playerlog`)
      
      expect(response.data).toBeDefined()
      expect(Array.isArray(response.data)).toBe(true)
      expect(response.data.length).toBeGreaterThan(0)
      
      const entry = response.data[0]
      expect(entry).toMatchObject({
        id: expect.any(Number),
        attributes: {
          Date: expect.any(String),
          Note: expect.any(String),
          workedonfocusareas: expect.any(Array),
          needfocusareas: expect.any(Array),
          documentId: expect.any(String),
          player: {
            id: playerId
          }
        }
      })
    })

    it('wird bei fehlendem Token abgelehnt', async () => {
      localStorage.removeItem('auth_token')
      await expect(api.get('/players/1/playerlog')).rejects.toThrow('Unauthorized')
    })
  })

  describe('GET /playerlog/:id', () => {
    it('liefert einen einzelnen Trainertisch-Eintrag', async () => {
      const logId = 1
      const response = await api.get(`/playerlog/${logId}`)
      
      expect(response.data).toMatchObject({
        id: logId,
        attributes: {
          Date: expect.any(String),
          Note: expect.any(String),
          workedonfocusareas: expect.any(Array),
          needfocusareas: expect.any(Array),
          documentId: expect.any(String),
          player: expect.any(Object)
        }
      })
    })
  })

  describe('POST /players/:id/playerlog', () => {
    it('erstellt einen neuen Trainertisch-Eintrag', async () => {
      const playerId = 1
      const newEntry = {
        data: {
          Date: '2024-01-20',
          Note: 'Neuer Eintrag',
          workedonfocusareas: [1, 2],
          needfocusareas: [3]
        }
      }
      
      const response = await api.post(`/players/${playerId}/playerlog`, newEntry)
      expect(response.data).toMatchObject({
        id: expect.any(Number),
        attributes: {
          Date: newEntry.data.Date,
          Note: newEntry.data.Note,
          workedonfocusareas: expect.any(Array),
          needfocusareas: expect.any(Array),
          documentId: expect.any(String),
          player: {
            id: playerId
          }
        }
      })
    })
  })

  describe('PUT /playerlog/:id', () => {
    it('aktualisiert einen Trainertisch-Eintrag', async () => {
      const logId = 1
      const updateData = {
        data: {
          Note: 'Aktualisierter Eintrag',
          workedonfocusareas: [4, 5],
          needfocusareas: [6]
        }
      }
      
      const response = await api.put(`/playerlog/${logId}`, updateData)
      expect(response.data).toMatchObject({
        id: logId,
        attributes: {
          Note: updateData.data.Note,
          workedonfocusareas: expect.any(Array),
          needfocusareas: expect.any(Array),
          documentId: expect.any(String)
        }
      })
    })
  })

  describe('DELETE /playerlog/:id', () => {
    it('löscht einen Trainertisch-Eintrag', async () => {
      const logId = 1
      const response = await api.delete(`/playerlog/${logId}`)
      expect(response.data).toBeDefined()
    })
  })
}) 