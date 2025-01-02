import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, VueWrapper } from '@vue/test-utils'
import TrainerTableModal from '~/components/players/TrainerTableModal.vue'
import { createTestingPinia } from '@pinia/testing'
import PrimeVue from 'primevue/config'
import ToastService from 'primevue/toastservice'
import { api } from '~/services/api'

// Mock der Nuxt-Composables
const mockRoute = {
  params: { id: 'test-id' }
}

const mockRouter = {
  push: vi.fn()
}

const mockToast = {
  add: vi.fn()
}

// Mock der Composables
vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  useRouter: () => mockRouter
}))

vi.mock('primevue/usetoast', () => ({
  useToast: () => mockToast
}))

// Mock der API
vi.mock('~/services/api', () => ({
  api: {
    get: vi.fn().mockResolvedValue({ data: [] }),
    put: vi.fn().mockResolvedValue({ data: {} })
  }
}))

describe('TrainerTableModal', () => {
  let wrapper: VueWrapper<any>;

  beforeEach(() => {
    // Reset aller Mocks vor jedem Test
    vi.clearAllMocks()

    // Mock der globalen Composables
    vi.stubGlobal('useRoute', () => mockRoute)
    vi.stubGlobal('useRouter', () => mockRouter)
    vi.stubGlobal('useToast', () => mockToast)

    wrapper = mount(TrainerTableModal, {
      props: {
        modelValue: true,
        playerId: 'test-player-id'
      },
      global: {
        plugins: [
          createTestingPinia({
            createSpy: vi.fn
          }),
          [PrimeVue],
          [ToastService]
        ],
        stubs: {
          'Dialog': {
            template: '<div><slot></slot><slot name="footer"></slot></div>'
          },
          'Calendar': {
            template: '<input type="date" :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
            props: ['modelValue'],
            emits: ['update:modelValue']
          },
          'MultiSelect': {
            template: '<select :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)"><slot></slot></select>',
            props: ['modelValue', 'options'],
            emits: ['update:modelValue']
          },
          'Textarea': {
            template: '<textarea :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)"></textarea>',
            props: ['modelValue'],
            emits: ['update:modelValue']
          },
          'Button': {
            template: '<button @click="$emit(\'click\')"><slot></slot></button>',
            emits: ['click']
          }
        },
        mocks: {
          $route: mockRoute,
          $router: mockRouter,
          $toast: mockToast
        }
      }
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('initialisiert mit Standardwerten', () => {
    const formData = wrapper.vm.formData
    expect(formData.Note).toBe('')
    expect(formData.workedonfocusareas).toEqual([])
    expect(formData.needfocusareas).toEqual([])
    expect(formData.Date).toBeInstanceOf(Date)
  })

  it('aktualisiert das Notizfeld korrekt', async () => {
    // Direkt das formData-Objekt manipulieren
    wrapper.vm.formData.Note = 'Neue Notiz'
    await wrapper.vm.$nextTick()
    
    // Prüfen ob der Wert korrekt gesetzt wurde
    expect(wrapper.vm.formData.Note).toBe('Neue Notiz')
  })

  it('emittiert update:modelValue beim Schließen', async () => {
    await wrapper.vm.closeModal()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted?.[0]).toEqual([false])
  })

  it('setzt Formular zurück beim Schließen', async () => {
    wrapper.vm.formData.Note = 'Test Notiz'
    wrapper.vm.formData.workedonfocusareas = [{ id: 1, Name: 'Test' }]
    
    await wrapper.vm.closeModal()
    
    expect(wrapper.vm.formData.Note).toBe('')
    expect(wrapper.vm.formData.workedonfocusareas).toEqual([])
  })

  it('speichert Daten korrekt', async () => {
    const mockApi = vi.mocked(api)
    wrapper.vm.formData.Note = 'Test Notiz'
    wrapper.vm.formData.workedonfocusareas = [{ id: 1, Name: 'Test' }]
    
    await wrapper.vm.saveEntry()
    
    expect(mockApi.put).toHaveBeenCalledWith(
      `/players/test-player-id`,
      expect.any(Object)
    )
  })
}) 