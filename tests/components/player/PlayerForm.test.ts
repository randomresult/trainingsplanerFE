// Mocks müssen vor allen anderen Imports definiert werden
const mockToast = {
  add: vi.fn()
}

const mockRouter = {
  push: vi.fn()
}

const mockRoute = {
  params: { id: 'test-id' },
  path: '/players/create',
  query: {}
}

vi.mock('nuxt/app', () => ({
  useRoute: () => mockRoute,
  useRouter: () => mockRouter,
  navigateTo: vi.fn()
}))

vi.mock('primevue/usetoast', () => ({
  useToast: () => mockToast
}))

vi.mock('~/services/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn()
  }
}))

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, VueWrapper } from '@vue/test-utils'
import PlayerForm from '~/components/players/PlayerForm.vue'
import { createTestingPinia } from '@pinia/testing'
import PrimeVue from 'primevue/config'
import { api } from '~/services/api'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import Calendar from 'primevue/calendar'
import Dropdown from 'primevue/dropdown'
import MultiSelect from 'primevue/multiselect'
import Card from 'primevue/card'
import Button from 'primevue/button'
import ProgressSpinner from 'primevue/progressspinner'

describe('PlayerForm', () => {
  let wrapper: VueWrapper<any>

  beforeEach(async () => {
    vi.clearAllMocks()
    
    // API-Mocks konfigurieren
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url.includes('playerlevels')) {
        return Promise.resolve({ data: [
          { id: 1, Name: 'Anfänger', documentId: 'level-1' }
        ]})
      }
      if (url.includes('teams')) {
        return Promise.resolve({ data: [] })
      }
      if (url.includes('traininggroups')) {
        return Promise.resolve({ data: [] })
      }
      return Promise.resolve({ 
        data: { 
          id: 1, 
          documentId: 'player-1',
          Name: 'Test Spieler',
          firstname: 'Max',
          QTTR: 1500,
          playerlevel: {
            id: 1,
            Name: 'Anfänger',
            documentId: 'level-1'
          },
          teams: [],
          traininggroups: []
        }
      })
    })
    
    vi.mocked(api.post).mockResolvedValue({ data: {} })
    vi.mocked(api.put).mockResolvedValue({ data: {} })

    wrapper = mount(PlayerForm, {
      props: {
        documentId: 'test-player-id'
      },
      global: {
        plugins: [
          createTestingPinia({
            createSpy: vi.fn,
            stubActions: false
          }),
          PrimeVue
        ],
        stubs: {
          'ClientOnly': true
        },
        components: {
          InputText,
          InputNumber,
          Calendar,
          Dropdown,
          MultiSelect,
          Card,
          Button,
          ProgressSpinner
        },
        provide: {
          toast: mockToast
        }
      }
    })

    // Warten auf das Laden der Daten
    await wrapper.vm.$nextTick()
    await new Promise(resolve => setTimeout(resolve, 0))
  })

  afterEach(() => {
    vi.resetAllMocks()
  })

  it('mounted erfolgreich', () => {
    expect(wrapper.vm).toBeTruthy()
  })

  it('rendert das Formular', async () => {
    // Loading-State direkt setzen
    wrapper.vm.loading = false
    await wrapper.vm.$nextTick()
    await new Promise(resolve => setTimeout(resolve, 0))
    
    const form = wrapper.find('form')
    expect(form.exists()).toBe(true)
  })

  it('hat die erwarteten Formularfelder', async () => {
    wrapper.vm.loading = false
    await wrapper.vm.$nextTick()
    
    const nameInput = wrapper.find('#name')
    const firstnameInput = wrapper.find('#firstname')
    const qttrInput = wrapper.find('#qttr')
    const dateofbirthInput = wrapper.find('#dateofbirth')
    const playerlevelSelect = wrapper.find('#playerlevel')
    
    expect(nameInput.exists()).toBe(true)
    expect(firstnameInput.exists()).toBe(true)
    expect(qttrInput.exists()).toBe(true)
    expect(dateofbirthInput.exists()).toBe(true)
    expect(playerlevelSelect.exists()).toBe(true)
  })

  it('reagiert auf Benutzereingaben', async () => {
    wrapper.vm.loading = false
    await wrapper.vm.$nextTick()
    await new Promise(resolve => setTimeout(resolve, 0))
    
    const nameInput = wrapper.findComponent(InputText)
    const firstnameInput = wrapper.findAllComponents(InputText)[1]
    
    await nameInput.vm.$emit('update:modelValue', 'Mustermann')
    await firstnameInput.vm.$emit('update:modelValue', 'Max')
    
    expect(wrapper.vm.formData.Name).toBe('Mustermann')
    expect(wrapper.vm.formData.firstname).toBe('Max')
  })

  it('validiert erforderliche Felder', async () => {
    wrapper.vm.loading = false
    await wrapper.vm.$nextTick()
    await new Promise(resolve => setTimeout(resolve, 0))
    
    // Formular leeren und errors initialisieren
    wrapper.vm.formData = {
      Name: '',
      firstname: '',
      QTTR: null,
      dateofbirth: null,
      playerlevel: null,
      teams: [],
      traininggroups: []
    }
    wrapper.vm.errors = {}
    await wrapper.vm.$nextTick()
    
    // Validierung direkt aufrufen
    const isValid = wrapper.vm.validateForm()
    await wrapper.vm.$nextTick()
    
    // Prüfen ob Validierungsfehler gesetzt wurden
    expect(isValid).toBe(false)
    expect(wrapper.vm.errors.Name).toBe('Der Nachname ist erforderlich')
    expect(wrapper.vm.errors.firstname).toBe('Der Vorname ist erforderlich')
  })

  it('ruft die API beim Speichern auf', async () => {
    wrapper.vm.loading = false
    await wrapper.vm.$nextTick()
    
    wrapper.vm.formData = {
      id: 1,
      documentId: 'test-player-id',
      Name: 'Mustermann',
      firstname: 'Max',
      QTTR: 1500,
      dateofbirth: new Date('1990-01-01'),
      playerlevel: { id: 1, Name: 'Anfänger' },
      teams: [],
      traininggroups: []
    }
    
    await wrapper.find('form').trigger('submit')
    
    expect(api.put).toHaveBeenCalledWith(
      '/players/test-player-id',
      {
        data: {
          Name: 'Mustermann',
          firstname: 'Max',
          QTTR: 1500,
          dateofbirth: new Date('1990-01-01'),
          playerlevel: 1,
          teams: [],
          traininggroups: []
        }
      }
    )
  })

  it('zeigt Fehlermeldung bei API-Fehler', async () => {
    wrapper.vm.loading = false
    await wrapper.vm.$nextTick()
    
    // API-Fehler simulieren
    vi.mocked(api.put).mockRejectedValueOnce(new Error('API Error'))
    
    wrapper.vm.formData = {
      id: 1,
      documentId: 'test-player-id',
      Name: 'Mustermann',
      firstname: 'Max',
      QTTR: 1500,
      dateofbirth: new Date('1990-01-01'),
      playerlevel: { id: 1, Name: 'Anfänger' },
      teams: [],
      traininggroups: []
    }
    
    await wrapper.vm.validateForm()
    await wrapper.vm.handleSubmit()
    await wrapper.vm.$nextTick()
    await new Promise(resolve => setTimeout(resolve, 0))
    
    expect(mockToast.add).toHaveBeenCalledWith({
      severity: 'error',
      summary: 'Fehler',
      detail: expect.any(String),
      life: 3000
    })
  })
}) 