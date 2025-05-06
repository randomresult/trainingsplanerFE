<template>
  <div class="page-container">
    <div class="page-header">
      <h1 class="page-title">Tischtennisspieler</h1>
      <Button icon="pi pi-plus" class="p-button-rounded p-button-primary" @click="navigateToCreatePlayer" aria-label="Spieler erstellen" />
    </div>

    <div class="grid grid-cols-1 grid-cols-2 grid-cols-3">
      <Card v-for="player in displayedPlayers" :key="player.documentId" class="card-container">
        <template #header>
          <div class="image-container">
            <img :src="`https://www.gravatar.com/avatar/${player.documentId}?d=mp`" :alt="player.firstname" />
          </div>
        </template>

        <template #title>
          <div class="text-lg font-semibold">{{ player.firstname || "" }} {{ player.Name || "Name nicht verfügbar" }}</div>
        </template>

        <template #content>
          <div class="flex flex-col gap-md">
            <span v-if="player.ttrating" class="flex items-center gap-sm">
              <i class="pi pi-chart-line"></i>
              TTR: {{ player.ttrating }}
            </span>
            <span v-if="player.playinghand" class="flex items-center gap-sm">
              <i class="pi pi-table"></i>
              Spielhand: {{ player.playinghand }}
            </span>
          </div>
        </template>

        <template #footer>
          <div class="card-footer">
            <Button icon="pi pi-plus" label="Eintrag Trainertisch" class="p-button-secondary p-button-sm" @click="openTrainerTable(player)" />
            <Button icon="pi pi-arrow-right" label="Details" class="p-button-primary p-button-sm" @click="navigateToPlayer(player.documentId)" />
          </div>
        </template>
      </Card>
    </div>

    <Paginator
      v-if="totalPlayers > itemsPerPage"
      :rows="itemsPerPage"
      :total-records="totalPlayers"
      :rows-per-page-options="[12, 24, 48]"
      v-model:first="first"
      v-model:rows="itemsPerPage"
      template="FirstPageLink PrevPageLink CurrentPageReport NextPageLink LastPageLink RowsPerPageDropdown"
      current-page-report-template="{first} - {last} von {totalRecords} Spielern"
      class="mt-lg"
      @page="onPageChange"
    />

    <TrainerTableModal v-model="showTrainerTable" :player-id="selectedPlayerId" @saved="onTrainerTableSaved" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import Card from "primevue/card";
import Button from "primevue/button";
import TrainerTableModal from "~/components/players/TrainerTableModal.vue";
import Paginator from "primevue/paginator";
import { useToast } from "primevue/usetoast";
import { api } from "~/services/api";
import { useAuthStore } from "~/stores/auth";

const toast = useToast();
const players = ref([]);
const totalPlayers = ref(0);
const first = ref(0);
const itemsPerPage = ref(12);
const router = useRouter();
const showTrainerTable = ref(false);
const selectedPlayerId = ref(null);
const loading = ref(true);

const displayedPlayers = computed(() => {
  const start = first.value;
  const end = start + itemsPerPage.value;
  return players.value.slice(start, end);
});

const navigateToPlayer = (documentId) => {
  router.push(`/player/${documentId}`);
};

const openTrainerTable = (player) => {
  selectedPlayerId.value = player.documentId;
  showTrainerTable.value = true;
};

const onTrainerTableSaved = () => {
  // Optional: Aktualisieren Sie die Spielerliste
};

const navigateToCreatePlayer = () => {
  router.push("/player/create");
};

const onPageChange = (event) => {
  first.value = event.first;
  itemsPerPage.value = event.rows;
};

