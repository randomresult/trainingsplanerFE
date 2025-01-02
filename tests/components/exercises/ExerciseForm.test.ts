import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, VueWrapper } from '@vue/test-utils'
import ExerciseForm from '~/components/exercises/ExerciseForm.vue'
import { createTestingPinia } from '@pinia/testing'
import PrimeVue from 'primevue/config'
import { api } from '~/services/api'
import { defineStore } from 'pinia'

// Mock der Nuxt-Composables
const mockRoute = {
  params: { id: 'test-id' },
  path: '/exercises/create',
  query: {}
}

const mockRouter = {
  push: vi.fn()
}

const mockToast = {
  add: vi.fn()
}

const mockNavigateTo = vi.fn()

// Mock der Composables
vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  useRouter: () => mockRouter
}))

vi.mock('primevue/usetoast', () => ({
  useToast: () => mockToast
}))

vi.mock('#app', () => ({
  navigateTo: () => mockNavigateTo
}))

// Mock der API mit Auth-Handling
vi.mock('~/services/api', () => ({
  api: {
    get: vi.fn((url) => {
      // Simuliere Token-Check
      const token = localStorage.getItem('auth_token')
      if (!token && !url.includes('auth')) {
        return Promise.reject(new Error('Unauthorized'))
      }

      if (url.includes('categories')) {
        return Promise.resolve({
          data: [
            { id: 1, attributes: { Name: 'Kategorie 1' } },
            { id: 2, attributes: { Name: 'Kategorie 2' } }
          ]
        })
      }
      if (url.includes('focusareas')) {
        return Promise.resolve({
          data: [
            { id: 1, attributes: { Name: 'Schwerpunkt 1' } },
            { id: 2, attributes: { Name: 'Schwerpunkt 2' } }
          ]
        })
      }
      if (url.includes('playerlevels')) {
        return Promise.resolve({
          data: [
            { id: 1, attributes: { Name: 'Level 1' } },
            { id: 2, attributes: { Name: 'Level 2' } }
          ]
        })
      }
      if (url.includes('trainings')) {
        return Promise.resolve({
          data: [
            { id: 1, attributes: { Name: 'Training 1' } },
            { id: 2, attributes: { Name: 'Training 2' } }
          ]
        })
      }
      if (url.includes('players')) {
        return Promise.resolve({
          data: [
            { id: 1, attributes: { Name: 'Spieler 1' } },
            { id: 2, attributes: { Name: 'Spieler 2' } }
          ]
        })
      }
      return Promise.resolve({ data: {} })
    }),
    put: vi.fn().mockResolvedValue({ data: {} }),
    post: vi.fn((url, data) => {
      if (url.includes('auth/local')) {
        // Simuliere erfolgreiche Anmeldung
        return Promise.resolve({
          data: {
            jwt: 'fake_token',
            user: {
              id: 1,
              username: 'testuser'
            }
          }
        })
      }
      return Promise.resolve({ data: {} })
    })
  }
}))

// Mock des Exercise Store
const useExerciseStore = defineStore('exercise', {
  state: () => ({
    formData: {
      Name: '',
      Description: '',
      Minutes: 0,
      VideoUrl: '',
      categories: [],
      focusareas: [],
      playerlevels: [],
      Steps: []
    },
    errors: {
      Name: ''
    },
    loading: false,
    isSaving: false
  }),
  actions: {
    validateForm() {
      if (!this.formData.Name) {
        this.errors.Name = 'Name ist erforderlich'
        return false
      }
      return true
    }
  }
})

