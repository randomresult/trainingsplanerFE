import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, VueWrapper } from '@vue/test-utils'
import { createTestingPinia } from '@pinia/testing'
import PrimeVue from 'primevue/config'
import { useToast } from 'primevue/usetoast'
import ToastService from 'primevue/toastservice'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '~/services/api'

// TypeScript Interface für globale Erweiterungen
declare global {
  var useRoute: () => typeof mockRoute
  var useRouter: () => typeof mockRouter
  var useToast: () => typeof mockToastService
  var navigateTo: ReturnType<typeof vi.fn>
  var definePageMeta: ReturnType<typeof vi.fn>
  var useState: ReturnType<typeof vi.fn>
  var useRuntimeConfig: () => { public: { apiBase: string } }
}

// Mocks müssen VOR den Imports definiert werden
const mockRoute = {
  params: { id: 'test-id' },
  path: '/trainings/create',
  query: {}
}

const mockRouter = {
  push: vi.fn(),
  back: vi.fn()
}

// Einheitlicher Toast-Service Mock
const mockToastService = {
  add: vi.fn()
}

// Nuxt Auto-Imports mocken
vi.mock('#imports', () => {
  return {
    default: {
      useRoute: vi.fn(() => mockRoute),
      useRouter: () => mockRouter,
      useToast: () => mockToastService,
      navigateTo: vi.fn(),
      definePageMeta: vi.fn(),
      useState: vi.fn(),
      useRuntimeConfig: () => ({
        public: {
          apiBase: 'http://localhost:1337/api'
        }
      })
    }
  }
})

// Nuxt Composables global verfügbar machen
global.useRoute = () => mockRoute
global.useRouter = () => mockRouter
global.useToast = () => mockToastService
global.navigateTo = vi.fn()
global.definePageMeta = vi.fn()
global.useState = vi.fn()
global.useRuntimeConfig = () => ({
  public: {
    apiBase: 'http://localhost:1337/api'
  }
})

// Mock für PrimeVue Toast
vi.mock('primevue/usetoast', () => ({
  useToast: () => mockToastService
}))

// API Mock
vi.mock('~/services/api', () => ({
  api: {
    get: vi.fn((url) => {
      if (url === '/exercises?populate=*') {
        return Promise.resolve({
          data: [
            { id: 1, documentId: 'exercise1', Name: 'Übung 1', Minutes: 30 },
            { id: 2, documentId: 'exercise2', Name: 'Übung 2', Minutes: 45 }
          ]
        })
      }
      if (url === '/trainings/template-training-id?populate[exercises][populate][0]=Steps&populate[exercises][populate][1]=Steps.Image&populate[exercises][populate][2]=categories&populate[exercises][populate][3]=focusareas&populate[players]=*') {
        return Promise.resolve({
          data: {
            id: 1,
            documentId: 'template-training-id',
            Name: 'Original Training',
            Description: 'Original Beschreibung',
            exercises: [
              { id: 1, documentId: 'exercise1', Name: 'Übung 1', Minutes: 30 },
              { id: 2, documentId: 'exercise2', Name: 'Übung 2', Minutes: 45 }
            ]
          }
        })
      }
      return Promise.resolve({ data: [] })
    }),
    post: vi.fn().mockResolvedValue({ 
      data: { 
        id: 1, 
        documentId: 'new-training',
        Name: 'Test Training'
      } 
    })
  }
}))

// Erst nach den Mocks die Komponente importieren
import TrainingForm from '~/pages/trainings/create.vue'

// Mock Auth Store
const useAuthStore = defineStore('auth', {
  state: () => ({
    isAuthenticated: true,
    token: 'fake-token',
    user: {
      id: 1,
      username: 'testuser',
      email: 'test@example.com'
    }
  })
})

// Training Store
const useTrainingStore = defineStore('training', {
  state: () => ({
    formData: {
      Name: '',
      Date: '',
      Duration: 90,
      players: [],
      exercises: [],
      Notes: ''
    },
    errors: {
      Name: '',
      Date: ''
    },
    loading: false,
    isSaving: false
  }),
  actions: {
    validateForm() {
      let isValid = true
      if (!this.formData.Name) {
        this.errors.Name = 'Name ist erforderlich'
        isValid = false
      }
      if (!this.formData.Date) {
        this.errors.Date = 'Datum ist erforderlich'
        isValid = false
      }
      return isValid
    }
  }
})

