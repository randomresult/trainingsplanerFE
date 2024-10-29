<script setup lang="ts">
import { ref, onMounted } from 'vue';

// Variable players, um die Daten zu speichern
const players = ref<any[]>([]);

// Funktion, um die Player von der API zu holen
const fetchPlayers = async () => {
  try {
    const response = await fetch('http://localhost:1337/api/players/');
    if (response.ok) {
      const data = await response.json();
      players.value = data.data;
      console.log(players)
    } else {
      console.error('Fehler beim Abrufen der Daten:', response.status);
    }
  } catch (error) {
    console.error('Fehler:', error);
  }
};

// Funktion beim Mounten des Komponenten aufrufen
onMounted(() => {
  fetchPlayers();
});
</script>

<template>
  <div>
    <h1>List Player</h1>
    <ul>
      <li v-for="player in players" :key="player.id">
        {{ player.firstname }} {{ player.Name }}
      </li>
    </ul>
  </div>
</template>

<style scoped>
/* Optional: Styles für das Player-Listing */
</style>
