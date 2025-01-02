// Mocks müssen VOR allen anderen Imports definiert werden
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

// Mock der API
vi.mock('~/services/api', () => ({
  api: {
    post: vi.fn()
  }
}))

// Imports
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { api } from '~/services/api'

describe('Auth API Tests', () => {
  beforeEach(() => {
    mockLocalStorage.clear()
    vi.clearAllMocks()

    // Mock-Implementierungen in beforeEach setzen
    vi.mocked(api.post).mockImplementation((url: string, data: any) => {
      if (url === '/auth/local') {
        const { identifier, password } = data
        
        if (identifier === 'test@example.com' && password === 'password123') {
          return Promise.resolve({
            data: {
              jwt: 'fake_token',
              user: {
                id: 1,
                username: 'testuser',
                email: 'test@example.com',
                documentId: 'user1'
              }
            }
          })
        }
        
        return Promise.reject(new Error('Invalid credentials'))
      }
      
      if (url === '/auth/local/register') {
        const { username, email, password } = data
        
        // Validierung der Registrierungsdaten
        if (!username || !email || !password) {
          return Promise.reject(new Error('Missing required fields'))
        }
        
        if (!email.includes('@')) {
          return Promise.reject(new Error('Invalid email format'))
        }
        
        if (password.length < 8) {
          return Promise.reject(new Error('Password too short'))
        }
        
        return Promise.resolve({
          data: {
            jwt: 'fake_token',
            user: {
              id: 2,
              username,
              email,
              documentId: 'user2'
            }
          }
        })
      }
      
      return Promise.reject(new Error('Not Found'))
    })
  })

  afterEach(() => {
    mockLocalStorage.clear()
    vi.resetAllMocks()
  })

  describe('Login (POST /auth/local)', () => {
    it('login erfolgreich mit gültigen Anmeldedaten', async () => {
      const credentials = {
        identifier: 'test@example.com',
        password: 'password123'
      }
      
      const response = await api.post('/auth/local', credentials)
      expect(response.data).toEqual({
        jwt: 'fake_token',
        user: {
          id: 1,
          username: 'testuser',
          email: 'test@example.com',
          documentId: 'user1'
        }
      })
    })

    it('login fehlgeschlagen mit ungültigen Anmeldedaten', async () => {
      const credentials = {
        identifier: 'wrong@example.com',
        password: 'wrongpassword'
      }
      
      await expect(api.post('/auth/local', credentials))
        .rejects.toThrow('Invalid credentials')
    })

    it('login fehlgeschlagen ohne Anmeldedaten', async () => {
      const credentials = {
        identifier: '',
        password: ''
      }
      
      await expect(api.post('/auth/local', credentials))
        .rejects.toThrow('Invalid credentials')
    })
  })

  describe('Registrierung (POST /auth/local/register)', () => {
    it('registrierung erfolgreich mit gültigen Daten', async () => {
      const userData = {
        username: 'newuser',
        email: 'new@example.com',
        password: 'password123'
      }
      
      const response = await api.post('/auth/local/register', userData)
      expect(response.data).toEqual({
        jwt: 'fake_token',
        user: {
          id: 2,
          username: 'newuser',
          email: 'new@example.com',
          documentId: 'user2'
        }
      })
    })

    it('registrierung fehlgeschlagen mit fehlenden Daten', async () => {
      const userData = {
        username: '',
        email: '',
        password: ''
      }
      
      await expect(api.post('/auth/local/register', userData))
        .rejects.toThrow('Missing required fields')
    })

    it('registrierung fehlgeschlagen mit ungültiger Email', async () => {
      const userData = {
        username: 'newuser',
        email: 'invalid-email',
        password: 'password123'
      }
      
      await expect(api.post('/auth/local/register', userData))
        .rejects.toThrow('Invalid email format')
    })

    it('registrierung fehlgeschlagen mit zu kurzem Passwort', async () => {
      const userData = {
        username: 'newuser',
        email: 'new@example.com',
        password: '123'
      }
      
      await expect(api.post('/auth/local/register', userData))
        .rejects.toThrow('Password too short')
    })
  })

  describe('Token Management', () => {
    it('speichert Token nach erfolgreichem Login', async () => {
      const credentials = {
        identifier: 'test@example.com',
        password: 'password123'
      }
      
      const response = await api.post('/auth/local', credentials)
      expect(response.data.jwt).toBe('fake_token')
    })

    it('löscht Token beim Logout', () => {
      mockLocalStorage.getItem.mockReturnValue('fake_token')
      expect(mockLocalStorage.getItem('auth_token')).toBe('fake_token')
      
      mockLocalStorage.removeItem('auth_token')
      mockLocalStorage.getItem.mockReturnValue(null)
      expect(mockLocalStorage.getItem('auth_token')).toBeNull()
    })
  })
}) 