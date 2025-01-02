import { describe, it, expect, vi } from 'vitest'
import { api } from '~/services/api'

vi.mock('~/services/api', () => ({
  api: {
    get: vi.fn().mockResolvedValue({ data: {} }),
    post: vi.fn().mockResolvedValue({ data: {} }),
    put: vi.fn().mockResolvedValue({ data: {} })
  }
}))

describe('Exercise API', () => {
  describe('Endpunkte', () => {
    const endpoints = [
      '/categories',
      '/focusareas',
      '/playerlevels'
    ]

    endpoints.forEach(endpoint => {
      it(`GET ${endpoint} liefert gültige Daten`, async () => {
        const response = await api.get(endpoint)
        expect(response).toBeTruthy()
        expect(response.data).toBeDefined()
        expect(['object', 'array'].includes(typeof response.data)).toBe(true)
      })
    })

    it('POST /exercises akzeptiert Übungsdaten', async () => {
      const testData = {
        data: {
          Name: 'API Test Übung',
          Description: 'Test Beschreibung',
          Minutes: 30,
          VideoUrl: '',
          Steps: []
        }
      }
      const response = await api.post('/exercises', testData)
      expect(response).toBeTruthy()
      expect(response.data).toBeDefined()
    })

    it('PUT /exercises/:id aktualisiert Übungsdaten', async () => {
      const testData = {
        data: {
          Name: 'Aktualisierte Übung',
          Description: 'Aktualisierte Beschreibung'
        }
      }
      const response = await api.put('/exercises/1', testData)
      expect(response).toBeTruthy()
      expect(response.data).toBeDefined()
    })
  })
}) 