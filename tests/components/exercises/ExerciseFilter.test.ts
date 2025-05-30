import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { mount, VueWrapper } from '@vue/test-utils'
import { createTestingPinia } from '@pinia/testing'
import ExerciseFilter from '@/components/exercises/ExerciseFilter.vue'
import PrimeVue from 'primevue/config'

// Typdefinitionen für Tests
interface Exercise {
    id: number;
    documentId: string;
    Name: string;
    categories?: Array<{ id: number; Name: string }>;
    focusareas?: Array<{ id: number; Name: string }>;
    playerlevels?: Array<{ id: number; Name: string }>;
    deleted?: boolean;
}

// Mock API
vi.mock('~/services/api', () => ({
    api: {
        get: vi.fn((url: string) => {
            if (url === '/categories') {
                return Promise.resolve({
                    data: [
                        { id: 1, documentId: 'cat1', Name: 'Kategorie 1' },
                        { id: 2, documentId: 'cat2', Name: 'Kategorie 2' }
                    ]
                })
            } else if (url === '/focusareas') {
                return Promise.resolve({
                    data: [
                        { id: 3, documentId: 'focus1', Name: 'Schwerpunkt 1' },
                        { id: 4, documentId: 'focus2', Name: 'Schwerpunkt 2' }
                    ]
                })
            } else if (url === '/playerlevels') {
                return Promise.resolve({
                    data: [
                        { id: 5, documentId: 'level1', Name: 'Anfänger' },
                        { id: 6, documentId: 'level2', Name: 'Fortgeschritten' }
                    ]
                })
            }
            return Promise.resolve({ data: [] })
        })
    }
}))

// Mock Daten für Übungen
const mockExercises: Exercise[] = [
    {
        id: 1,
        documentId: 'ex1',
        Name: 'Übung 1',
        categories: [{ id: 1, Name: 'Kategorie 1' }],
        focusareas: [{ id: 3, Name: 'Schwerpunkt 1' }],
        playerlevels: [{ id: 5, Name: 'Anfänger' }]
    },
    {
        id: 2,
        documentId: 'ex2',
        Name: 'Übung 2',
        categories: [{ id: 2, Name: 'Kategorie 2' }],
        focusareas: [{ id: 4, Name: 'Schwerpunkt 2' }],
        playerlevels: [{ id: 6, Name: 'Fortgeschritten' }]
    },
    {
        id: 3,
        documentId: 'ex3',
        Name: 'Übung 3',
        categories: [{ id: 1, Name: 'Kategorie 1' }, { id: 2, Name: 'Kategorie 2' }],
        focusareas: [{ id: 3, Name: 'Schwerpunkt 1' }],
        playerlevels: [{ id: 5, Name: 'Anfänger' }]
    },
    {
        id: 4,
        documentId: 'ex4',
        Name: 'Übung 4',
        categories: [], // Leere Kategorien
        focusareas: [{ id: 4, Name: 'Schwerpunkt 2' }],
        playerlevels: [{ id: 6, Name: 'Fortgeschritten' }]
    },
    {
        id: 5,
        documentId: 'ex5',
        Name: 'Übung 5',
        // Fehlende Arrays testen
    }
]