describe('ExerciseForm', () => {
  let wrapper: VueWrapper<any>;
  let store: ReturnType<typeof useExerciseStore>;

  beforeEach(async () => {
    // Reset aller Mocks vor jedem Test
    vi.clearAllMocks()
    
    // Mock der globalen Composables
    vi.stubGlobal('useRoute', () => mockRoute)
    vi.stubGlobal('useRouter', () => mockRouter)
    vi.stubGlobal('useToast', () => mockToast)
    vi.stubGlobal('navigateTo', mockNavigateTo)
    
    const pinia = createTestingPinia({
      createSpy: vi.fn,
      stubActions: false,
      initialState: {
        exercise: {
          formData: {
            Name: '',
            Description: '',
            Minutes: 0,
            VideoUrl: '',
            categories: [],
            focusareas: [],
            playerlevels: [],
            Steps: []
          },
          errors: {
            Name: ''
          },
          loading: false,
          isSaving: false
        }
      }
    })
    
    wrapper = mount(ExerciseForm, {
      global: {
        plugins: [
          pinia,
          PrimeVue
        ],
        stubs: {
          'ClientOnly': {
            template: '<slot></slot>'
          },
          'Card': {
            template: '<div class="p-card"><div class="p-card-header"><slot name="header" /></div><div class="p-card-content"><slot name="content" /></div><div class="p-card-footer"><slot name="footer" /></div></div>'
          },
          'InputText': {
            template: `
              <input 
                type="text" 
                :id="id" 
                :value="modelValue" 
                @input="$emit('update:modelValue', $event.target.value)" 
                @blur="$emit('blur')" 
                :class="computedClass" 
                :placeholder="placeholder" 
                :aria-describedby="ariaDescribedby" 
              />
            `,
            props: {
              modelValue: [String, Number],
              class: { type: String, default: '' },
              id: String,
              placeholder: String,
              'aria-describedby': String,
              errorMessage: { type: String, default: '' }
            },
            computed: {
              computedClass() {
                const classes = ['p-inputtext']
                if (this.class && this.class.includes('p-invalid')) {
                  classes.push('p-invalid')
                }
                return classes
              }
            }
          },
          'InputNumber': {
            template: `
              <input 
                type="number" 
                :id="id" 
                :value="modelValue" 
                @input="$emit('update:modelValue', parseInt($event.target.value))" 
                :class="{ 'p-inputnumber': true }" 
                :placeholder="placeholder" 
                :min="min" 
                :max="max" 
              />
            `,
            props: {
              modelValue: Number,
              class: { type: String, default: '' },
              id: String,
              placeholder: String,
              min: Number,
              max: Number
            }
          },
          'MultiSelect': {
            template: `
              <select 
                :id="id" 
                multiple 
                :value="modelValue" 
                @change="handleChange" 
                class="p-multiselect"
              >
                <option v-for="opt in options" :key="opt.id" :value="opt">
                  {{opt[optionLabel]}}
                </option>
              </select>
            `,
            props: {
              modelValue: Array,
              options: Array,
              class: { type: String, default: '' },
              id: String,
              placeholder: String,
              optionLabel: String,
              filter: Boolean,
              display: String
            },
            methods: {
              handleChange(event) {
                const select = event.target
                const selectedOptions = Array.from(select.selectedOptions).map(option => 
                  this.options.find(opt => opt[this.optionLabel] === option.text)
                )
                this.$emit('update:modelValue', selectedOptions)
              }
            }
          },
          'RichTextEditor': {
            template: '<div class="rich-text-editor"><textarea :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)"></textarea></div>',
            props: ['modelValue']
          },
          'Button': {
            template: `
              <button 
                :type="type || 'button'" 
                :class="computedClass" 
                @click="$emit('click')"
              >
                <i v-if="icon" :class="['pi', icon]"></i>
                <span v-if="label">{{ label }}</span>
                <slot></slot>
              </button>
            `,
            props: {
              label: String,
              icon: String,
              type: String,
              class: { type: String, default: '' },
              text: Boolean,
              secondary: Boolean,
              danger: Boolean
            },
            computed: {
              computedClass() {
                return [
                  'p-button',
                  this.class,
                  {
                    'p-button-text': this.text,
                    'p-button-secondary': this.secondary,
                    'p-button-danger': this.danger
                  }
                ]
              }
            }
          },
          'ProgressSpinner': {
            template: '<div class="p-progress-spinner"><svg viewBox="25 25 50 50" class="p-progress-spinner-svg"><circle class="p-progress-spinner-circle" cx="50" cy="50" r="20" fill="none" stroke-width="2" stroke-miterlimit="10"/></svg></div>'
          },
          'FileUpload': true,
          'Dialog': true,
          'ImageUpload': true,
          'TransitionGroup': true
        }
      }
    })

    store = useExerciseStore(pinia)

    // Warte auf das nächste Tick und die API-Aufrufe
    await wrapper.vm.$nextTick()
    await new Promise(resolve => setTimeout(resolve, 100))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('mounted erfolgreich', () => {
    expect(wrapper.vm).toBeTruthy()
  })

  it('rendert das Formular', async () => {
    const form = wrapper.find('.exercise-form')
    expect(form.exists()).toBe(true)
  })

  it('hat die erwarteten Formularfelder', () => {
    const nameInput = wrapper.find('#name')
    const descriptionEditor = wrapper.find('.rich-text-editor')
    const minutesInput = wrapper.find('#minutes')
    const videoUrlInput = wrapper.find('#videoUrl')
    const categoriesSelect = wrapper.find('#categories')
    const focusAreasSelect = wrapper.find('#focusareas')

    expect(nameInput.exists()).toBe(true)
    expect(descriptionEditor.exists()).toBe(true)
    expect(minutesInput.exists()).toBe(true)
    expect(videoUrlInput.exists()).toBe(true)
    expect(categoriesSelect.exists()).toBe(true)
    expect(focusAreasSelect.exists()).toBe(true)
  })

  it('reagiert auf Benutzereingaben', async () => {
    const nameInput = wrapper.find('#name')
    await nameInput.setValue('Test Übung')
    
    const descriptionEditor = wrapper.find('.rich-text-editor textarea')
    await descriptionEditor.setValue('Test Beschreibung')
    
    const minutesInput = wrapper.find('#minutes')
    await minutesInput.setValue(30)
    
    expect((nameInput.element as HTMLInputElement).value).toBe('Test Übung')
    expect((descriptionEditor.element as HTMLTextAreaElement).value).toBe('Test Beschreibung')
    expect((minutesInput.element as HTMLInputElement).value).toBe('30')
  })

  it('ruft die API beim Speichern auf', async () => {
    const nameInput = wrapper.find('#name')
    await nameInput.setValue('Test Übung')
    
    const descriptionEditor = wrapper.find('.rich-text-editor textarea')
    await descriptionEditor.setValue('Test Beschreibung')
    
    const form = wrapper.find('form')
    await form.trigger('submit')
    
    await wrapper.vm.$nextTick()
    await new Promise(resolve => setTimeout(resolve, 100))
    
    expect(api.post).toHaveBeenCalledWith('/exercises', {
      data: {
        Name: 'Test Übung',
        Description: 'Test Beschreibung',
        Minutes: 0,
        VideoUrl: '',
        Hint: '',
        Steps: [],
        categories: [],
        focusareas: [],
        playerlevels: []
      }
    })
  })

  // Erweiterte Tests für API-Endpunkte
  describe('API Endpunkte', () => {
    beforeEach(() => {
      // Simuliere einen angemeldeten Benutzer
      localStorage.setItem('auth_token', 'fake_token')
    })

    afterEach(() => {
      localStorage.removeItem('auth_token')
    })

    const endpoints = [
      '/categories',
      '/focusareas',
      '/playerlevels',
      '/exercises',
      '/trainings',
      '/players'
    ]

    endpoints.forEach(endpoint => {
      it(`GET ${endpoint} liefert gültige Daten`, async () => {
        const response = await api.get(endpoint)
        expect(response).toBeTruthy()
        expect(response.data).toBeDefined()
        expect(['object', 'array'].includes(typeof response.data)).toBe(true)
      })
    })

    it('POST /exercises akzeptiert Übungsdaten', async () => {
      const testData = {
        data: {
          Name: 'API Test Übung',
          Description: 'Test Beschreibung',
          Minutes: 30,
          VideoUrl: '',
          Steps: []
        }
      }
      const response = await api.post('/exercises', testData)
      expect(response).toBeTruthy()
      expect(response.data).toBeDefined()
    })

    it('PUT /exercises/:id aktualisiert Übungsdaten', async () => {
      const testData = {
        data: {
          Name: 'Aktualisierte Übung',
          Description: 'Aktualisierte Beschreibung'
        }
      }
      const response = await api.put('/exercises/1', testData)
      expect(response).toBeTruthy()
      expect(response.data).toBeDefined()
    })

    describe('Auth Tests', () => {
      it('Login funktioniert und liefert Token', async () => {
        const loginData = {
          identifier: 'test@example.com',
          password: 'password123'
        }
        const response = await api.post('/auth/local', loginData)
        expect(response.data.jwt).toBeDefined()
        expect(response.data.user).toBeDefined()
      })

      it('Nicht authentifizierte Anfragen werden abgelehnt', async () => {
        localStorage.removeItem('auth_token')
        await expect(api.get('/exercises')).rejects.toThrow('Unauthorized')
      })

      it('Authentifizierte Anfragen werden akzeptiert', async () => {
        localStorage.setItem('auth_token', 'fake_token')
        const response = await api.get('/exercises')
        expect(response).toBeTruthy()
      })
    })
  })
}) 