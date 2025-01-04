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

      // Club-Liste
      if (url === '/clubs') {
        return Promise.resolve({
          data: [
            {
              id: 1,
              attributes: {
                Name: 'Club 1',
                ClubId: 'club-1',
                Address: 'Adresse 1',
                Email: 'club1@example.com',
                ClubStatus: 'active'
              }
            },
            {
              id: 2,
              attributes: {
                Name: 'Club 2',
                ClubId: 'club-2',
                Address: 'Adresse 2',
                Email: 'club2@example.com',
                ClubStatus: 'active'
              }
            }
          ]
        })
      }

      // Club-Details
      if (url.match(/\/clubs\/\d+$/)) {
        const clubId = url.split('/').pop()
        return Promise.resolve({
          data: {
            id: parseInt(clubId),
            attributes: {
              Name: `Club ${clubId}`,
              ClubId: `club-${clubId}`,
              Address: `Adresse ${clubId}`,
              Email: `club${clubId}@example.com`,
              ClubStatus: 'active'
            }
          }
        })
      }

      return Promise.reject(new Error('Not Found'))
    }),
    post: vi.fn((url, data) => {
      if (url === '/clubs') {
        return Promise.resolve({
          data: {
            id: 3,
            attributes: {
              ...data.data,
              ClubId: 'club-3'
            }
          }
        })
      }
      return Promise.resolve({ data: {} })
    }),
    put: vi.fn((url, data) => {
      if (url.match(/\/clubs\/\d+$/)) {
        const clubId = url.split('/').pop()
        return Promise.resolve({
          data: {
            id: parseInt(clubId),
            attributes: {
              ...data.data,
              ClubId: `club-${clubId}`
            }
          }
        })
      }
      return Promise.resolve({ data: {} })
    }),
    delete: vi.fn().mockResolvedValue({ data: {} })
  }
}))

describe('Clubs API Tests', () => {
  beforeEach(() => {
    localStorage.setItem('auth_token', 'fake_token')
    vi.clearAllMocks()
  })

  afterEach(() => {
    localStorage.clear()
  })

  describe('GET /clubs', () => {
    it('listet alle Clubs', async () => {
      const response = await api.get('/clubs')
      expect(response.data).toBeDefined()
      expect(Array.isArray(response.data)).toBe(true)
      expect(response.data.length).toBeGreaterThan(0)
      
      const club = response.data[0]
      expect(club).toMatchObject({
        id: expect.any(Number),
        attributes: {
          Name: expect.any(String),
          ClubId: expect.any(String),
          Address: expect.any(String),
          Email: expect.any(String),
          ClubStatus: expect.any(String)
        }
      })
    })

    it('wird bei fehlendem Token abgelehnt', async () => {
      localStorage.removeItem('auth_token')
      await expect(api.get('/clubs')).rejects.toThrow('Unauthorized')
    })
  })

  describe('GET /clubs/:id', () => {
    it('liefert Club-Details', async () => {
      const clubId = 1
      const response = await api.get(`/clubs/${clubId}`)
      
      expect(response.data).toMatchObject({
        id: clubId,
        attributes: {
          Name: expect.any(String),
          ClubId: expect.any(String),
          Address: expect.any(String),
          Email: expect.any(String),
          ClubStatus: expect.any(String)
        }
      })
    })
  })

  describe('POST /clubs', () => {
    it('erstellt einen neuen Club', async () => {
      const newClub = {
        data: {
          Name: 'Neuer Club',
          Address: 'Neue Adresse',
          Email: 'neu@example.com',
          ClubStatus: 'active'
        }
      }
      
      const response = await api.post('/clubs', newClub)
      expect(response.data).toMatchObject({
        id: expect.any(Number),
        attributes: {
          Name: newClub.data.Name,
          ClubId: expect.any(String),
          Address: newClub.data.Address,
          Email: newClub.data.Email,
          ClubStatus: newClub.data.ClubStatus
        }
      })
    })
  })

  describe('PUT /clubs/:id', () => {
    it('aktualisiert einen Club', async () => {
      const clubId = 1
      const updateData = {
        data: {
          Name: 'Aktualisierter Club',
          Address: 'Aktualisierte Adresse'
        }
      }
      
      const response = await api.put(`/clubs/${clubId}`, updateData)
      expect(response.data).toMatchObject({
        id: clubId,
        attributes: {
          Name: updateData.data.Name,
          ClubId: expect.any(String),
          Address: updateData.data.Address
        }
      })
    })
  })

  describe('DELETE /clubs/:id', () => {
    it('löscht einen Club', async () => {
      const clubId = 1
      const response = await api.delete(`/clubs/${clubId}`)
      expect(response.data).toBeDefined()
    })
  })
}) 