describe('ExerciseFilter', () => {
    let wrapper: VueWrapper<any>
    const originalConsoleLog = console.log
    const originalConsoleError = console.error

    beforeEach(() => {
        console.log = vi.fn()
        console.error = vi.fn()

        wrapper = mount(ExerciseFilter, {
            props: {
                exercises: [...mockExercises]
            },
            global: {
                plugins: [
                    PrimeVue,
                    createTestingPinia()
                ],
                stubs: {
                    Panel: {
                        template: '<div class="panel-stub"><slot></slot></div>',
                        props: {
                            header: { type: String },
                            toggleable: { type: Boolean },
                            collapsed: { type: Boolean }
                        }
                    },
                    Checkbox: {
                        template: '<input type="checkbox" :value="value" @input="$emit(\'update:modelValue\', $event.target.checked ? value : null)" />',
                        props: ['modelValue', 'value'],
                        emits: ['update:modelValue']
                    }
                }
            }
        })
    })

    afterEach(() => {
        console.log = originalConsoleLog
        console.error = originalConsoleError
        vi.clearAllMocks()
    })

    it('lädt und rendert alle Filter-Optionen korrekt', async () => {
        // Warten auf die API-Calls in onMounted
        await new Promise(resolve => setTimeout(resolve, 0))
        await wrapper.vm.$nextTick()

        // Überprüfen, ob die Filter-Gruppen vorhanden sind
        const filterGroups = wrapper.findAll('.filter-group')
        expect(filterGroups.length).toBe(3)

        // Warten auf die asynchronen API-Calls
        await wrapper.vm.$nextTick()
        await wrapper.vm.$nextTick()

        // Nach den API-Calls sollten die Filterdaten gesetzt sein
        expect(wrapper.vm.categories.length).toBeGreaterThan(0)
        expect(wrapper.vm.focusAreas.length).toBeGreaterThan(0)
        expect(wrapper.vm.playerLevels.length).toBeGreaterThan(0)
    })

    it('emittiert alle Übungen ohne aktive Filter', async () => {
        await new Promise(resolve => setTimeout(resolve, 0))

        // Keine aktiven Filter -> alle Übungen sollten emittiert werden
        expect(wrapper.emitted('update:filteredExercises')).toBeTruthy()
        const emittedExercises = wrapper.emitted('update:filteredExercises')?.[0]?.[0] as Exercise[]
        expect(emittedExercises.length).toBe(mockExercises.length)
    })

    it('filtert Übungen korrekt nach Kategorie', async () => {
        await new Promise(resolve => setTimeout(resolve, 0))
        await wrapper.vm.$nextTick()

        // Setze einen aktiven Filter für Kategorie 1
        wrapper.vm.activeFilters.categories = [1]
        await wrapper.vm.$nextTick()

        // Erwartung: Übungen mit Kategorie 1 sollten zurückgegeben werden (Übung 1 und 3)
        const latestEmit = wrapper.emitted('update:filteredExercises')?.pop()?.[0] as Exercise[]
        expect(latestEmit.length).toBe(2)
        expect(latestEmit.map((ex: Exercise) => ex.id).sort()).toEqual([1, 3])
    })

    it('filtert Übungen korrekt nach Schwerpunkt', async () => {
        await new Promise(resolve => setTimeout(resolve, 0))
        await wrapper.vm.$nextTick()

        // Setze einen aktiven Filter für Schwerpunkt 2
        wrapper.vm.activeFilters.focusAreas = [4]
        await wrapper.vm.$nextTick()

        // Erwartung: Übungen mit Schwerpunkt 2 sollten zurückgegeben werden (Übung 2 und 4)
        const latestEmit = wrapper.emitted('update:filteredExercises')?.pop()?.[0] as Exercise[]
        expect(latestEmit.length).toBe(2)
        expect(latestEmit.map((ex: Exercise) => ex.id).sort()).toEqual([2, 4])
    })

    it('kombiniert Filter korrekt (UND-Verknüpfung)', async () => {
        await new Promise(resolve => setTimeout(resolve, 0))
        await wrapper.vm.$nextTick()

        // Setze aktive Filter für Kategorie 1 UND Schwerpunkt 1
        wrapper.vm.activeFilters.categories = [1]
        wrapper.vm.activeFilters.focusAreas = [3]
        await wrapper.vm.$nextTick()

        // Erwartung: Übungen mit Kategorie 1 UND Schwerpunkt 1 (Übung 1 und 3)
        const latestEmit = wrapper.emitted('update:filteredExercises')?.pop()?.[0] as Exercise[]
        expect(latestEmit.length).toBe(2)
        expect(latestEmit.map((ex: Exercise) => ex.id).sort()).toEqual([1, 3])
    })

    it('behandelt fehlende Arrayeigenschaften korrekt', async () => {
        await new Promise(resolve => setTimeout(resolve, 0))
        await wrapper.vm.$nextTick()

        // Setze aktive Filter
        wrapper.vm.activeFilters.categories = [1]
        await wrapper.vm.$nextTick()

        // Übung 5 hat keine Arrays, sollte nicht enthalten sein
        const latestEmit = wrapper.emitted('update:filteredExercises')?.pop()?.[0] as Exercise[]
        expect(latestEmit.find((ex: Exercise) => ex.id === 5)).toBeUndefined()
    })

    it('behandelt leere Arrays korrekt', async () => {
        await new Promise(resolve => setTimeout(resolve, 0))
        await wrapper.vm.$nextTick()

        // Setze aktive Filter für Kategorie 1
        wrapper.vm.activeFilters.categories = [1]
        await wrapper.vm.$nextTick()

        // Übung 4 hat leere Kategorien, sollte nicht enthalten sein
        const latestEmit = wrapper.emitted('update:filteredExercises')?.pop()?.[0] as Exercise[]
        expect(latestEmit.find((ex: Exercise) => ex.id === 4)).toBeUndefined()
    })
})
