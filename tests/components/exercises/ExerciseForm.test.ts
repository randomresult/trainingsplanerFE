import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ExerciseForm from '@/components/exercises/ExerciseForm.vue'

// Globale Mocks für Vue Router
const mockRoute = vi.fn()
const mockRouter = vi.fn()

// Mock für vue-router
vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  useRouter: () => mockRouter
}))

// Mock für PrimeVue
vi.mock('primevue/usetoast', () => ({
  default: vi.fn(() => ({
    add: vi.fn()
  }))
}))

// Mock für Nuxt Komponenten
vi.mock('#app', () => ({
  useRoute: () => mockRoute,
  useRouter: () => mockRouter
}))

// Mock Client Components
vi.mock('~/components/RichTextEditor.client.vue', () => ({
  default: {
    name: 'RichTextEditor',
    template: '<div></div>',
    props: ['modelValue'],
    emits: ['update:modelValue']
  }
}))

vi.mock('~/components/ImageUpload.client.vue', () => ({
  default: {
    name: 'ImageUpload',
    template: '<div></div>',
    props: ['modelValue'],
    emits: ['update:modelValue']
  }
}))

describe('ExerciseForm', () => {
  let wrapper: any

  beforeEach(() => {
    // Router-Mocks zurücksetzen
    mockRoute.mockReturnValue({
      params: {},
      query: {},
      path: ''
    })

    mockRouter.mockReturnValue({
      push: vi.fn()
    })

    wrapper = mount(ExerciseForm, {
      global: {
        components: {
          ClientOnly: {
            name: 'ClientOnly',
            template: '<slot></slot>'
          }
        },
        stubs: {
          Card: true,
          Button: true,
          InputText: true,
          InputNumber: true,
          MultiSelect: true,
          RichTextEditor: true,
          ImageUpload: true,
          ProgressSpinner: true,
          FileUpload: true,
          Dialog: true
        },
        mocks: {
          useRoute: mockRoute,
          useRouter: mockRouter,
          $toast: {
            add: vi.fn()
          }
        }
      }
    })
  })

  it('mounted erfolgreich', () => {
    expect(wrapper.vm).toBeTruthy()
  })

  it('rendert das Formular', () => {
    expect(wrapper.find('form').exists()).toBe(true)
  })
}) 