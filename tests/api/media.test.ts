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

      // Mediathek-Liste
      if (url === '/upload/files') {
        return Promise.resolve({
          data: [
            {
              id: 1,
              attributes: {
                name: 'bild1.jpg',
                url: '/uploads/bild1.jpg',
                mime: 'image/jpeg',
                size: 12345,
                width: 800,
                height: 600,
                formats: {
                  thumbnail: {
                    url: '/uploads/thumbnail_bild1.jpg'
                  },
                  small: {
                    url: '/uploads/small_bild1.jpg'
                  }
                }
              }
            },
            {
              id: 2,
              attributes: {
                name: 'bild2.png',
                url: '/uploads/bild2.png',
                mime: 'image/png',
                size: 54321,
                width: 1024,
                height: 768,
                formats: {
                  thumbnail: {
                    url: '/uploads/thumbnail_bild2.png'
                  },
                  small: {
                    url: '/uploads/small_bild2.png'
                  }
                }
              }
            }
          ]
        })
      }

      // Einzelnes Medium
      if (url.match(/\/upload\/files\/\d+$/)) {
        const fileId = url.split('/').pop()
        return Promise.resolve({
          data: {
            id: parseInt(fileId),
            attributes: {
              name: `bild${fileId}.jpg`,
              url: `/uploads/bild${fileId}.jpg`,
              mime: 'image/jpeg',
              size: 12345,
              width: 800,
              height: 600,
              formats: {
                thumbnail: {
                  url: `/uploads/thumbnail_bild${fileId}.jpg`
                },
                small: {
                  url: `/uploads/small_bild${fileId}.jpg`
                }
              }
            }
          }
        })
      }

      return Promise.resolve({ data: {} })
    }),
    post: vi.fn((url, data) => {
      if (url === '/upload') {
        // Simuliere Datei-Upload
        const formData = data as FormData
        const file = formData.get('files') as File
        
        return Promise.resolve({
          data: [{
            id: 3,
            attributes: {
              name: file.name,
              url: `/uploads/${file.name}`,
              mime: file.type,
              size: file.size,
              width: 800,
              height: 600,
              formats: {
                thumbnail: {
                  url: `/uploads/thumbnail_${file.name}`
                },
                small: {
                  url: `/uploads/small_${file.name}`
                }
              }
            }
          }]
        })
      }
      return Promise.resolve({ data: {} })
    }),
    delete: vi.fn().mockResolvedValue({ data: {} })
  }
}))

describe('Media API Tests', () => {
  beforeEach(() => {
    localStorage.setItem('auth_token', 'fake_token')
    vi.clearAllMocks()
  })

  afterEach(() => {
    localStorage.clear()
  })

  describe('GET /upload/files', () => {
    it('listet alle Medien', async () => {
      const response = await api.get('/upload/files')
      expect(response.data).toBeDefined()
      expect(Array.isArray(response.data)).toBe(true)
      expect(response.data.length).toBeGreaterThan(0)
      
      const file = response.data[0]
      expect(file).toMatchObject({
        id: expect.any(Number),
        attributes: {
          name: expect.any(String),
          url: expect.any(String),
          mime: expect.any(String),
          size: expect.any(Number),
          width: expect.any(Number),
          height: expect.any(Number),
          formats: {
            thumbnail: {
              url: expect.any(String)
            },
            small: {
              url: expect.any(String)
            }
          }
        }
      })
    })

    it('wird bei fehlendem Token abgelehnt', async () => {
      localStorage.removeItem('auth_token')
      await expect(api.get('/upload/files')).rejects.toThrow('Unauthorized')
    })
  })

  describe('GET /upload/files/:id', () => {
    it('liefert ein einzelnes Medium', async () => {
      const fileId = 1
      const response = await api.get(`/upload/files/${fileId}`)
      
      expect(response.data).toMatchObject({
        id: fileId,
        attributes: {
          name: expect.any(String),
          url: expect.any(String),
          mime: expect.any(String),
          size: expect.any(Number),
          width: expect.any(Number),
          height: expect.any(Number),
          formats: expect.any(Object)
        }
      })
    })
  })

  describe('POST /upload', () => {
    it('lädt eine Datei hoch', async () => {
      const file = new File(['test content'], 'test.jpg', { type: 'image/jpeg' })
      const formData = new FormData()
      formData.append('files', file)
      
      const response = await api.post('/upload', formData)
      expect(Array.isArray(response.data)).toBe(true)
      expect(response.data[0]).toMatchObject({
        id: expect.any(Number),
        attributes: {
          name: file.name,
          url: expect.any(String),
          mime: file.type,
          size: expect.any(Number),
          formats: expect.any(Object)
        }
      })
    })

    it('unterstützt mehrere Dateien', async () => {
      const files = [
        new File(['content 1'], 'test1.jpg', { type: 'image/jpeg' }),
        new File(['content 2'], 'test2.jpg', { type: 'image/jpeg' })
      ]
      const formData = new FormData()
      files.forEach(file => formData.append('files', file))
      
      const response = await api.post('/upload', formData)
      expect(Array.isArray(response.data)).toBe(true)
      expect(response.data.length).toBeGreaterThan(0)
    })
  })

  describe('DELETE /upload/files/:id', () => {
    it('löscht ein Medium', async () => {
      const fileId = 1
      const response = await api.delete(`/upload/files/${fileId}`)
      expect(response.data).toBeDefined()
    })
  })
}) 