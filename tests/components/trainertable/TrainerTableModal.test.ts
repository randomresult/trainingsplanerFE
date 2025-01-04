import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, VueWrapper } from '@vue/test-utils'
import TrainerTableModal from '~/components/players/TrainerTableModal.vue'
import { createTestingPinia } from '@pinia/testing'
import PrimeVue from 'primevue/config'
import { api } from '~/services/api'

const mockToast = {
  add: vi.fn()
}

vi.mock('primevue/usetoast', () => ({
  useToast: () => mockToast
}))

// Mock der API-Antworten
const mockFocusareas = [
  { id: 1, Name: 'Vorhand' },
  { id: 2, Name: 'Rückhand' }
]

const mockPlayerData = {
  id: 1,
  documentId: 'player-1',
  Playerlog: []
}

vi.mock('~/services/api', () => ({
  api: {
    get: vi.fn((url) => {
      if (url.includes('focusareas')) {
        return Promise.resolve({ data: mockFocusareas })
      }
      if (url.includes('players')) {
        return Promise.resolve({ data: mockPlayerData })
      }
      return Promise.resolve({ data: [] })
    }),
    put: vi.fn().mockResolvedValue({ data: {} })
  }
}))

describe('TrainerTableModal', () => {
  let wrapper: VueWrapper

  beforeEach(() => {
    vi.clearAllMocks()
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
          Dialog: true,
          Calendar: true,
          MultiSelect: true,
          Textarea: true,
          Button: true
        }
      }
    })
  })

  it('lädt Schwerpunkte beim Mounten', async () => {
    await wrapper.vm.$nextTick()
    expect(api.get).toHaveBeenCalledWith('/focusareas?populate=*')
  })

  it('initialisiert mit korrekten Standardwerten', () => {
    expect(wrapper.vm.formData.Note).toBe('')
    expect(wrapper.vm.formData.workedonfocusareas).toEqual([])
    expect(wrapper.vm.formData.needfocusareas).toEqual([])
    expect(wrapper.vm.formData.Date).toBeInstanceOf(Date)
  })

  it('kann einen Eintrag speichern', async () => {
    // Formular mit Testdaten füllen
    wrapper.vm.formData.Note = 'Test Notiz'
    wrapper.vm.formData.workedonfocusareas = [mockFocusareas[0]]
    wrapper.vm.formData.needfocusareas = [mockFocusareas[1]]

    // Speichern aufrufen
    await wrapper.vm.saveEntry()

    // API-Aufruf prüfen
    expect(api.put).toHaveBeenCalledWith(
      '/players/player-1',
      expect.objectContaining({
        data: expect.objectContaining({
          Playerlog: expect.arrayContaining([
            expect.objectContaining({
              Note: 'Test Notiz',
              workedonfocusareas: [1],
              needfocusareas: [2]
            })
          ])
        })
      })
    )
  })

  it('zeigt Erfolgsmeldung nach dem Speichern', async () => {
    await wrapper.vm.saveEntry()
    
    expect(mockToast.add).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'success',
        summary: 'Gespeichert'
      })
    )
  })

  it('zeigt Fehlermeldung bei API-Fehler', async () => {
    vi.mocked(api.put).mockResolvedValueOnce({ 
      error: { 
        message: 'API Error' 
      } 
    })
    
    await wrapper.vm.saveEntry()
    
    expect(mockToast.add).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'error',
        summary: 'Fehler',
        detail: 'API Error'
      })
    )
  })

  it('setzt das Formular beim Schließen zurück', async () => {
    wrapper.vm.formData.Note = 'Test Notiz'
    wrapper.vm.formData.workedonfocusareas = [mockFocusareas[0]]
    
    await wrapper.vm.closeModal()
    
    expect(wrapper.vm.formData.Note).toBe('')
    expect(wrapper.vm.formData.workedonfocusareas).toEqual([])
  })

  it('emittiert update:modelValue beim Schließen', async () => {
    await wrapper.vm.closeModal()
    
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([false])
  })
}) 