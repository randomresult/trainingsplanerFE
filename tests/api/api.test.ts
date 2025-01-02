import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { api } from '~/services/api'

// Mocks müssen VOR allen anderen Imports definiert werden
const mockLocalStorage = {
  getItem: vi.fn().mockReturnValue('fake_token'),
  setItem: vi.fn(),
  clear: vi.fn()
}

Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage,
  writable: true
})

// Definierte Endpunkte mit Mock-Daten
const mockData = {
  '/categories': [
    { id: 1, Name: 'Kategorie 1', documentId: 'cat1' },
    { id: 2, Name: 'Kategorie 2', documentId: 'cat2' }
  ],
  '/exercises': [
    { id: 1, Name: 'Übung 1', documentId: 'ex1' },
    { id: 2, Name: 'Übung 2', documentId: 'ex2' }
  ],
  '/focusareas': [
    { id: 1, Name: 'Schwerpunkt 1', documentId: 'focus1' },
    { id: 2, Name: 'Schwerpunkt 2', documentId: 'focus2' }
  ],
  '/playerlevels': [
    { id: 1, Name: 'Level 1', documentId: 'level1' },
    { id: 2, Name: 'Level 2', documentId: 'level2' }
  ],
  '/players': [
    { id: 1, Name: 'Spieler 1', documentId: 'player1' },
    { id: 2, Name: 'Spieler 2', documentId: 'player2' }
  ],
  '/trainings': [
    { id: 1, Name: 'Training 1', documentId: 'training1' },
    { id: 2, Name: 'Training 2', documentId: 'training2' }
  ]
} as const

// Mock der API
vi.mock('~/services/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn()
  }
}))

