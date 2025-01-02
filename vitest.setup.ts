import { config } from '@vue/test-utils'
import { vi } from 'vitest'

// Mock der Nuxt-Composables global
vi.mock('#app', () => ({
  useRoute: () => ({
    params: { id: 'test-id' }
  }),
  useRouter: () => ({
    push: vi.fn()
  })
}))

// PrimeVue Toast Mock
config.global.mocks = {
  $toast: {
    add: vi.fn()
  }
}

// Globale Test-Konfiguration
config.global.stubs = {
  'NuxtLink': true,
  'RouterLink': true
} 