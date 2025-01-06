import fetch from 'node-fetch'

const API_URL = 'https://trainingsplaner-strapi.onrender.com/api'
const AUTH_TOKEN = process.env.STRAPI_TOKEN

async function fetchApi(endpoint, options = {}) {
  console.log(`\nCalling API: ${endpoint}`)
  console.log('Request Options:', {
    method: options.method || 'GET',
    headers: options.headers,
    body: options.body
  })
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${AUTH_TOKEN}`,
      ...options.headers
    }
  })
  if (!response.ok) {
    const text = await response.text()
    throw new Error(`API Error: ${response.status} ${response.statusText}\n${text}`)
  }
  const data = await response.json()
  console.log('API Response:', JSON.stringify(data, null, 2))
  return data
}

async function migrateToClub() {
  try {
    // 0. Verifiziere Club ID
    console.log('Suche nach Clubs...')
    const clubsResponse = await fetchApi('/Clubs')
    if (!clubsResponse.data || clubsResponse.data.length === 0) {
      throw new Error('Keine Clubs gefunden!')
    }

    // Finde TTC Bammental
    const ttcBammental = clubsResponse.data.find(club => 
      club.Name?.toLowerCase().includes('bammental')
    )
    
    if (!ttcBammental) {
      throw new Error('TTC Bammental nicht gefunden!')
    }
    
    console.log(`\nClub gefunden: ${ttcBammental.Name} (documentId: ${ttcBammental.documentId})`)

    // Migriere einen einzelnen Gegner
    const testOpponentId = 51 // Maximilian Putze
    
    try {
      console.log(`\nMigriere Gegner mit ID ${testOpponentId}...`)
      const updateResponse = await fetchApi(`/Clubs/${ttcBammental.documentId}`, {
        method: 'PUT',
        body: JSON.stringify({
          data: {
            Opponents: {
              connect: [testOpponentId]
            }
          }
        })
      })

      // Überprüfe die aktualisierten Gegner
      const updatedClub = await fetchApi(`/Clubs/${ttcBammental.documentId}?populate=*`)
      console.log('\nAktualisierte Club-Daten:', JSON.stringify(updatedClub.data, null, 2))
      
      console.log(`✓ Gegner erfolgreich migriert`)
    } catch (error) {
      console.error(`❌ Fehler bei der Migration:`, error.message)
      console.error('Details:', error)
    }
  } catch (error) {
    console.error('Fehler bei der Migration:', error.message || error)
    console.error('Stack:', error.stack)
  }
}

// Führe die Migration aus
migrateToClub() 