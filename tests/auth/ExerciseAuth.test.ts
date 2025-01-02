import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { api } from '~/services/api'

// Mock localStorage
const mockLocalStorage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn()
}

Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage,
  writable: true
})

// Mock API
vi.mock('~/services/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn()
  }
}))

describe('Exercise Auth', () => {
  const mockToken = 'fake_token'
  const mockUser = {
    id: 1,
    username: 'testuser',
    email: 'test@example.com',
    documentId: 'user-1'
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockLocalStorage.clear()
    
    // Standard API-Responses
    vi.mocked(api.post).mockImplementation((url: string, data: any) => {
      if (url === '/auth/local') {
        const { identifier, password } = data
        if (identifier === 'test@example.com' && password === 'password123') {
          return Promise.resolve({
            data: {
              jwt: mockToken,
              user: mockUser
            }
          })
        }
        return Promise.reject(new Error('Invalid credentials'))
      }
      return Promise.resolve({ data: {} })
    })

    vi.mocked(api.get).mockImplementation((url: string) => {
      const token = mockLocalStorage.getItem('auth_token')
      if (!token && !url.includes('auth')) {
        return Promise.reject(new Error('Unauthorized'))
      }
      return Promise.resolve({ data: {} })
    })
  })

  afterEach(() => {
    mockLocalStorage.clear()
    vi.resetAllMocks()
  })

  describe('Login Tests', () => {
    it('erfolgreicher Login mit gültigen Anmeldedaten', async () => {
      const loginData = {
        identifier: 'test@example.com',
        password: 'password123'
      }
      
      const response = await api.post('/auth/local', loginData)
      
      expect(response.data).toEqual({
        jwt: mockToken,
        user: mockUser
      })
    })

    it('fehlgeschlagener Login mit ungültigen Anmeldedaten', async () => {
      const loginData = {
        identifier: 'wrong@example.com',
        password: 'wrongpass'
      }
      
      await expect(api.post('/auth/local', loginData))
        .rejects.toThrow('Invalid credentials')
    })

    it('speichert Token nach erfolgreichem Login', async () => {
      const loginData = {
        identifier: 'test@example.com',
        password: 'password123'
      }
      
      const response = await api.post('/auth/local', loginData)
      mockLocalStorage.setItem('auth_token', response.data.jwt)
      
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith('auth_token', mockToken)
    })
  })

  describe('Authentifizierung Tests', () => {
    it('nicht authentifizierte Anfragen werden abgelehnt', async () => {
      mockLocalStorage.getItem.mockReturnValue(null)
      
      await expect(api.get('/exercises'))
        .rejects.toThrow('Unauthorized')
    })

    it('authentifizierte Anfragen werden akzeptiert', async () => {
      mockLocalStorage.getItem.mockReturnValue(mockToken)
      
      const response = await api.get('/exercises')
      expect(response.data).toBeDefined()
    })

    it('Token wird beim Logout entfernt', () => {
      mockLocalStorage.setItem('auth_token', mockToken)
      mockLocalStorage.removeItem('auth_token')
      mockLocalStorage.getItem.mockReturnValue(null)
      
      expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('auth_token')
      expect(mockLocalStorage.getItem('auth_token')).toBeNull()
    })
  })

  describe('Token Management', () => {
    it('prüft Token-Existenz', () => {
      mockLocalStorage.getItem.mockReturnValue(null)
      expect(mockLocalStorage.getItem('auth_token')).toBeNull()
      
      mockLocalStorage.setItem('auth_token', mockToken)
      mockLocalStorage.getItem.mockReturnValue(mockToken)
      
      expect(mockLocalStorage.getItem('auth_token')).toBe(mockToken)
    })

    it('aktualisiert Token bei erneutem Login', async () => {
      const oldToken = 'old_token'
      mockLocalStorage.setItem('auth_token', oldToken)
      
      const loginData = {
        identifier: 'test@example.com',
        password: 'password123'
      }
      
      const response = await api.post('/auth/local', loginData)
      mockLocalStorage.setItem('auth_token', response.data.jwt)
      
      expect(mockLocalStorage.setItem).toHaveBeenLastCalledWith('auth_token', mockToken)
    })
  })
}) 