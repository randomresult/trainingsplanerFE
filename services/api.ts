import { useAuthStore } from '~/stores/auth'

const BASE_URL = 'https://trainingsplaner-strapi.onrender.com/api'

export const api = {
  async get(endpoint: string) {
    const authStore = useAuthStore()
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      headers: {
        'Authorization': `Bearer ${authStore.token}`,
        'Accept': 'application/json'
      }
    })
    
    if (!response.ok) {
      throw new Error(`[GET] "${BASE_URL}${endpoint}": ${response.status}`)
    }
    
    return response.json()
  },

  async post(endpoint: string, data: any) {
    const authStore = useAuthStore()
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${authStore.token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(data)
    })
    
    if (!response.ok) {
      throw new Error(`[POST] "${BASE_URL}${endpoint}": ${response.status}`)
    }
    
    return response.json()
  },

  async uploadFile(endpoint: string, formData: FormData) {
    const authStore = useAuthStore()
    console.log('Uploading with token:', authStore.token)
    
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${authStore.token}`,
        'Accept': 'application/json'
      },
      body: formData
    })
    
    if (!response.ok) {
      const errorData = await response.json()
      console.error('Upload error details:', errorData)
      throw new Error(`[UPLOAD] "${BASE_URL}${endpoint}": ${response.status} - ${JSON.stringify(errorData)}`)
    }
    
    return response.json()
  },

  async put(endpoint: string, data: any) {
    const authStore = useAuthStore()
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${authStore.token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(data)
    })
    
    if (!response.ok) {
      throw new Error(`[PUT] "${BASE_URL}${endpoint}": ${response.status}`)
    }
    
    return response.json()
  },

  async delete(endpoint: string) {
    const authStore = useAuthStore()
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${authStore.token}`,
        'Accept': 'application/json'
      }
    })
    
    if (!response.ok) {
      throw new Error(`[DELETE] "${BASE_URL}${endpoint}": ${response.status}`)
    }
    
    return response.json()
  }
} 