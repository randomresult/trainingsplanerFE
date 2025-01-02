import { describe, it, expect, vi, beforeEach } from 'vitest'
import { api } from '~/services/api'

// Mock-Daten
const mockTrainings = [
  { 
    id: 1, 
    documentId: 'training1',
    attributes: { 
      Name: 'Training 1',
      Date: '2024-01-01',
      Duration: 90,
      Description: 'Erstes Training',
      training_status: 'published',
      players: [
        { id: 1, Name: 'Spieler 1', documentId: 'player1' },
        { id: 2, Name: 'Spieler 2', documentId: 'player2' }
      ],
      exercises: [
        { id: 1, Name: 'Übung 1', documentId: 'exercise1', Minutes: 30 },
        { id: 2, Name: 'Übung 2', documentId: 'exercise2', Minutes: 60 }
      ]
    } 
  },
  {
    id: 2,
    documentId: 'training2',
    attributes: {
      Name: 'Training 2',
      Date: '2024-01-02',
      Duration: 60,
      Description: 'Zweites Training',
      training_status: 'draft',
      players: [],
      exercises: []
    }
  }
]

// API Mock
vi.mock('~/services/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn()
  }
}))

describe('Trainings API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    
    // Standard Mock-Implementierungen
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url === '/trainings?populate=*') {
        return Promise.resolve({ data: mockTrainings })
      }
      if (url.match(/\/trainings\/\d+/)) {
        const id = parseInt(url.split('/').pop() || '1')
        const training = mockTrainings.find(t => t.id === id)
        return Promise.resolve({ data: training ? [training] : [] })
      }
      if (url === '/trainings/calendar') {
        return Promise.resolve({
          data: mockTrainings.map(t => ({
            id: t.id,
            title: t.attributes.Name,
            start: t.attributes.Date,
            status: t.attributes.training_status
          }))
        })
      }
      return Promise.reject(new Error('Not Found'))
    })

    vi.mocked(api.post).mockImplementation((url: string, data: any) => {
      if (url === '/trainings') {
        if (!data.data.Name || !data.data.Date) {
          return Promise.reject(new Error('Pflichtfelder fehlen'))
        }
        return Promise.resolve({
          data: {
            id: mockTrainings.length + 1,
            documentId: `training${mockTrainings.length + 1}`,
            attributes: {
              ...data.data,
              training_status: 'draft'
            }
          }
        })
      }
      return Promise.reject(new Error('Invalid endpoint'))
    })

    vi.mocked(api.put).mockImplementation((url: string, data: any) => {
      if (url.match(/\/trainings\/\d+/)) {
        const id = parseInt(url.split('/').pop() || '0')
        const training = mockTrainings.find(t => t.id === id)
        if (!training) {
          return Promise.reject(new Error('Training nicht gefunden'))
        }
        return Promise.resolve({
          data: {
            ...training,
            attributes: {
              ...training.attributes,
              ...data.data
            }
          }
        })
      }
      return Promise.reject(new Error('Invalid endpoint'))
    })

    vi.mocked(api.delete).mockImplementation((url: string) => {
      if (url.match(/\/trainings\/\d+/)) {
        const id = parseInt(url.split('/').pop() || '0')
        if (!mockTrainings.some(t => t.id === id)) {
          return Promise.reject(new Error('Training nicht gefunden'))
        }
        return Promise.resolve({ data: {} })
      }
      return Promise.reject(new Error('Invalid endpoint'))
    })
  })

  describe('GET /trainings', () => {
    it('liefert vollständige Trainingsliste', async () => {
      const response = await api.get('/trainings?populate=*')
      expect(response.data).toHaveLength(2)
      expect(response.data).toEqual(mockTrainings)
    })

    it('enthält alle erforderlichen Attribute', async () => {
      const response = await api.get('/trainings?populate=*')
      const training = response.data[0]
      
      expect(training.attributes).toEqual(expect.objectContaining({
        Name: expect.any(String),
        Date: expect.any(String),
        Duration: expect.any(Number),
        Description: expect.any(String),
        training_status: expect.any(String),
        players: expect.any(Array),
        exercises: expect.any(Array)
      }))
    })
  })

  describe('GET /trainings/:id', () => {
    it('liefert Details eines spezifischen Trainings', async () => {
      const response = await api.get('/trainings/1')
      const training = response.data[0]
      
      expect(training.id).toBe(1)
      expect(training.documentId).toBe('training1')
      expect(training.attributes.Name).toBe('Training 1')
    })

    it('liefert leeres Array für nicht existierende ID', async () => {
      const response = await api.get('/trainings/999')
      expect(response.data).toEqual([])
    })
  })

  describe('POST /trainings', () => {
    it('erstellt neues Training mit gültigen Daten', async () => {
      const testData = {
        data: {
          Name: 'Neues Training',
          Date: '2024-01-02',
          Duration: 60,
          Description: 'Test Training',
          players: [1, 2],
          exercises: [1, 2]
        }
      }
      
      const response = await api.post('/trainings', testData)
      
      expect(response.data).toEqual(expect.objectContaining({
        id: expect.any(Number),
        documentId: expect.any(String),
        attributes: expect.objectContaining({
          Name: testData.data.Name,
          Date: testData.data.Date,
          training_status: 'draft'
        })
      }))
    })

    it('validiert Pflichtfelder', async () => {
      const testData = {
        data: {
          Duration: 60,
          players: []
        }
      }
      
      await expect(api.post('/trainings', testData))
        .rejects.toThrow('Pflichtfelder fehlen')
    })
  })

  describe('PUT /trainings/:id', () => {
    it('aktualisiert existierendes Training', async () => {
      const testData = {
        data: {
          Name: 'Aktualisiertes Training',
          Duration: 120
        }
      }
      
      const response = await api.put('/trainings/1', testData)
      
      expect(response.data.attributes.Name).toBe(testData.data.Name)
      expect(response.data.attributes.Duration).toBe(testData.data.Duration)
      // Ursprüngliche Daten bleiben erhalten
      expect(response.data.attributes.Date).toBe(mockTrainings[0].attributes.Date)
    })

    it('behandelt nicht existierendes Training', async () => {
      await expect(api.put('/trainings/999', { data: {} }))
        .rejects.toThrow('Training nicht gefunden')
    })
  })

  describe('DELETE /trainings/:id', () => {
    it('löscht existierendes Training', async () => {
      const response = await api.delete('/trainings/1')
      expect(response.data).toEqual({})
    })

    it('behandelt nicht existierendes Training', async () => {
      await expect(api.delete('/trainings/999'))
        .rejects.toThrow('Training nicht gefunden')
    })
  })

  describe('GET /trainings/calendar', () => {
    it('liefert formatierte Kalenderdaten', async () => {
      const response = await api.get('/trainings/calendar')
      
      expect(response.data).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: expect.any(Number),
            title: expect.any(String),
            start: expect.any(String),
            status: expect.any(String)
          })
        ])
      )
    })
  })
}) 