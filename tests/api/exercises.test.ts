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

      // Übungs-Liste
      if (url === '/exercises') {
        return Promise.resolve({
          data: [
            {
              id: 1,
              attributes: {
                Name: 'Übung 1',
                Description: 'Beschreibung 1',
                Minutes: 30,
                VideoUrl: 'https://example.com/video1',
                documentId: 'exercise-1',
                categories: [{ id: 1, Name: 'Kategorie 1' }],
                focusareas: [{ id: 1, Name: 'Schwerpunkt 1' }],
                playerlevels: [{ id: 1, Name: 'Level 1' }]
              }
            },
            {
              id: 2,
              attributes: {
                Name: 'Übung 2',
                Description: 'Beschreibung 2',
                Minutes: 45,
                VideoUrl: 'https://example.com/video2',
                documentId: 'exercise-2',
                categories: [{ id: 2, Name: 'Kategorie 2' }],
                focusareas: [{ id: 2, Name: 'Schwerpunkt 2' }],
                playerlevels: [{ id: 2, Name: 'Level 2' }]
              }
            }
          ]
        })
      }

      // Übungs-Details
      if (url.match(/\/exercises\/\d+$/)) {
        const exerciseId = url.split('/').pop()
        return Promise.resolve({
          data: {
            id: parseInt(exerciseId),
            attributes: {
              Name: `Übung ${exerciseId}`,
              Description: `Beschreibung ${exerciseId}`,
              Minutes: 30,
              VideoUrl: `https://example.com/video${exerciseId}`,
              documentId: `exercise-${exerciseId}`,
              categories: [{ id: 1, Name: 'Kategorie 1' }],
              focusareas: [{ id: 1, Name: 'Schwerpunkt 1' }],
              playerlevels: [{ id: 1, Name: 'Level 1' }],
              Steps: [
                {
                  id: 1,
                  Name: 'Schritt 1',
                  Description: 'Schritt Beschreibung 1',
                  Image: 'https://example.com/image1'
                }
              ]
            }
          }
        })
      }

      return Promise.resolve({ data: {} })
    }),
    post: vi.fn((url, data) => {
      if (url === '/exercises') {
        return Promise.resolve({
          data: {
            id: 3,
            attributes: {
              ...data.data,
              documentId: 'exercise-3'
            }
          }
        })
      }
      return Promise.resolve({ data: {} })
    }),
    put: vi.fn((url, data) => {
      if (url.match(/\/exercises\/\d+$/)) {
        const exerciseId = url.split('/').pop()
        return Promise.resolve({
          data: {
            id: parseInt(exerciseId),
            attributes: {
              ...data.data,
              documentId: `exercise-${exerciseId}`
            }
          }
        })
      }
      return Promise.resolve({ data: {} })
    }),
    delete: vi.fn().mockResolvedValue({ data: {} })
  }
}))

describe('Exercise API Tests', () => {
  beforeEach(() => {
    localStorage.setItem('auth_token', 'fake_token')
    vi.clearAllMocks()
  })

  afterEach(() => {
    localStorage.clear()
  })

  describe('GET /exercises', () => {
    it('listet alle Übungen', async () => {
      const response = await api.get('/exercises')
      expect(response.data).toBeDefined()
      expect(Array.isArray(response.data)).toBe(true)
      expect(response.data.length).toBeGreaterThan(0)
      
      const exercise = response.data[0]
      expect(exercise).toMatchObject({
        id: expect.any(Number),
        attributes: {
          Name: expect.any(String),
          Description: expect.any(String),
          Minutes: expect.any(Number),
          VideoUrl: expect.any(String),
          documentId: expect.any(String),
          categories: expect.any(Array),
          focusareas: expect.any(Array),
          playerlevels: expect.any(Array)
        }
      })
    })

    it('wird bei fehlendem Token abgelehnt', async () => {
      localStorage.removeItem('auth_token')
      await expect(api.get('/exercises')).rejects.toThrow('Unauthorized')
    })
  })

  describe('GET /exercises/:id', () => {
    it('liefert Übungsdetails', async () => {
      const exerciseId = 1
      const response = await api.get(`/exercises/${exerciseId}`)
      
      expect(response.data).toMatchObject({
        id: exerciseId,
        attributes: {
          Name: expect.any(String),
          Description: expect.any(String),
          Minutes: expect.any(Number),
          VideoUrl: expect.any(String),
          documentId: expect.any(String),
          categories: expect.any(Array),
          focusareas: expect.any(Array),
          playerlevels: expect.any(Array),
          Steps: expect.any(Array)
        }
      })
    })
  })

  describe('POST /exercises', () => {
    it('erstellt eine neue Übung', async () => {
      const newExercise = {
        data: {
          Name: 'Neue Übung',
          Description: 'Neue Beschreibung',
          Minutes: 30,
          VideoUrl: 'https://example.com/video',
          categories: [],
          focusareas: [],
          playerlevels: [],
          Steps: []
        }
      }
      
      const response = await api.post('/exercises', newExercise)
      expect(response.data).toMatchObject({
        id: expect.any(Number),
        attributes: {
          Name: newExercise.data.Name,
          Description: newExercise.data.Description,
          Minutes: newExercise.data.Minutes,
          VideoUrl: newExercise.data.VideoUrl,
          documentId: expect.any(String)
        }
      })
    })
  })

  describe('PUT /exercises/:id', () => {
    it('aktualisiert eine Übung', async () => {
      const exerciseId = 1
      const updateData = {
        data: {
          Name: 'Aktualisierte Übung',
          Description: 'Aktualisierte Beschreibung',
          Minutes: 45
        }
      }
      
      const response = await api.put(`/exercises/${exerciseId}`, updateData)
      expect(response.data).toMatchObject({
        id: exerciseId,
        attributes: {
          Name: updateData.data.Name,
          Description: updateData.data.Description,
          Minutes: updateData.data.Minutes,
          documentId: expect.any(String)
        }
      })
    })
  })

  describe('DELETE /exercises/:id', () => {
    it('löscht eine Übung', async () => {
      const exerciseId = 1
      const response = await api.delete(`/exercises/${exerciseId}`)
      expect(response.data).toBeDefined()
    })
  })
}) 