describe('TrainingForm', () => {
  let wrapper: VueWrapper<any>
  let store: ReturnType<typeof useTrainingStore>
  let authStore: ReturnType<typeof useAuthStore>

  beforeEach(async () => {
    vi.clearAllMocks()
    mockToastService.add.mockClear()
    
    const pinia = createTestingPinia({
      createSpy: vi.fn,
      stubActions: false
    })
    
    authStore = useAuthStore(pinia)
    authStore.isAuthenticated = true
    authStore.token = 'fake-token'
    
    wrapper = mount(TrainingForm, {
      global: {
        plugins: [pinia, PrimeVue, ToastService],
        stubs: {
          'ClientOnly': true,
          'ExerciseFilter': true,
          'Calendar': {
            template: `
              <input 
                type="date" 
                :value="modelValue" 
                @input="$emit('update:modelValue', $event.target.value)"
                :class="{ 'p-invalid': !modelValue }"
              />
            `,
            props: ['modelValue']
          },
          'InputText': {
            template: `
              <input 
                type="text" 
                :value="modelValue" 
                @input="$emit('update:modelValue', $event.target.value)"
                :class="{ 'p-invalid': !modelValue }"
              />
            `,
            props: ['modelValue']
          },
          'Textarea': true,
          'Button': true,
          'Dialog': true,
          'draggable': true
        },
        provide: {
          [Symbol.for('primevue.usetoast')]: mockToastService
        }
      }
    })

    store = useTrainingStore(pinia)
    await wrapper.vm.$nextTick()
  })

  afterEach(() => {
    wrapper.unmount()
    vi.clearAllMocks()
  })

  it('mounted erfolgreich', () => {
    expect(wrapper.vm).toBeTruthy()
    expect(authStore.isAuthenticated).toBe(true)
  })

  it('rendert das Formular', async () => {
    await wrapper.vm.$nextTick()
    wrapper.vm.currentStep = 1
    await wrapper.vm.$nextTick()
    
    const form = wrapper.find('.training-form')
    expect(form.exists()).toBe(true)
  })

  it('hat die erwarteten Formularfelder', async () => {
    wrapper.vm.currentStep = 1
    await wrapper.vm.$nextTick()
    
    expect(wrapper.find('#name').exists()).toBe(true)
    expect(wrapper.find('#date').exists()).toBe(true)
    expect(wrapper.find('#description').exists()).toBe(true)
  })

  it('lädt die erforderlichen Daten', async () => {
    await wrapper.vm.$nextTick()
    expect(api.get).toHaveBeenCalledWith('/exercises?populate=*')
  })

  it('lädt Template-Training wenn template Parameter vorhanden', async () => {
    vi.clearAllMocks()
    
    const templateRoute = {
      ...mockRoute,
      query: { template: 'template-training-id' }
    }

    const pinia = createTestingPinia({
      createSpy: vi.fn,
      stubActions: false
    })
    
    const authStore = useAuthStore(pinia)
    authStore.isAuthenticated = true
    authStore.token = 'fake-token'
    
    const useRouteMock = vi.fn(() => templateRoute)
    global.useRoute = useRouteMock
    
    wrapper = mount(TrainingForm, {
      global: {
        plugins: [pinia, PrimeVue],
        stubs: {
          'ClientOnly': true,
          'ExerciseFilter': true,
          'Calendar': true,
          'InputText': true,
          'Textarea': true,
          'Button': true,
          'Dialog': true,
          'draggable': true
        },
        mocks: {
          $route: templateRoute,
          $router: mockRouter,
          $toast: mockToastService
        }
      }
    })

    await wrapper.vm.$nextTick()
    await new Promise(resolve => setTimeout(resolve, 100))
    
    const apiCalls = vi.mocked(api.get).mock.calls
    expect(apiCalls).toHaveLength(2)
    expect(apiCalls[0][0]).toBe('/exercises?populate=*')
    expect(apiCalls[1][0]).toBe('/trainings/template-training-id?populate[exercises][populate][0]=Steps&populate[exercises][populate][1]=Steps.Image&populate[exercises][populate][2]=categories&populate[exercises][populate][3]=focusareas&populate[players]=*')
    
    expect(wrapper.vm.selectedExercises).toEqual([
      { id: 1, documentId: 'exercise1', Name: 'Übung 1', Minutes: 30 },
      { id: 2, documentId: 'exercise2', Name: 'Übung 2', Minutes: 45 }
    ])
    
    expect(wrapper.vm.trainingDetails.name).toBe('Kopie von Original Training')
    expect(wrapper.vm.trainingDetails.description).toBe('Original Beschreibung')
    expect(wrapper.vm.trainingDetails.date).toBeInstanceOf(Date)
  })

  it('reagiert auf Benutzereingaben', async () => {
    wrapper.vm.currentStep = 1
    await wrapper.vm.$nextTick()
    
    wrapper.vm.trainingDetails.name = 'Neues Training'
    await wrapper.vm.$nextTick()
    
    expect(wrapper.vm.trainingDetails.name).toBe('Neues Training')
  })

  it('zeigt Erfolgsmeldung bei erfolgreichem Speichern', async () => {
    wrapper.vm.currentStep = 1
    await wrapper.vm.$nextTick()

    wrapper.vm.trainingDetails = {
      name: 'Test Training',
      date: new Date(),
      description: 'Test Beschreibung'
    }
    wrapper.vm.selectedExercises = [
      { id: 1, documentId: 'exercise1', Name: 'Test Übung', Minutes: 30 }
    ]
    await wrapper.vm.$nextTick()

    await wrapper.vm.saveTraining()
    await wrapper.vm.$nextTick()

    expect(mockToastService.add).toHaveBeenCalledWith({
      severity: 'success',
      summary: 'Erfolg',
      detail: 'Training wurde gespeichert',
      life: 3000
    })

    expect(api.post).toHaveBeenCalledWith('/trainings', {
      data: {
        Name: 'Test Training',
        Date: expect.any(Date),
        Description: 'Test Beschreibung',
        exercises: [1],
        training_status: 'draft'
      }
    })
  })

  it('ruft die API beim Speichern auf', async () => {
    wrapper.vm.currentStep = 1
    await wrapper.vm.$nextTick()
    
    wrapper.vm.trainingDetails = {
      name: 'Test Training',
      date: new Date('2024-01-02'),
      description: 'Test Beschreibung'
    }
    wrapper.vm.selectedExercises = [
      { id: 1, documentId: 'exercise1', Name: 'Test Übung', Minutes: 30 }
    ]
    
    await wrapper.vm.saveTraining()
    await wrapper.vm.$nextTick()
    
    expect(api.post).toHaveBeenCalledWith('/trainings', expect.any(Object))
  })
}) 