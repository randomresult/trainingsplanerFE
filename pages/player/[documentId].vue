<template>
  <div v-if="player">
    <h1 class="text-2xl font-bold mb-4">Player Details</h1>
    <div class="player-details bg-white shadow rounded p-4">
      <!-- Basic Player Info -->
      <div class="mb-2"><strong>Name:</strong> {{ player.Name }}</div>
      <div class="mb-2"><strong>QTTR:</strong> {{ player.QTTR || '-' }}</div>
      <div class="mb-2"><strong>Geburtsdatum:</strong> {{ formatDate(player.dateofbirth) }}</div>
      <div class="mb-2"><strong>Document ID:</strong> {{ player.documentId }}</div>
      <div class="mb-2"><strong>Erstellt am:</strong> {{ formatDate(player.createdAt) }}</div>
      <div class="mb-2"><strong>Aktualisiert am:</strong> {{ formatDate(player.updatedAt) }}</div>

      <!-- Components Section -->
      <div v-if="player.attributes?.components" class="mt-6">
        <h2 class="text-xl font-bold mb-3">Components</h2>
        <div v-for="(component, index) in player.attributes.components" :key="index"
             class="mb-4 p-3 bg-gray-50 rounded">
          <div class="font-bold mb-2">{{ component.__component }}</div>
          <pre>{{ JSON.stringify(component, null, 2) }}</pre>
        </div>
      </div>

      <NuxtLink to="/listplayer"
                class="mt-4 inline-block bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600">
        Zurück zur Liste
      </NuxtLink>
    </div>
  </div>
  <div v-else class="text-center p-4">
    <p>Lade Spielerdaten...</p>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const player = ref(null);

const formatDate = (date) => {
  if (!date) return '-';
  return new Date(date).toLocaleDateString('de-DE', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
};

const fetchPlayer = async () => {
  try {
    const documentId = route.params.documentId;
    const response = await fetch(
        `https://trainingsplaner-strapi.onrender.com/api/players/${documentId}?populate=*`
    );

    if (!response.ok) {
      throw new Error('Spieler nicht gefunden');
    }

    const result = await response.json();
    player.value = result.data;
    console.log('Loaded player data:', result);
  } catch (error) {
    console.error('Fehler beim Laden der Spielerdaten:', error);
  }
};

// Initial data fetch
fetchPlayer();
</script>

<style scoped>
.player-details {
  max-width: 800px;
  margin: 0 auto;
}

pre {
  white-space: pre-wrap;
  word-wrap: break-word;
  font-family: monospace;
  font-size: 14px;
}
</style>