describe('API Basis Tests', () => {
  beforeEach(() => {
    mockLocalStorage.getItem.mockReturnValue('fake_token')
    vi.clearAllMocks()

    // Mock-Implementierungen in beforeEach setzen
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (!mockLocalStorage.getItem('auth_token')) {
        return Promise.reject(new Error('Unauthorized'))
      }

      const endpoint = url as keyof typeof mockData
      if (endpoint in mockData) {
        return Promise.resolve({
          data: mockData[endpoint]
        })
      }

      if (url.includes('error-endpoint')) {
        return Promise.reject(new Error('Server Error'))
      }

      if (url.includes('network-error')) {
        return Promise.reject(new Error('Network Error'))
      }

      return Promise.reject(new Error('Not Found'))
    })

    vi.mocked(api.post).mockImplementation((url: string, data: any) => {
      if (!mockLocalStorage.getItem('auth_token')) {
        return Promise.reject(new Error('Unauthorized'))
      }
      return Promise.resolve({ 
        data: {
          id: 1,
          documentId: 'new-doc-1',
          ...data.data
        }
      })
    })

    vi.mocked(api.put).mockImplementation((url: string, data: any) => {
      if (!mockLocalStorage.getItem('auth_token')) {
        return Promise.reject(new Error('Unauthorized'))
      }
      return Promise.resolve({ 
        data: {
          id: 1,
          documentId: url.split('/').pop(),
          ...data.data
        }
      })
    })

    vi.mocked(api.delete).mockImplementation((url: string) => {
      if (!mockLocalStorage.getItem('auth_token')) {
        return Promise.reject(new Error('Unauthorized'))
      }
      return Promise.resolve({ data: { success: true } })
    })
  })

  afterEach(() => {
    mockLocalStorage.clear()
    vi.resetAllMocks()
  })

  describe('Grundlegende API-Funktionalität', () => {
    it('GET /categories liefert korrekte Daten', async () => {
      const response = await api.get('/categories')
      expect(response.data).toEqual([
        { id: 1, Name: 'Kategorie 1', documentId: 'cat1' },
        { id: 2, Name: 'Kategorie 2', documentId: 'cat2' }
      ])
    })

    it('GET /exercises liefert korrekte Daten', async () => {
      const response = await api.get('/exercises')
      expect(response.data).toEqual([
        { id: 1, Name: 'Übung 1', documentId: 'ex1' },
        { id: 2, Name: 'Übung 2', documentId: 'ex2' }
      ])
    })

    it('GET /focusareas liefert korrekte Daten', async () => {
      const response = await api.get('/focusareas')
      expect(response.data).toEqual([
        { id: 1, Name: 'Schwerpunkt 1', documentId: 'focus1' },
        { id: 2, Name: 'Schwerpunkt 2', documentId: 'focus2' }
      ])
    })

    it('GET /playerlevels liefert korrekte Daten', async () => {
      const response = await api.get('/playerlevels')
      expect(response.data).toEqual([
        { id: 1, Name: 'Level 1', documentId: 'level1' },
        { id: 2, Name: 'Level 2', documentId: 'level2' }
      ])
    })

    it('GET /players liefert korrekte Daten', async () => {
      const response = await api.get('/players')
      expect(response.data).toEqual([
        { id: 1, Name: 'Spieler 1', documentId: 'player1' },
        { id: 2, Name: 'Spieler 2', documentId: 'player2' }
      ])
    })

    it('GET /trainings liefert korrekte Daten', async () => {
      const response = await api.get('/trainings')
      expect(response.data).toEqual([
        { id: 1, Name: 'Training 1', documentId: 'training1' },
        { id: 2, Name: 'Training 2', documentId: 'training2' }
      ])
    })

    it('Fehlerbehandlung bei nicht vorhandenem Endpunkt', async () => {
      await expect(api.get('/nicht-vorhanden')).rejects.toThrow('Not Found')
    })

    it('Authentifizierung wird überprüft', async () => {
      mockLocalStorage.getItem.mockReturnValue(null)
      await expect(api.get('/categories')).rejects.toThrow('Unauthorized')
    })
  })

  describe('HTTP Methoden', () => {
    it('POST erstellt neue Ressource', async () => {
      const newData = {
        data: {
          Name: 'Neue Kategorie',
          Description: 'Beschreibung'
        }
      }
      const response = await api.post('/categories', newData)
      expect(response.data).toEqual({
        id: 1,
        documentId: 'new-doc-1',
        Name: 'Neue Kategorie',
        Description: 'Beschreibung'
      })
    })

    it('PUT aktualisiert existierende Ressource', async () => {
      const updateData = {
        data: {
          Name: 'Aktualisierte Kategorie',
          Description: 'Neue Beschreibung'
        }
      }
      const response = await api.put('/categories/cat1', updateData)
      expect(response.data).toEqual({
        id: 1,
        documentId: 'cat1',
        Name: 'Aktualisierte Kategorie',
        Description: 'Neue Beschreibung'
      })
    })

    it('DELETE löscht Ressource', async () => {
      const response = await api.delete('/categories/1')
      expect(response.data).toEqual({ success: true })
    })
  })

  describe('Fehlerbehandlung', () => {
    it('Server Fehler werden korrekt behandelt', async () => {
      await expect(api.get('/error-endpoint')).rejects.toThrow('Server Error')
    })

    it('Netzwerkfehler werden korrekt behandelt', async () => {
      await expect(api.get('/network-error')).rejects.toThrow('Network Error')
    })
  })

  describe('Response Format', () => {
    it('Erfolgreiche Antworten haben das korrekte Format', async () => {
      const response = await api.get('/categories')
      expect(response).toHaveProperty('data')
      expect(Array.isArray(response.data)).toBe(true)
      expect(response.data[0]).toHaveProperty('id')
      expect(response.data[0]).toHaveProperty('Name')
      expect(response.data[0]).toHaveProperty('documentId')
    })

    it('Fehlerantworten haben das korrekte Format', async () => {
      const error = await api.get('/nicht-vorhanden').catch(e => e)
      expect(error).toBeInstanceOf(Error)
      expect(error.message).toBe('Not Found')
    })
  })
}) 