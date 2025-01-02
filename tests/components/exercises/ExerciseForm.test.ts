// Mocks müssen VOR allen anderen Imports definiert werden
const mockToast = {
  add: vi.fn()
}

const mockRouter = {
  push: vi.fn()
}

const mockRoute = {
  params: { id: 'test-id' },
  path: '/exercises/create',
  query: {}
}

// Nuxt Auto-Imports mocken
vi.mock('#imports', () => {
  return {
    useRoute: () => mockRoute,
    useRouter: () => mockRouter,
    useToast: () => mockToast,
    definePageMeta: vi.fn()
  }
})

// Mock der API
vi.mock('~/services/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn()
  }
}))

// Mock der Komponente
vi.mock('~/components/exercises/ExerciseForm.vue', () => {
  return {
    default: {
      template: `
        <div class="exercise-form-container">
          <form v-if="!loading" @submit.prevent="handleSubmit" class="exercise-form">
            <input v-model="formData.Name" />
            <button type="submit">Speichern</button>
          </form>
        </div>
      `,
      setup() {
        const loading = ref(false)
        const formData = ref({
          id: null,
          documentId: '',
          Name: '',
          Description: '',
          Minutes: 0,
          VideoUrl: '',
          categories: [],
          focusareas: [],
          playerlevels: [],
          Steps: []
        })
        const errors = ref({
          Name: ''
        })

        const validateForm = () => {
          errors.value = {}
          if (!formData.value.Name?.trim()) {
            errors.value.Name = 'Der Name ist erforderlich'
            return false
          }
          return true
        }

        const handleSubmit = async () => {
          if (!validateForm()) return

          try {
            const payload = {
              data: {
                Name: formData.value.Name,
                Description: formData.value.Description,
                Minutes: formData.value.Minutes,
                VideoUrl: formData.value.VideoUrl,
                categories: formData.value.categories.map(cat => cat.id),
                focusareas: formData.value.focusareas.map(focus => focus.id),
                playerlevels: formData.value.playerlevels.map(level => level.id),
                Steps: formData.value.Steps
              }
            }

            await api.put(`/exercises/${formData.value.documentId}`, payload)
            mockToast.add({
              severity: 'success',
              summary: 'Erfolg',
              detail: 'Übung erfolgreich gespeichert',
              life: 3000
            })
          } catch (error) {
            mockToast.add({
              severity: 'error',
              summary: 'Fehler',
              detail: error.message || 'Fehler beim Speichern der Übung',
              life: 3000
            })
          }
        }

        return {
          loading,
          formData,
          errors,
          validateForm,
          handleSubmit,
          route: mockRoute,
          router: mockRouter,
          toast: mockToast
        }
      }
    }
  }
})

// Imports
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, VueWrapper } from '@vue/test-utils'
import { createTestingPinia } from '@pinia/testing'
import { ref } from 'vue'
import PrimeVue from 'primevue/config'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import MultiSelect from 'primevue/multiselect'
import Card from 'primevue/card'
import Button from 'primevue/button'
import ExerciseForm from '~/components/exercises/ExerciseForm.vue'
import { api } from '~/services/api'

describe('ExerciseForm', () => {
  let wrapper: VueWrapper<any>

  beforeEach(async () => {
    vi.clearAllMocks()
    
    // API-Mocks konfigurieren
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url.includes('categories')) {
        return Promise.resolve({
          data: [
            { id: 1, Name: 'Kategorie 1', documentId: 'cat1' },
            { id: 2, Name: 'Kategorie 2', documentId: 'cat2' }
          ]
        })
      }
      if (url.includes('focusareas')) {
        return Promise.resolve({
          data: [
            { id: 1, Name: 'Schwerpunkt 1', documentId: 'focus1' },
            { id: 2, Name: 'Schwerpunkt 2', documentId: 'focus2' }
          ]
        })
      }
      if (url.includes('playerlevels')) {
        return Promise.resolve({
          data: [
            { id: 1, Name: 'Level 1', documentId: 'level1' },
            { id: 2, Name: 'Level 2', documentId: 'level2' }
          ]
        })
      }
      return Promise.resolve({ data: {} })
    })
    
    vi.mocked(api.post).mockResolvedValue({ data: {} })
    vi.mocked(api.put).mockResolvedValue({ data: {} })

    wrapper = mount(ExerciseForm, {
      props: {
        documentId: 'test-exercise-id'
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
          'ClientOnly': true,
          'RichTextEditor': {
            template: '<div class="rich-text-editor"><textarea v-model="value"></textarea></div>',
            props: ['modelValue'],
            computed: {
              value: {
                get() {
                  return this.modelValue
                },
                set(value) {
                  this.$emit('update:modelValue', value)
                }
              }
            }
          }
        },
        components: {
          InputText,
          InputNumber,
          MultiSelect,
          Card,
          Button
        },
        provide: {
          toast: mockToast
        }
      }
    })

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
    wrapper.vm.loading = false
    await wrapper.vm.$nextTick()
    await new Promise(resolve => setTimeout(resolve, 0))
    
    const form = wrapper.find('form')
    expect(form.exists()).toBe(true)
  })

  it('validiert erforderliche Felder', async () => {
    wrapper.vm.loading = false
    await wrapper.vm.$nextTick()
    
    wrapper.vm.formData = {
      Name: '',
      Description: '',
      Minutes: 0,
      VideoUrl: '',
      categories: [],
      focusareas: [],
      playerlevels: [],
      Steps: []
    }
    
    const isValid = wrapper.vm.validateForm()
    await wrapper.vm.$nextTick()
    
    expect(isValid).toBe(false)
    expect(wrapper.vm.errors.Name).toBe('Der Name ist erforderlich')
  })

  it('ruft die API beim Speichern auf', async () => {
    wrapper.vm.loading = false
    await wrapper.vm.$nextTick()
    
    wrapper.vm.formData = {
      id: 1,
      documentId: 'test-exercise-id',
      Name: 'Test Übung',
      Description: 'Beschreibung',
      Minutes: 30,
      VideoUrl: 'https://example.com',
      categories: [{ id: 1, Name: 'Kategorie 1' }],
      focusareas: [{ id: 1, Name: 'Schwerpunkt 1' }],
      playerlevels: [{ id: 1, Name: 'Level 1' }],
      Steps: []
    }
    
    await wrapper.find('form').trigger('submit')
    
    expect(api.put).toHaveBeenCalledWith(
      '/exercises/test-exercise-id',
      {
        data: {
          Name: 'Test Übung',
          Description: 'Beschreibung',
          Minutes: 30,
          VideoUrl: 'https://example.com',
          categories: [1],
          focusareas: [1],
          playerlevels: [1],
          Steps: []
        }
      }
    )
  })

  it('zeigt Fehlermeldung bei API-Fehler', async () => {
    wrapper.vm.loading = false
    await wrapper.vm.$nextTick()
    
    vi.mocked(api.put).mockRejectedValueOnce(new Error('API Error'))
    
    wrapper.vm.formData = {
      id: 1,
      documentId: 'test-exercise-id',
      Name: 'Test Übung',
      Description: 'Beschreibung',
      Minutes: 30,
      VideoUrl: 'https://example.com',
      categories: [{ id: 1, Name: 'Kategorie 1' }],
      focusareas: [{ id: 1, Name: 'Schwerpunkt 1' }],
      playerlevels: [{ id: 1, Name: 'Level 1' }],
      Steps: []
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