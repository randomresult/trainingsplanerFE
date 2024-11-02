<template>
  <div>
    <h1>List Player</h1>
    <ul>
      <li v-for="player in players" :key="player.id">
        <NuxtLink :to="`/player/${player.documentId}`">
          {{ player.firstname || '' }} {{ player.Name || 'Name not available' }}
        </NuxtLink>
      </li>
    </ul>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue'

export default {
  setup() {
    const players = ref([])

    onMounted(async () => {
      try {
        const response = await fetch('https://trainingsplaner-strapi.onrender.com/api/players')
        const result = await response.json()
        players.value = result.data
        console.log('Players:', result.data)
      } catch (error) {
        console.error('Error fetching players:', error)
      }
    })

    return {
      players
    }
  }
}
</script>