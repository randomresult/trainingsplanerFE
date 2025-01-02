import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, VueWrapper } from '@vue/test-utils'
import { createTestingPinia } from '@pinia/testing'
import PrimeVue from 'primevue/config'
import ToastService from 'primevue/toastservice'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '~/services/api'

// TypeScript Interface für globale Erweiterungen
declare global {
  var useRoute: () => typeof mockRoute
  var useRouter: () => typeof mockRouter
  var useToast: () => typeof mockToast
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

const mockToast = {
  add: vi.fn()
}

// Mock Toast Service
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
global.useToast = () => mockToast
global.navigateTo = vi.fn()
global.definePageMeta = vi.fn()
global.useState = vi.fn()
global.useRuntimeConfig = () => ({
  public: {
    apiBase: 'http://localhost:1337/api'
  }
})

// API Mock
vi.mock('~/services/api', () => ({
  api: {
    get: vi.fn((url) => {
      if (url === '/players?populate=*') {
        return Promise.resolve({
          data: [
            { id: 1, attributes: { Name: 'Spieler 1', documentId: 'player1' } },
            { id: 2, attributes: { Name: 'Spieler 2', documentId: 'player2' } }
          ]
        })
      }
      if (url === '/exercises?populate=*') {
        return Promise.resolve({
          data: [
            { id: 1, attributes: { Name: 'Übung 1', documentId: 'exercise1' } },
            { id: 2, attributes: { Name: 'Übung 2', documentId: 'exercise2' } }
          ]
        })
      }
      if (url === '/trainings/template-training-id?populate[exercises][populate][0]=Steps&populate[exercises][populate][1]=Steps.Image&populate[exercises][populate][2]=categories&populate[exercises][populate][3]=focusareas&populate[players]=*') {
        return Promise.resolve({
          data: {
            id: 1,
            documentId: 'template-training-id',
            attributes: {
              Name: 'Original Training',
              Description: 'Original Beschreibung',
              exercises: {
                data: [
                  { 
                    id: 1, 
                    attributes: { 
                      Name: 'Übung 1', 
                      Minutes: 30,
                      documentId: 'exercise1'
                    } 
                  },
                  { 
                    id: 2, 
                    attributes: { 
                      Name: 'Übung 2', 
                      Minutes: 45,
                      documentId: 'exercise2'
                    } 
                  }
                ]
              }
            }
          }
        })
      }
      return Promise.resolve({ data: [] })
    }),
    post: vi.fn().mockResolvedValue({ data: {} })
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
    
    const pinia = createTestingPinia({
      createSpy: vi.fn,
      stubActions: false
    })
    
    // Auth Store initialisieren
    authStore = useAuthStore(pinia)
    
    wrapper = mount(TrainingForm, {
      global: {
        plugins: [
          pinia,
          PrimeVue,
          [ToastService, mockToastService]
        ],
        stubs: {
          'ClientOnly': {
            template: '<slot></slot>'
          },
          'Card': {
            template: '<div class="p-card"><slot></slot></div>'
          },
          'ExerciseFilter': {
            template: '<div class="exercise-filter"><slot></slot></div>',
            props: ['exercises']
          },
          'form': {
            template: '<form><slot></slot></form>'
          },
          'InputText': {
            template: `
              <input 
                type="text" 
                :value="modelValue" 
                @input="$emit('update:modelValue', $event.target.value)"
                :class="{ 'p-invalid': modelValue === '' || modelValue === null }"
                :id="id"
                required
              />
            `,
            props: ['modelValue', 'id']
          },
          'Calendar': {
            template: `
              <input 
                type="date" 
                :value="modelValue" 
                @input="$emit('update:modelValue', $event.target.value)"
                :class="{ 'p-invalid': modelValue === null }"
                :id="id"
                required
              />
            `,
            props: ['modelValue', 'id']
          },
          'Textarea': {
            template: `
              <textarea 
                :value="modelValue" 
                @input="$emit('update:modelValue', $event.target.value)"
                :id="id"
              ></textarea>
            `,
            props: ['modelValue', 'id', 'rows', 'autoResize']
          },
          'InputNumber': {
            template: `
              <input 
                type="number" 
                :value="modelValue" 
                @input="$emit('update:modelValue', parseInt($event.target.value))"
                data-test="duration-input"
              />
            `,
            props: ['modelValue']
          },
          'MultiSelect': {
            template: `
              <select multiple
                :value="modelValue"
                @change="handleChange"
                :data-test="id"
              >
                <option v-for="option in options" :key="option.id" :value="option">
                  {{option.attributes.Name}}
                </option>
              </select>
            `,
            props: ['modelValue', 'options', 'id'],
            methods: {
              handleChange(event: Event) {
                const select = event.target as HTMLSelectElement
                const selectedOptions = Array.from(select.selectedOptions).map(option => 
                  this.options.find((opt: any) => opt.attributes.Name === option.text)
                )
                this.$emit('update:modelValue', selectedOptions)
              }
            }
          },
          'Button': {
            template: '<button @click="$emit(\'click\')"><slot></slot></button>',
            props: ['label', 'loading']
          },
          'Tooltip': {
            template: '<div><slot></slot></div>'
          },
          'Dialog': {
            template: '<div class="p-dialog"><slot></slot></div>'
          },
          'DataTable': {
            template: '<table><slot></slot></table>'
          },
          'Column': {
            template: '<td><slot></slot></td>'
          }
        },
        mocks: {
          $route: mockRoute,
          $router: mockRouter,
          $toast: mockToastService
        },
        provide: {
          toast: mockToastService,
          [Symbol.for('primevue.toast')]: mockToastService
        }
      }
    })

    store = useTrainingStore(pinia)
    await wrapper.vm.$nextTick()
    await new Promise(resolve => setTimeout(resolve, 0))
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('mounted erfolgreich', () => {
    expect(wrapper.vm).toBeTruthy()
    expect(authStore.isAuthenticated).toBe(true)
  })

  it('rendert das Formular', async () => {
    await wrapper.vm.$nextTick()
    // Setze den currentStep auf 1, da das Formular im zweiten Schritt ist
    wrapper.vm.currentStep = 1
    await wrapper.vm.$nextTick()
    
    const form = wrapper.find('.training-form')
    expect(form.exists()).toBe(true)
  })

  it('hat die erwarteten Formularfelder', async () => {
    // Setze den currentStep auf 1, da das Formular im zweiten Schritt ist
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
    // Cleanup
    vi.clearAllMocks()
    
    // Route mit template Parameter mocken
    const templateRoute = {
      ...mockRoute,
      query: { template: 'template-training-id' }
    }

    // Pinia Store erstellen
    const pinia = createTestingPinia({
      createSpy: vi.fn,
      stubActions: false
    })
    
    // Auth Store initialisieren
    const authStore = useAuthStore(pinia)
    authStore.isAuthenticated = true
    authStore.token = 'fake-token'
    
    // Mock für useRoute direkt setzen
    const useRouteMock = vi.fn(() => templateRoute)
    global.useRoute = useRouteMock
    
    // Komponente neu mounten
    wrapper = mount(TrainingForm, {
      global: {
        plugins: [
          pinia,
          PrimeVue,
          [ToastService, mockToastService]
        ],
        stubs: {
          'ClientOnly': {
            template: '<slot></slot>'
          },
          'Card': {
            template: '<div class="p-card"><slot></slot></div>'
          },
          'ExerciseFilter': {
            template: '<div class="exercise-filter"><slot></slot></div>',
            props: ['exercises']
          },
          'form': {
            template: '<form><slot></slot></form>'
          },
          'InputText': {
            template: `
              <input 
                type="text" 
                :value="modelValue" 
                @input="$emit('update:modelValue', $event.target.value)"
                :class="{ 'p-invalid': modelValue === '' || modelValue === null }"
                :id="id"
                required
              />
            `,
            props: ['modelValue', 'id']
          },
          'Calendar': {
            template: `
              <input 
                type="date" 
                :value="modelValue" 
                @input="$emit('update:modelValue', $event.target.value)"
                :class="{ 'p-invalid': modelValue === null }"
                :id="id"
                required
              />
            `,
            props: ['modelValue', 'id']
          },
          'Textarea': {
            template: `
              <textarea 
                :value="modelValue" 
                @input="$emit('update:modelValue', $event.target.value)"
                :id="id"
              ></textarea>
            `,
            props: ['modelValue', 'id', 'rows', 'autoResize']
          },
          'MultiSelect': {
            template: `
              <select multiple
                :value="modelValue"
                @change="handleChange"
                :data-test="id"
              >
                <option v-for="option in options" :key="option.id" :value="option">
                  {{option.attributes.Name}}
                </option>
              </select>
            `,
            props: ['modelValue', 'options', 'id'],
            methods: {
              handleChange(event: Event) {
                const select = event.target as HTMLSelectElement
                const selectedOptions = Array.from(select.selectedOptions).map(option => 
                  this.options.find((opt: any) => opt.attributes.Name === option.text)
                )
                this.$emit('update:modelValue', selectedOptions)
              }
            }
          }
        },
        mocks: {
          $route: templateRoute,
          $router: mockRouter,
          $toast: mockToastService
        },
        provide: {
          toast: mockToastService,
          [Symbol.for('primevue.toast')]: mockToastService
        }
      }
    })

    // Warten auf asynchrone Operationen
    await wrapper.vm.$nextTick()
    await new Promise(resolve => setTimeout(resolve, 100))
    
    // Überprüfen ob alle API-Aufrufe korrekt gemacht wurden
    const apiCalls = vi.mocked(api.get).mock.calls
    expect(apiCalls).toHaveLength(2)
    expect(apiCalls[0][0]).toBe('/exercises?populate=*')
    expect(apiCalls[1][0]).toBe('/trainings/template-training-id?populate[exercises][populate][0]=Steps&populate[exercises][populate][1]=Steps.Image&populate[exercises][populate][2]=categories&populate[exercises][populate][3]=focusareas&populate[players]=*')
    
    expect(wrapper.vm.selectedExercises).toEqual([
      { id: 1, attributes: { Name: 'Übung 1', Minutes: 30, documentId: 'exercise1' } },
      { id: 2, attributes: { Name: 'Übung 2', Minutes: 45, documentId: 'exercise2' } }
    ])
    
    expect(wrapper.vm.trainingDetails.name).toBe('Kopie von Original Training')
    expect(wrapper.vm.trainingDetails.description).toBe('Original Beschreibung')
    expect(wrapper.vm.trainingDetails.date).toBeInstanceOf(Date)
  })

  it('reagiert auf Benutzereingaben', async () => {
    // Setze den currentStep auf 1
    wrapper.vm.currentStep = 1
    await wrapper.vm.$nextTick()
    
    const nameInput = wrapper.find('#name')
    await nameInput.setValue('Neues Training')
    expect(wrapper.vm.trainingDetails.name).toBe('Neues Training')
  })

  it('validiert erforderliche Felder', async () => {
    // Setze den currentStep auf 1
    wrapper.vm.currentStep = 1
    await wrapper.vm.$nextTick()
    
    // Leere die Pflichtfelder
    await wrapper.vm.$nextTick()
    wrapper.vm.trainingDetails.name = ''
    wrapper.vm.trainingDetails.date = null
    await wrapper.vm.$nextTick()

    // Versuche zu speichern
    await wrapper.find('form').trigger('submit.prevent')
    await wrapper.vm.$nextTick()
    await new Promise(resolve => setTimeout(resolve, 100))
    
    // Überprüfe die Toast-Fehlermeldung
    expect(mockToastService.add).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'error',
        summary: 'Fehler',
        detail: 'Training konnte nicht gespeichert werden',
        life: 3000
      })
    )
    
    // Überprüfe die Fehlermeldungen in der UI
    const nameInput = wrapper.find('#name')
    const dateInput = wrapper.find('#date')
    expect(nameInput.classes()).toContain('p-invalid')
    expect(dateInput.classes()).toContain('p-invalid')
  })

  it('zeigt Erfolgsmeldung bei erfolgreichem Speichern', async () => {
    // Setze den currentStep auf 1
    wrapper.vm.currentStep = 1
    await wrapper.vm.$nextTick()
    
    // Setze gültige Daten
    wrapper.vm.trainingDetails.name = 'Test Training'
    wrapper.vm.trainingDetails.date = new Date('2024-01-02')
    await wrapper.vm.$nextTick()

    // Speichern
    await wrapper.find('form').trigger('submit')
    
    // Überprüfe die Erfolgsmeldung
    expect(mockToastService.add).toHaveBeenCalledWith({
      severity: 'success',
      summary: 'Erfolg',
      detail: 'Training wurde gespeichert',
      life: 3000
    })
  })

  it('ruft die API beim Speichern auf', async () => {
    // Setze den currentStep auf 1
    wrapper.vm.currentStep = 1
    await wrapper.vm.$nextTick()
    
    // Setze die erforderlichen Felder
    wrapper.vm.trainingDetails.name = 'Test Training'
    wrapper.vm.trainingDetails.date = new Date('2024-01-02')
    
    await wrapper.find('form').trigger('submit')
    
    expect(api.post).toHaveBeenCalledWith('/trainings', expect.any(Object))
  })
}) 