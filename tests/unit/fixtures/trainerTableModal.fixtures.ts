import { vi } from 'vitest'

export const mockRoute = {
  params: { id: 'test-id' }
}

export const mockRouter = {
  push: vi.fn()
}

export const mockToast = {
  add: vi.fn()
}

export const mockFormData = {
  Note: '',
  workedonfocusareas: [],
  needfocusareas: [],
  Date: new Date()
}

export const mockApiResponse = {
  data: {
    id: 1,
    documentId: 'test-doc-id',
    attributes: {
      Note: 'Test Notiz',
      workedonfocusareas: [],
      needfocusareas: [],
      Date: new Date().toISOString()
    }
  }
} 