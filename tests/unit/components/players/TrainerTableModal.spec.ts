import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, VueWrapper } from '@vue/test-utils'
import TrainerTableModal from '~/components/players/TrainerTableModal.vue'
import { createTestingPinia } from '@pinia/testing'
import PrimeVue from 'primevue/config'
import { api } from '~/services/api'

// Mock für useToast
vi.mock('primevue/usetoast', () => ({
  useToast: () => ({
    add: vi.fn()
  })
}))

// Mock für API
vi.mock('~/services/api', () => ({
  api: {
    get: vi.fn(),
    put: vi.fn()
  }
}))

describe('TrainerTableModal', () => {
  let wrapper: VueWrapper<any>
  const mockFocusareas = [
    { id: 1, Name: 'Vorhand', documentId: 'focus-1' },
    { id: 2, Name: 'Rückhand', documentId: 'focus-2' }
  ]
  const mockPlayerData = {
    id: 1,
    documentId: 'player-1',
    Playerlog: []
  }

  beforeEach(() => {
    vi.clearAllMocks()
    
    // API-Mocks konfigurieren
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url === '/focusareas?populate=*') {
        return Promise.resolve({ data: mockFocusareas })
      }
      if (url === '/players/player-1?populate=*') {
        return Promise.resolve({ data: mockPlayerData })
      }
      return Promise.resolve({ data: [] })
    })

    vi.mocked(api.put).mockResolvedValue({ data: {} })

    // Komponente mounten
    wrapper = mount(TrainerTableModal, {
      props: {
        modelValue: true,
        playerId: 'player-1'
      },
      global: {
        plugins: [
          createTestingPinia({
            createSpy: vi.fn
          }),
          PrimeVue
        ],
        stubs: {
          Dialog: {
            template: '<div><slot></slot><slot name="footer"></slot></div>',
            props: ['visible'],
            emits: ['update:visible']
          },
          Calendar: {
            template: '<input type="date" v-model="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
            props: ['modelValue'],
            emits: ['update:modelValue']
          },
          MultiSelect: {
            template: '<select v-model="modelValue" multiple @change="$emit(\'update:modelValue\', $event.target.value)"><option v-for="option in options" :key="option.id" :value="option">{{ option.Name }}</option></select>',
            props: ['modelValue', 'options'],
            emits: ['update:modelValue']
          },
          Textarea: {
            template: '<textarea v-model="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)"></textarea>',
            props: ['modelValue'],
            emits: ['update:modelValue']
          },
          Button: {
            template: '<button @click="$emit(\'click\')"><slot></slot></button>',
            emits: ['click']
          }
        }
      }
    })
  })

  afterEach(() => {
    wrapper.unmount()
  })

  it('lädt Schwerpunkte beim Mounten', async () => {
    await wrapper.vm.$nextTick()
    expect(api.get).toHaveBeenCalledWith('/focusareas?populate=*')
    expect(wrapper.vm.availableFocusareas).toEqual(mockFocusareas)
  })

  it('initialisiert mit korrekten Standardwerten', () => {
    expect(wrapper.vm.formData).toEqual({
      Date: expect.any(Date),
      Note: '',
      workedonfocusareas: [],
      needfocusareas: []
    })
  })

  it('kann einen Eintrag speichern', async () => {
    wrapper.vm.formData.Note = 'Test Notiz'
    wrapper.vm.formData.workedonfocusareas = [mockFocusareas[0]]
    wrapper.vm.formData.needfocusareas = [mockFocusareas[1]]

    await wrapper.vm.saveEntry()

    expect(api.put).toHaveBeenCalledWith(
      '/players/player-1',
      expect.objectContaining({
        data: {
          Playerlog: [{
            __component: 'playerlog.trainertable',
            Date: expect.any(String),
            Note: 'Test Notiz',
            workedonfocusareas: [1],
            needfocusareas: [2]
          }]
        }
      })
    )
  })

  it('zeigt Erfolgsmeldung nach dem Speichern', async () => {
    await wrapper.vm.saveEntry()
    
    const toast = wrapper.vm.toast
    expect(toast.add).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'success',
        summary: 'Gespeichert',
        detail: expect.any(String)
      })
    )
  })

  it('zeigt Fehlermeldung bei API-Fehler', async () => {
    vi.mocked(api.put).mockRejectedValueOnce(new Error('API Error'))
    
    await wrapper.vm.saveEntry()
    
    const toast = wrapper.vm.toast
    expect(toast.add).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'error',
        summary: 'Fehler',
        detail: expect.any(String)
      })
    )
  })

  it('setzt das Formular beim Schließen zurück', async () => {
    wrapper.vm.formData.Note = 'Test Notiz'
    wrapper.vm.formData.workedonfocusareas = [mockFocusareas[0]]
    
    await wrapper.vm.closeModal()
    
    expect(wrapper.vm.formData).toEqual({
      Date: expect.any(Date),
      Note: '',
      workedonfocusareas: [],
      needfocusareas: []
    })
  })

  it('emittiert update:modelValue beim Schließen', async () => {
    await wrapper.vm.closeModal()
    
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([false])
  })
}) 