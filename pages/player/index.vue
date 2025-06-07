<template>
  <div class="page-container">
    <ConfirmDialog />

    <div class="page-header">
      <h1 class="page-title">Tischtennisspieler{{ displayedPlayers?.length ? ` (${totalPlayers})` : "" }}</h1>
      <Button icon="pi pi-plus" class="p-button-rounded p-button-primary" @click="navigateToCreatePlayer" aria-label="Spieler erstellen" />
    </div>

    <div v-if="loading" class="flex flex-col items-center gap-md p-xl">
      <ProgressSpinner />
      <span>Lädt Spieler...</span>
    </div>

    <div v-else-if="!displayedPlayers?.length" class="flex flex-col items-center gap-md p-xl text-secondary">
      <i class="pi pi-info-circle text-xl"></i>
      <span>Keine Spieler verfügbar</span>
    </div>

    <!-- Card Layout für Mobile (per CSS-Media Query) -->
    <div v-if="displayedPlayers?.length" class="player-cards-mobile">
      <div v-for="player in displayedPlayers" :key="player.documentId" class="player-card-mobile">
        <div class="player-card-header">
          <div class="flex items-center gap-sm">
            <img :src="`https://www.gravatar.com/avatar/${player.documentId}?d=mp&s=32`" class="avatar-small" :alt="player.firstname" />
            <span class="player-card-title">{{ player.firstname || "" }} {{ player.Name || "Name nicht verfügbar" }}</span>
          </div>
          <div>
            <Button icon="pi pi-ellipsis-v" class="p-button-text p-button-rounded action-menu-toggle" @click="(e) => toggleActionMenu(e, player)" aria-label="Aktionen" />
          </div>
        </div>

        <div class="player-card-content">
          <div class="player-info-row">
            <span v-if="player.ttrating" class="flex items-center gap-sm">
              <i class="pi pi-chart-line"></i>
              TTR: {{ player.ttrating }}
            </span>
            <span v-if="player.playinghand" class="flex items-center gap-sm ml-md">
              <i class="pi pi-table"></i>
              Spielhand: {{ player.playinghand }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Desktop Table Layout -->
    <div v-if="displayedPlayers?.length" class="table-container">
      <div class="data-table-responsive">
        <DataTable :value="displayedPlayers" :loading="loading" stripedRows showGridlines :paginator="true" :rows="10" :rowsPerPageOptions="[10, 20, 50]" responsiveLayout="stack" breakpoint="960px" class="mb-md">
          <Column header="Avatar" class="col-icon">
            <template #body="{ data }">
              <img :src="`https://www.gravatar.com/avatar/${data.documentId}?d=mp&s=32`" class="avatar-small" :alt="data.firstname" />
            </template>
          </Column>

          <Column field="Name" header="Name" sortable class="col-name">
            <template #body="{ data }">
              <div class="flex items-center gap-sm">
                <span class="font-bold">{{ data.firstname || "" }} {{ data.Name || "Name nicht verfügbar" }}</span>
              </div>
            </template>
          </Column>

          <Column header="Details" class="col-tags">
            <template #body="{ data }">
              <div class="flex flex-wrap gap-xs">
                <Tag v-if="data.ttrating" :value="`TTR: ${data.ttrating}`" severity="info" />
                <Tag v-if="data.playinghand" :value="`Spielhand: ${data.playinghand}`" severity="secondary" />
              </div>
            </template>
          </Column>

          <Column header="Aktionen" class="col-actions">
            <template #body="{ data }">
              <div class="flex flex-wrap gap-xs mobile-button-group">
                <Button icon="pi pi-list" class="p-button-primary p-button-sm" @click="navigateToPlayer(data.documentId)" v-tooltip.top="'Details anzeigen'" />
                <Button icon="pi pi-plus" class="p-button-secondary p-button-sm" @click="openTrainerTable(data)" v-tooltip.top="'Trainertisch-Eintrag'" />
                <Button icon="pi pi-pencil" class="p-button-secondary p-button-sm" @click="navigateToEditPlayer(data.documentId)" v-tooltip.top="'Bearbeiten'" />
                <Button icon="pi pi-trash" class="p-button-danger p-button-sm" @click="confirmDeletePlayer(data.documentId)" v-tooltip.top="'Löschen'" />
              </div>
            </template>
          </Column>
        </DataTable>
      </div>
    </div>

    <Paginator
      v-if="totalPlayers > itemsPerPage"
      :rows="itemsPerPage"
      :total-records="totalPlayers"
      :rows-per-page-options="[10, 20, 50]"
      v-model:first="first"
      v-model:rows="itemsPerPage"
      template="FirstPageLink PrevPageLink CurrentPageReport NextPageLink LastPageLink RowsPerPageDropdown"
      current-page-report-template="{first} - {last} von {totalRecords} Spielern"
      class="mt-lg"
      @page="onPageChange"
    />

    <TrainerTableModal v-model="showTrainerTable" :player-id="selectedPlayerId" @saved="onTrainerTableSaved" />

    <!-- Action Menu für mobile Ansicht -->
    <Menu ref="actionMenu" :model="selectedPlayerForMenu ? getActionMenuItems(selectedPlayerForMenu) : []" :popup="true" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import Button from "primevue/button";
import TrainerTableModal from "~/components/players/TrainerTableModal.vue";
import Paginator from "primevue/paginator";
import { useToast } from "primevue/usetoast";
import { useConfirm } from "primevue/useconfirm";
import ConfirmDialog from "primevue/confirmdialog";
import ProgressSpinner from "primevue/progressspinner";
import DataTable from "primevue/datatable";
import Column from "primevue/column";
import Tag from "primevue/tag";
import Menu from "primevue/menu";
import { api } from "~/services/api";
import { useAuthStore } from "~/stores/auth";

const toast = useToast();
const confirm = useConfirm();
const players = ref([]);
const totalPlayers = ref(0);
const first = ref(0);
const itemsPerPage = ref(10);
const router = useRouter();
const showTrainerTable = ref(false);
const selectedPlayerId = ref(null);
const loading = ref(true);
const actionMenu = ref(null);
const selectedPlayerForMenu = ref(null);

const displayedPlayers = computed(() => {
  const start = first.value;
  const end = start + itemsPerPage.value;
  return players.value.slice(start, end);
});

// Action Menu Items
const getActionMenuItems = (player) => {
  return [
    {
      label: "Details anzeigen",
      icon: "pi pi-list",
      command: () => navigateToPlayer(player.documentId),
    },
    {
      label: "Trainertisch-Eintrag",
      icon: "pi pi-plus",
      command: () => openTrainerTable(player),
    },
    {
      label: "Bearbeiten",
      icon: "pi pi-pencil",
      command: () => navigateToEditPlayer(player.documentId),
    },
    {
      label: "Löschen",
      icon: "pi pi-trash",
      class: "text-danger",
      command: () => confirmDeletePlayer(player.documentId),
    },
  ];
};

// Toggle Action Menu
const toggleActionMenu = (event, player) => {
  selectedPlayerForMenu.value = player;
  actionMenu.value.toggle(event);
};

const navigateToPlayer = (documentId) => {
  router.push(`/player/${documentId}`);
};

const navigateToEditPlayer = (documentId) => {
  // Edit-Route nutzen, die dem Pattern anderer Ressourcen folgt
  router.push(`/player/edit/${documentId}`);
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

const confirmDeletePlayer = (documentId) => {
  confirm.require({
    message: "Sind Sie sicher, dass Sie diesen Spieler löschen möchten?",
    header: "Löschen bestätigen",
    icon: "pi pi-exclamation-triangle",
    acceptClass: "p-button-danger",
    accept: () => deletePlayer(documentId),
    reject: () => {},
  });
};

const onPageChange = (event) => {
  first.value = event.first;
  itemsPerPage.value = event.rows;
};

const loadPlayers = async () => {
  loading.value = true;
  try {
    const authStore = useAuthStore();
    const activeClub = authStore.activeClub;

    if (!activeClub?.documentId) {
      players.value = [];
      totalPlayers.value = 0;
      loading.value = false;
      return;
    }

    // Club mit Spielern laden (optimiert)
    const clubResponse = await api.get(`/clubs?filters[documentId][$eq]=${activeClub.documentId}&populate=Players`);

    if (!clubResponse?.data?.[0]) {
      players.value = [];
      totalPlayers.value = 0;
      loading.value = false;
      return;
    }

    const clubData = clubResponse.data[0];

    // Spieler aus der Club-Antwort extrahieren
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

    if (!clubPlayers.length) {
      players.value = [];
      totalPlayers.value = 0;
      loading.value = false;
      return;
    }

    // Optimiertes Mapping ohne unnötige Konsolen-Ausgaben
    players.value = clubPlayers.map((player) => {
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

    totalPlayers.value = players.value.length;
    loading.value = false;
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
/* Mobile Player Cards */
.player-cards-mobile {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
  margin-bottom: var(--spacing-lg);
}

/* Verstecke Cards auf Desktop */
@media (min-width: 960px) {
  .player-cards-mobile {
    display: none;
  }
}

/* Verstecke DataTable auf Mobilgeräten */
@media (max-width: 959px) {
  .table-container {
    display: none;
  }
}

.player-card-mobile {
  background: var(--surface-card);
  border-radius: var(--border-radius);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
  overflow: hidden;
  padding: var(--spacing-sm);
  border: 1px solid var(--surface-border);
  margin-bottom: var(--spacing-xs);
}

.player-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--spacing-xs);
}

.player-card-title {
  font-weight: bold;
  font-size: 1rem;
}

.player-card-content {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
  margin-top: var(--spacing-xs);
}

.player-info-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-xs);
  align-items: center;
}

.action-menu-toggle {
  width: 2rem;
  height: 2rem;
  padding: 0;
}

.avatar-small {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
}
</style>
