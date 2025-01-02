import { describe, it, expect, vi, beforeEach } from 'vitest'
import { api } from '~/services/api'

// Mock-Daten
const mockPlayers = [
  { 
    id: 1, 
    documentId: 'player1',
    attributes: { 
      Name: 'Spieler 1',
      firstname: 'Max',
      QTTR: 1500,
      dateofbirth: '2000-01-01',
      playerlevel: { id: 1, Name: 'Anfänger', documentId: 'level1' },
      teams: [
        { id: 1, Name: 'Team A', documentId: 'team1' }
      ],
      traininggroups: [
        { id: 1, Name: 'Gruppe 1', documentId: 'group1' }
      ]
    } 
  },
  {
    id: 2,
    documentId: 'player2',
    attributes: {
      Name: 'Spieler 2',
      firstname: 'Anna',
      QTTR: 1800,
      dateofbirth: '1995-05-15',
      playerlevel: { id: 2, Name: 'Fortgeschritten', documentId: 'level2' },
      teams: [],
      traininggroups: []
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

describe('Player API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    
    // Standard Mock-Implementierungen
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url === '/players?populate=*') {
        return Promise.resolve({ data: mockPlayers })
      }
      if (url.match(/\/players\/\d+/)) {
        const id = parseInt(url.split('/').pop() || '1')
        const player = mockPlayers.find(p => p.id === id)
        return Promise.resolve({ data: player ? [player] : [] })
      }
      return Promise.reject(new Error('Not Found'))
    })

    vi.mocked(api.post).mockImplementation((url: string, data: any) => {
      if (url === '/players') {
        if (!data.data.Name || !data.data.firstname) {
          return Promise.reject(new Error('Pflichtfelder fehlen'))
        }
        return Promise.resolve({
          data: {
            id: mockPlayers.length + 1,
            documentId: `player${mockPlayers.length + 1}`,
            attributes: {
              ...data.data,
              teams: [],
              traininggroups: []
            }
          }
        })
      }
      return Promise.reject(new Error('Invalid endpoint'))
    })

    vi.mocked(api.put).mockImplementation((url: string, data: any) => {
      if (url.match(/\/players\/\d+/)) {
        const id = parseInt(url.split('/').pop() || '0')
        const player = mockPlayers.find(p => p.id === id)
        if (!player) {
          return Promise.reject(new Error('Spieler nicht gefunden'))
        }
        return Promise.resolve({
          data: {
            ...player,
            attributes: {
              ...player.attributes,
              ...data.data
            }
          }
        })
      }
      return Promise.reject(new Error('Invalid endpoint'))
    })

    vi.mocked(api.delete).mockImplementation((url: string) => {
      if (url.match(/\/players\/\d+/)) {
        const id = parseInt(url.split('/').pop() || '0')
        if (!mockPlayers.some(p => p.id === id)) {
          return Promise.reject(new Error('Spieler nicht gefunden'))
        }
        return Promise.resolve({ data: {} })
      }
      return Promise.reject(new Error('Invalid endpoint'))
    })
  })

  describe('GET /players', () => {
    it('liefert vollständige Spielerliste', async () => {
      const response = await api.get('/players?populate=*')
      expect(response.data).toHaveLength(2)
      expect(response.data).toEqual(mockPlayers)
    })

    it('enthält alle erforderlichen Attribute', async () => {
      const response = await api.get('/players?populate=*')
      const player = response.data[0]
      
      expect(player.attributes).toEqual(expect.objectContaining({
        Name: expect.any(String),
        firstname: expect.any(String),
        QTTR: expect.any(Number),
        dateofbirth: expect.any(String),
        playerlevel: expect.objectContaining({
          id: expect.any(Number),
          Name: expect.any(String),
          documentId: expect.any(String)
        }),
        teams: expect.any(Array),
        traininggroups: expect.any(Array)
      }))
    })
  })

  describe('GET /players/:id', () => {
    it('liefert Details eines spezifischen Spielers', async () => {
      const response = await api.get('/players/1')
      const player = response.data[0]
      
      expect(player.id).toBe(1)
      expect(player.documentId).toBe('player1')
      expect(player.attributes.Name).toBe('Spieler 1')
      expect(player.attributes.firstname).toBe('Max')
    })

    it('liefert leeres Array für nicht existierende ID', async () => {
      const response = await api.get('/players/999')
      expect(response.data).toEqual([])
    })
  })

  describe('POST /players', () => {
    it('erstellt neuen Spieler mit gültigen Daten', async () => {
      const testData = {
        data: {
          Name: 'Neuer Spieler',
          firstname: 'Tim',
          QTTR: 1600,
          dateofbirth: '1998-03-20',
          playerlevel: { id: 1, Name: 'Anfänger', documentId: 'level1' }
        }
      }
      
      const response = await api.post('/players', testData)
      
      expect(response.data).toEqual(expect.objectContaining({
        id: expect.any(Number),
        documentId: expect.any(String),
        attributes: expect.objectContaining({
          Name: testData.data.Name,
          firstname: testData.data.firstname,
          QTTR: testData.data.QTTR,
          teams: [],
          traininggroups: []
        })
      }))
    })

    it('validiert Pflichtfelder', async () => {
      const testData = {
        data: {
          QTTR: 1600,
          dateofbirth: '1998-03-20'
        }
      }
      
      await expect(api.post('/players', testData))
        .rejects.toThrow('Pflichtfelder fehlen')
    })
  })

  describe('PUT /players/:id', () => {
    it('aktualisiert existierenden Spieler', async () => {
      const testData = {
        data: {
          Name: 'Aktualisierter Spieler',
          QTTR: 1700
        }
      }
      
      const response = await api.put('/players/1', testData)
      
      expect(response.data.attributes.Name).toBe(testData.data.Name)
      expect(response.data.attributes.QTTR).toBe(testData.data.QTTR)
      // Ursprüngliche Daten bleiben erhalten
      expect(response.data.attributes.firstname).toBe(mockPlayers[0].attributes.firstname)
    })

    it('behandelt nicht existierenden Spieler', async () => {
      await expect(api.put('/players/999', { data: {} }))
        .rejects.toThrow('Spieler nicht gefunden')
    })
  })

  describe('DELETE /players/:id', () => {
    it('löscht existierenden Spieler', async () => {
      const response = await api.delete('/players/1')
      expect(response.data).toEqual({})
    })

    it('behandelt nicht existierenden Spieler', async () => {
      await expect(api.delete('/players/999'))
        .rejects.toThrow('Spieler nicht gefunden')
    })
  })
}) 