const loadPlayers = async () => {
  try {
    const authStore = useAuthStore();
    console.log("AuthStore State:", {
      activeClubDocumentId: authStore.activeClubDocumentId,
      userClubs: authStore.userClubs,
      isAuthenticated: authStore.isAuthenticated,
      user: authStore.user,
    });

    const activeClub = authStore.activeClub;
    console.log("Active Club:", {
      id: activeClub?.id,
      documentId: activeClub?.documentId,
      name: activeClub?.Name,
      fullClub: activeClub,
    });

    if (!activeClub?.documentId) {
      console.warn("Kein aktiver Club ausgewählt");
      players.value = [];
      totalPlayers.value = 0;
      return;
    }

    // Schritt 1: Hole die Spieler des aktiven Clubs
    console.log(`Fetching club with documentId ${activeClub.documentId}`);
    // Korrekter Endpunkt: 'clubs' (Plural) statt 'Club' (Singular)
    const clubResponse = await api.get(`/clubs?filters[documentId][$eq]=${activeClub.documentId}&populate=Players`);
    console.log("Raw Club Response:", {
      data: clubResponse?.data,
      firstClub: clubResponse?.data?.[0],
      players: clubResponse?.data?.[0]?.Players,
      playerCount: clubResponse?.data?.[0]?.Players?.length,
    });

    if (!clubResponse?.data?.[0]) {
      console.warn("Club nicht gefunden");
      players.value = [];
      totalPlayers.value = 0;
      return;
    }

    const clubData = clubResponse.data[0];

    // Überprüfe die Struktur der API-Antwort für Strapi v5
    console.log("Club Structure:", {
      attributes: clubData.attributes,
      hasAttributes: !!clubData.attributes,
      hasPlayers: !!clubData.attributes?.Players,
    });

    // Berücksichtige beide möglichen Strukturen
    let clubPlayers = [];
    if (clubData.attributes && clubData.attributes.Players && clubData.attributes.Players.data) {
      // Strapi v5-Struktur mit data-Array für Relationen
      clubPlayers = clubData.attributes.Players.data.map((player) => ({
        id: player.id,
        ...player.attributes,
        documentId: player.attributes.documentId,
      }));
    } else if (clubData.Players) {
      // Alte Struktur direkt im Objekt
      clubPlayers = clubData.Players || [];
    }

    console.log("Club Details:", {
      id: clubData.id,
      documentId: clubData.attributes?.documentId || clubData.documentId,
      name: clubData.attributes?.Name || clubData.Name,
      players: clubPlayers,
      playerCount: clubPlayers.length,
    });

    if (!clubPlayers.length) {
      console.log("Keine Spieler im Club gefunden");
      players.value = [];
      totalPlayers.value = 0;
      return;
    }

    // Verarbeite die Spieler mit Berücksichtigung verschiedener Datenstrukturen
    players.value = clubPlayers.map((player) => {
      console.log("Processing player:", player);
      // Extrahiere Daten entweder direkt oder aus attributes
      const playerData = player.attributes || player;
      return {
        id: player.id,
        documentId: playerData.documentId,
        firstname: playerData.firstname,
        Name: playerData.Name,
        ttrating: playerData.ttrating,
        playinghand: playerData.playinghand,
      };
    });

    console.log("Final processed players:", {
      count: players.value.length,
      players: players.value,
    });
    totalPlayers.value = players.value.length;
  } catch (error) {
    console.error("Error loading players:", error);
    console.error("Error details:", {
      message: error.message,
      response: error.response,
      stack: error.stack,
    });
    toast.add({
      severity: "error",
      summary: "Fehler",
      detail: "Fehler beim Laden der Spieler",
      life: 3000,
    });
  }
};

const deletePlayer = async (documentId) => {
  try {
    await api.delete(`/players/${documentId}`);
    await loadPlayers();
    toast.add({
      severity: "success",
      summary: "Erfolg",
      detail: "Spieler erfolgreich gelöscht",
      life: 3000,
    });
  } catch (error) {
    console.error("Error deleting player:", error);
    toast.add({
      severity: "error",
      summary: "Fehler",
      detail: "Fehler beim Löschen des Spielers",
      life: 3000,
    });
  }
};

onMounted(async () => {
  const authStore = useAuthStore();
  await authStore.initializeFromStorage();
  console.log("After initialization:", {
    activeClubDocumentId: authStore.activeClubDocumentId,
    userClubs: authStore.userClubs,
    activeClub: authStore.activeClub,
  });
  await loadPlayers();
});
</script>

<style>
/* Keine individuellen Styles mehr nötig, da alles über globale Klassen gesteuert wird */
</style>
