<template>
  <div class="page-container">
    <div class="page-header">
      <h1 class="page-title">Spieler bearbeiten</h1>
    </div>

    <div v-if="loading" class="flex flex-col items-center gap-md p-xl">
      <ProgressSpinner />
      <span>Lädt Spielerdaten...</span>
    </div>
    <div v-else-if="error" class="flex flex-col items-center gap-md p-xl text-red-500">
      <i class="pi pi-exclamation-triangle text-xl"></i>
      <span>{{ error }}</span>
      <Button label="Zurück zur Übersicht" icon="pi pi-arrow-left" @click="router.push('/player')" />
    </div>
    <div v-else>
      <PlayerForm :documentId="documentId" />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAuthStore } from "~/stores/auth";
import { api } from "~/services/api";
import PlayerForm from "~/components/players/PlayerForm.vue";
import ProgressSpinner from "primevue/progressspinner";
import Button from "primevue/button";

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const documentId = route.params.documentId;
const loading = ref(true);
const error = ref(null);

const checkPlayerAccess = async () => {
  loading.value = true;
  error.value = null;

  try {
    // Sicherstellen, dass die Club-Daten geladen sind
    await authStore.initializeFromStorage();
    const activeClub = authStore.activeClub;

    if (!activeClub?.documentId) {
      error.value = "Kein aktiver Club ausgewählt.";
      loading.value = false;
      return;
    }

    // Prüfen, ob der Spieler zum aktiven Club gehört
    const clubResponse = await api.get(`/clubs?filters[documentId][$eq]=${activeClub.documentId}&populate=Players`);

    if (!clubResponse?.data?.[0]) {
      error.value = "Club-Daten konnten nicht geladen werden.";
      loading.value = false;
      return;
    }

    // Spieler aus der Club-Antwort extrahieren
    let clubPlayers = [];
    if (clubResponse.data[0].attributes && clubResponse.data[0].attributes.Players && clubResponse.data[0].attributes.Players.data) {
      // Strapi v5-Struktur mit data-Array für Relationen
      clubPlayers = clubResponse.data[0].attributes.Players.data.map((player) => ({
        documentId: player.attributes.documentId,
      }));
    } else if (clubResponse.data[0].Players) {
      // Alte Struktur direkt im Objekt
      clubPlayers = clubResponse.data[0].Players || [];
    }

    const hasAccess = clubPlayers.some((player) => player.documentId === documentId);

    if (!hasAccess) {
      error.value = "Sie haben keine Berechtigung, diesen Spieler zu bearbeiten.";
    }

    loading.value = false;
  } catch (err) {
    console.error("Fehler beim Prüfen der Spielerberechtigung:", err);
    error.value = "Fehler beim Laden der Spielerdaten. Bitte versuchen Sie es später erneut.";
    loading.value = false;
  }
};

onMounted(async () => {
  await checkPlayerAccess();
});
</script>

<style scoped>
/* Styles werden vom globalen Stylesheet für Seiten übernommen */
</style>
