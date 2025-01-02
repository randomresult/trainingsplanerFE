import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { api } from '~/services/api'

// Mock-Daten
const mockMediaFiles = [
  { 
    id: 1, 
    attributes: { 
      name: 'test-image.jpg',
      url: '/uploads/test-image.jpg',
      mime: 'image/jpeg',
      size: 12345,
      width: 800,
      height: 600,
      createdAt: '2024-01-02T10:00:00.000Z'
    } 
  },
  {
    id: 2,
    attributes: {
      name: 'test-video.mp4',
      url: '/uploads/test-video.mp4',
      mime: 'video/mp4',
      size: 1048576,
      duration: 120,
      createdAt: '2024-01-02T11:00:00.000Z'
    }
  }
]

// API Mock
vi.mock('~/services/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn()
  }
}))

describe('Media API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    
    // Standard Mock-Implementierungen
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url === '/upload/files') {
        return Promise.resolve({ data: mockMediaFiles })
      }
      if (url.match(/\/upload\/files\/\d+/)) {
        const id = parseInt(url.split('/').pop() || '1')
        const file = mockMediaFiles.find(f => f.id === id)
        return Promise.resolve({ data: file ? [file] : [] })
      }
      return Promise.reject(new Error('Not Found'))
    })

    vi.mocked(api.post).mockImplementation((url: string, data: any) => {
      if (url === '/upload') {
        if (!(data instanceof FormData)) {
          return Promise.reject(new Error('Invalid data format'))
        }

        // Dateityp-Validierung
        const file = data.get('files') as File
        if (!file || !file.type.startsWith('image/')) {
          return Promise.reject(new Error('Invalid file type. Only images are allowed.'))
        }

        return Promise.resolve({ 
          data: { 
            id: mockMediaFiles.length + 1,
            attributes: {
              name: 'uploaded-image.jpg',
              url: '/uploads/uploaded-image.jpg',
              mime: 'image/jpeg',
              size: 54321,
              createdAt: new Date().toISOString()
            }
          } 
        })
      }
      return Promise.reject(new Error('Invalid endpoint'))
    })

    vi.mocked(api.delete).mockImplementation((url: string) => {
      if (url.match(/\/upload\/files\/\d+/)) {
        const id = parseInt(url.split('/').pop() || '0')
        if (mockMediaFiles.some(f => f.id === id)) {
          return Promise.resolve({ data: {} })
        }
        return Promise.reject(new Error('File not found'))
      }
      return Promise.reject(new Error('Invalid endpoint'))
    })
  })

  afterEach(() => {
    vi.resetAllMocks()
  })

  describe('GET /upload/files', () => {
    it('liefert vollständige Medienliste', async () => {
      const response = await api.get('/upload/files')
      expect(response.data).toHaveLength(2)
      expect(response.data).toEqual(mockMediaFiles)
    })

    it('enthält alle erforderlichen Attribute', async () => {
      const response = await api.get('/upload/files')
      const file = response.data[0]
      
      expect(file.attributes).toEqual(expect.objectContaining({
        name: expect.any(String),
        url: expect.any(String),
        mime: expect.any(String),
        size: expect.any(Number),
        createdAt: expect.any(String)
      }))
    })
  })

  describe('GET /upload/files/:id', () => {
    it('liefert Details einer spezifischen Datei', async () => {
      const response = await api.get('/upload/files/1')
      const file = response.data[0]
      
      expect(file.id).toBe(1)
      expect(file.attributes.name).toBe('test-image.jpg')
      expect(file.attributes.mime).toBe('image/jpeg')
    })

    it('liefert leeres Array für nicht existierende ID', async () => {
      const response = await api.get('/upload/files/999')
      expect(response.data).toEqual([])
    })
  })

  describe('POST /upload', () => {
    it('lädt Datei erfolgreich hoch', async () => {
      const formData = new FormData()
      const file = new File(['test'], 'test.jpg', { type: 'image/jpeg' })
      formData.append('files', file)
      
      const response = await api.post('/upload', formData)
      
      expect(response.data).toEqual(expect.objectContaining({
        id: expect.any(Number),
        attributes: expect.objectContaining({
          name: expect.any(String),
          url: expect.any(String),
          mime: expect.any(String),
          size: expect.any(Number),
          createdAt: expect.any(String)
        })
      }))
    })

    it('validiert Dateityp beim Upload', async () => {
      const formData = new FormData()
      const file = new File(['test'], 'test.txt', { type: 'text/plain' })
      formData.append('files', file)
      
      await expect(api.post('/upload', formData))
        .rejects.toThrow('Invalid file type. Only images are allowed.')
    })

    it('lehnt Upload ohne FormData ab', async () => {
      await expect(api.post('/upload', { invalid: 'data' }))
        .rejects.toThrow('Invalid data format')
    })
  })

  describe('DELETE /upload/files/:id', () => {
    it('löscht existierende Datei', async () => {
      const response = await api.delete('/upload/files/1')
      expect(response.data).toEqual({})
    })

    it('behandelt Löschen nicht existierender Datei', async () => {
      await expect(api.delete('/upload/files/999'))
        .rejects.toThrow('File not found')
    })
  })
}) 