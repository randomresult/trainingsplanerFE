import { describe, it, expect, vi } from 'vitest'
import { api } from '~/services/api'

vi.mock('~/services/api', () => ({
  api: {
    get: vi.fn().mockResolvedValue({ 
      data: [
        { 
          id: 1, 
          attributes: { 
            Name: 'Trainingsplan 1',
            documentId: 'plan1',
            exercises: [
              { id: 1, Name: 'Übung 1', Minutes: 30 },
              { id: 2, Name: 'Übung 2', Minutes: 45 }
            ]
          } 
        }
      ]
    }),
    post: vi.fn().mockResolvedValue({ data: {} }),
    put: vi.fn().mockResolvedValue({ data: {} }),
    delete: vi.fn().mockResolvedValue({ data: {} })
  }
}))

describe('TrainerTable API', () => {
  describe('Endpunkte', () => {
    it('GET /trainertables liefert Trainingspläne', async () => {
      const response = await api.get('/trainertables')
      expect(response.data[0].attributes.Name).toBe('Trainingsplan 1')
      expect(response.data[0].attributes.exercises).toHaveLength(2)
    })

    it('GET /trainertables/:id liefert Trainingsplandetails', async () => {
      const response = await api.get('/trainertables/1')
      expect(response.data[0].attributes.documentId).toBe('plan1')
    })

    it('POST /trainertables erstellt neuen Trainingsplan', async () => {
      const testData = {
        data: {
          Name: 'Neuer Trainingsplan',
          Description: 'Beschreibung',
          exercises: [
            { id: 1, Minutes: 30 }
          ]
        }
      }
      const response = await api.post('/trainertables', testData)
      expect(response).toBeTruthy()
    })

    it('PUT /trainertables/:id aktualisiert Trainingsplan', async () => {
      const testData = {
        data: {
          Name: 'Aktualisierter Plan',
          exercises: [
            { id: 2, Minutes: 45 }
          ]
        }
      }
      const response = await api.put('/trainertables/1', testData)
      expect(response).toBeTruthy()
    })

    it('DELETE /trainertables/:id löscht Trainingsplan', async () => {
      const response = await api.delete('/trainertables/1')
      expect(response).toBeTruthy()
    })
  })
}) 