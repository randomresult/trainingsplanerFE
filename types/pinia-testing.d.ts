declare module '@pinia/testing' {
  import { Pinia } from 'pinia'

  interface TestingOptions {
    createSpy?: Function
    stubActions?: boolean
    stubPatch?: boolean
  }

  export function createTestingPinia(options?: TestingOptions): Pinia
} 