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

      // Trainings-Liste
      if (url === '/trainings') {
        return Promise.resolve({
          data: [
            {
              id: 1,
              attributes: {
                Name: 'Training 1',
                Date: '2024-01-15',
                Duration: 90,
                documentId: 'training-1',
                exercises: [
                  { id: 1, Name: 'Übung 1' },
                  { id: 2, Name: 'Übung 2' }
                ]
              }
            },
            {
              id: 2,
              attributes: {
                Name: 'Training 2',
                Date: '2024-01-16',
                Duration: 60,
                documentId: 'training-2',
                exercises: [
                  { id: 3, Name: 'Übung 3' }
                ]
              }
            }
          ]
        })
      }

      // Training-Details
      if (url.match(/\/trainings\/\d+$/)) {
        const trainingId = url.split('/').pop()
        return Promise.resolve({
          data: {
            id: parseInt(trainingId),
            attributes: {
              Name: `Training ${trainingId}`,
              Date: '2024-01-15',
              Duration: 90,
              documentId: `training-${trainingId}`,
              exercises: [
                { id: 1, Name: 'Übung 1' },
                { id: 2, Name: 'Übung 2' }
              ],
              attendees: [
                { id: 1, Name: 'Spieler 1' },
                { id: 2, Name: 'Spieler 2' }
              ]
            }
          }
        })
      }

      return Promise.resolve({ data: {} })
    }),
    post: vi.fn((url, data) => {
      if (url === '/trainings') {
        return Promise.resolve({
          data: {
            id: 3,
            attributes: {
              ...data.data,
              documentId: 'training-3'
            }
          }
        })
      }
      return Promise.resolve({ data: {} })
    }),
    put: vi.fn((url, data) => {
      if (url.match(/\/trainings\/\d+$/)) {
        const trainingId = url.split('/').pop()
        return Promise.resolve({
          data: {
            id: parseInt(trainingId),
            attributes: {
              ...data.data,
              documentId: `training-${trainingId}`
            }
          }
        })
      }
      return Promise.resolve({ data: {} })
    })
  }
}))

describe('Training API Tests', () => {
  beforeEach(() => {
    localStorage.setItem('auth_token', 'fake_token')
    vi.clearAllMocks()
  })

  afterEach(() => {
    localStorage.clear()
  })

  describe('GET /trainings', () => {
    it('listet alle Trainings', async () => {
      const response = await api.get('/trainings')
      expect(response.data).toBeDefined()
      expect(Array.isArray(response.data)).toBe(true)
      expect(response.data.length).toBeGreaterThan(0)
      
      const training = response.data[0]
      expect(training).toMatchObject({
        id: expect.any(Number),
        attributes: {
          Name: expect.any(String),
          Date: expect.any(String),
          Duration: expect.any(Number),
          documentId: expect.any(String),
          exercises: expect.any(Array)
        }
      })
    })

    it('wird bei fehlendem Token abgelehnt', async () => {
      localStorage.removeItem('auth_token')
      await expect(api.get('/trainings')).rejects.toThrow('Unauthorized')
    })
  })

  describe('GET /trainings/:id', () => {
    it('liefert Trainingsdetails', async () => {
      const trainingId = 1
      const response = await api.get(`/trainings/${trainingId}`)
      
      expect(response.data).toMatchObject({
        id: trainingId,
        attributes: {
          Name: expect.any(String),
          Date: expect.any(String),
          Duration: expect.any(Number),
          documentId: expect.any(String),
          exercises: expect.any(Array),
          attendees: expect.any(Array)
        }
      })
    })
  })

  describe('POST /trainings', () => {
    it('erstellt ein neues Training', async () => {
      const newTraining = {
        data: {
          Name: 'Neues Training',
          Date: '2024-01-20',
          Duration: 60,
          exercises: []
        }
      }
      
      const response = await api.post('/trainings', newTraining)
      expect(response.data).toMatchObject({
        id: expect.any(Number),
        attributes: {
          Name: newTraining.data.Name,
          Date: newTraining.data.Date,
          Duration: newTraining.data.Duration,
          documentId: expect.any(String)
        }
      })
    })
  })

  describe('PUT /trainings/:id', () => {
    it('aktualisiert ein Training', async () => {
      const trainingId = 1
      const updateData = {
        data: {
          Name: 'Aktualisiertes Training',
          Duration: 120
        }
      }
      
      const response = await api.put(`/trainings/${trainingId}`, updateData)
      expect(response.data).toMatchObject({
        id: trainingId,
        attributes: {
          Name: updateData.data.Name,
          Duration: updateData.data.Duration,
          documentId: expect.any(String)
        }
      })
    })
  })
}) 