<template>
  <div class="page-container">
    <ConfirmDialog />

    <div class="page-header">
      <div class="flex justify-between items-center w-full">
        <h1 class="page-title">Aktuelle Trainings {{ recentTrainings?.length ? `(${recentTrainings.length})` : "" }}</h1>
        <div class="flex gap-2">
          <Button icon="pi pi-list" label="Archiv" class="p-button-secondary" @click="navigateToArchive" aria-label="Trainingsarchiv" />
          <Button icon="pi pi-plus" class="p-button-rounded p-button-primary" @click="navigateToCreate" aria-label="Training erstellen" />
        </div>
      </div>
    </div>

    <div v-if="pending" class="flex flex-col items-center gap-md p-xl">
      <ProgressSpinner />
      <span>Lädt Trainings...</span>
    </div>

    <div v-else-if="error" class="flex flex-col items-center gap-md p-xl text-danger">
      <i class="pi pi-exclamation-triangle text-xl"></i>
      <span>Fehler beim Laden der Trainings: {{ error }}</span>
    </div>

    <div v-else-if="recentTrainings?.length" class="grid grid-cols-1 grid-cols-2 grid-cols-3">
      <Card v-for="training in recentTrainings" :key="training.id" class="card-container">
        <template #header>
          <div class="flex justify-between items-center p-md">
            <h3 class="text-lg font-semibold m-0">{{ training.Name || "Kein Name" }}</h3>
            <Tag :value="formatDate(training.Date)" severity="info" />
          </div>
        </template>

        <template #content>
          <div class="flex flex-col gap-md">
            <div v-if="training.Description" class="text-sm" v-html="training.Description"></div>

            <div v-if="training?.exercises?.length" class="flex items-center gap-sm">
              <i class="pi pi-list"></i>
              <span>{{ training.exercises.length }} Übungen</span>
            </div>

            <Tag :value="getStatusText(training.training_status)" :severity="getStatusSeverity(training.training_status)" class="w-fit" />
          </div>
        </template>

        <template #footer>
          <div class="card-footer">
            <!-- Training im Status "draft" -->
            <template v-if="training.training_status === 'draft'">
              <Button icon="pi pi-play" class="p-button-success p-button-sm" aria-label="Training starten" @click="openPlayerSelection(training)" />
              <Button icon="pi pi-list" class="p-button-primary p-button-sm" aria-label="Training Details" @click="navigateToDetails(training.documentId)" />
              <Button icon="pi pi-trash" class="p-button-danger p-button-sm" aria-label="Training löschen" @click="confirmDelete(training)" />
            </template>

            <!-- Training im Status "in_progress" -->
            <template v-else-if="training.training_status === 'in_progress'">
              <Button icon="pi pi-spin pi-spinner" class="p-button-info p-button-sm" aria-label="Training läuft" disabled />
              <Button icon="pi pi-list" class="p-button-primary p-button-sm" aria-label="Training Details" @click="navigateToDetails(training.documentId)" />
            </template>

            <!-- Training im Status "completed" -->
            <template v-else-if="training.training_status === 'completed'">
              <Button icon="pi pi-check-circle" class="p-button-secondary p-button-sm" aria-label="Training beendet" disabled />
              <Button icon="pi pi-list" class="p-button-primary p-button-sm" aria-label="Training Details" @click="navigateToDetails(training.documentId)" />
            </template>

            <!-- "Als Vorlage verwenden" Button -->
            <Button icon="pi pi-copy" class="p-button-secondary p-button-sm" aria-label="Als Vorlage verwenden" @click="useAsTemplate(training.documentId)" />
          </div>
        </template>
      </Card>
    </div>

    <div v-else class="flex flex-col items-center gap-md p-xl text-secondary">
      <i class="pi pi-info-circle text-xl"></i>
      <span>Keine Trainings für den ausgewählten Verein verfügbar</span>
      <span class="text-sm">Erstellen Sie ein neues Training oder wählen Sie einen anderen Verein</span>
    </div>

    <!-- Player Selection Dialog -->
    <PlayerSelectionDialog v-model="showPlayerSelection" :training-id="selectedTrainingId" :document-id="selectedDocumentId" @confirm="onTrainingStarted" @cancel="showPlayerSelection = false" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import PlayerSelectionDialog from "./components/PlayerSelectionDialog.vue";
import Card from "primevue/card";
import Button from "primevue/button";
import ProgressSpinner from "primevue/progressspinner";
import ConfirmDialog from "primevue/confirmdialog";
import { useConfirm } from "primevue/useconfirm";
import { useToast } from "primevue/usetoast";
import Tag from "primevue/tag";
import { api } from "~/services/api";
import { useAuthStore } from "~/stores/auth";

const toast = useToast();
const showPlayerSelection = ref(false);
const selectedTrainingId = ref(null);
const selectedDocumentId = ref(null);
const confirm = useConfirm();
const trainings = ref([]);
const loading = ref(true);

const loadTrainings = async () => {
  try {
    const authStore = useAuthStore();

    if (!authStore.activeClub) {
      console.warn("Kein aktiver Club gefunden. Trainings können nicht gefiltert werden.");
      toast.add({
        severity: "warning",
        summary: "Kein Verein ausgewählt",
        detail: "Bitte wählen Sie einen Verein aus dem Dropdown-Menü",
        life: 3000,
      });
      trainings.value = [];
      return;
    }

    // Debug: Club-Informationen protokollieren
    console.log("Aktiver Club beim Laden der Trainings:", {
      id: authStore.activeClub?.id,
      documentId: authStore.activeClub?.documentId,
      Name: authStore.activeClub?.Name,
    });

    // Lade alle Trainings mit direkt eingebauten Parametern in der URL
    const response = await api.get("/trainings?populate[exercises]=*&sort[0]=Date:desc&pagination[pageSize]=100");
    console.log("Alle Trainings geladen:", response);

    if (response?.data) {
      const allTrainings = response.data;
      console.log("Anzahl aller Trainings:", allTrainings.length);

      // Verbesserter Filter: Analysiere und filtere Trainings für den aktiven Club
      let clubFilteredTrainings = [];

      // Wir müssen für jedes Training überprüfen, ob es zum aktiven Club gehört
      for (const training of allTrainings) {
        const trainingClub = training.club;

        // Wir prüfen verschiedene Felder, um sicherzustellen, dass wir einen Match finden
        let matchesActiveClub = false;

        // Wenn kein Club zugeordnet ist, zeigen wir es für alle Clubs an
        if (!trainingClub) {
          matchesActiveClub = true;
          console.log(`Training '${training.Name}' hat keinen zugeordneten Club - wird angezeigt`);
        } else if (trainingClub) {
          // Prüfung 1: ID-basierte Übereinstimmung
          if (trainingClub.id && trainingClub.id.toString() === authStore.activeClub.id.toString()) {
            matchesActiveClub = true;
            console.log(`Training '${training.Name}' gehört zum aktiven Club (ID-Match)`);
          }
          // Prüfung 2: DocumentID-basierte Übereinstimmung
          else if (trainingClub.documentId && authStore.activeClub.documentId && trainingClub.documentId === authStore.activeClub.documentId) {
            matchesActiveClub = true;
            console.log(`Training '${training.Name}' gehört zum aktiven Club (DocumentID-Match)`);
          }
          // Prüfung 3: Name-basierte Übereinstimmung (Fallback)
          else if (trainingClub.Name && authStore.activeClub.Name && trainingClub.Name === authStore.activeClub.Name) {
            matchesActiveClub = true;
            console.log(`Training '${training.Name}' gehört zum aktiven Club (Name-Match)`);
          } else {
            console.log(`Training '${training.Name}' gehört nicht zum aktiven Club:`, {
              trainingClubId: trainingClub.id,
              trainingClubDocumentId: trainingClub.documentId,
              trainingClubName: trainingClub.Name,
              activeClubId: authStore.activeClub.id,
              activeClubDocumentId: authStore.activeClub.documentId,
              activeClubName: authStore.activeClub.Name,
            });
          }
        }

        if (matchesActiveClub) {
          clubFilteredTrainings.push(training);
        }
      }

      console.log(`${clubFilteredTrainings.length} Trainings gefunden für Club '${authStore.activeClub.Name}'`);

      // Für UI-Ausgabe vorbereiten
      trainings.value = clubFilteredTrainings.map((training) => ({
        id: training.id,
        documentId: training.documentId,
        Date: training.Date,
        Name: training.Name,
        training_status: training.training_status,
        club: training.club,
        exercises: training.exercises || [],
      }));

      // Wenn keine Trainings für den Club gefunden wurden
      if (trainings.value.length === 0) {
        console.log(`Keine Trainings für den Club '${authStore.activeClub.Name}' gefunden`);
      } else {
        console.log(`${trainings.value.length} Trainings für den Club '${authStore.activeClub.Name}' für die UI vorbereitet`);
      }
    }
  } catch (error) {
    console.error("Fehler beim Laden der Trainings:", error);
    toast.add({
      severity: "error",
      summary: "Fehler",
      detail: "Trainings konnten nicht geladen werden",
      life: 3000,
    });
  }
};

const deleteTraining = async (documentId) => {
  try {
    console.log(`Lösche Training mit documentId: ${documentId}`);
    const response = await api.delete(`/trainings/${documentId}`);
    console.log("Löschen-Antwort:", response);

    // Erfolgreiche Löschung, auch wenn keine JSON-Antwort kommt
    trainings.value = trainings.value.filter((training) => training.documentId !== documentId);
    toast.add({
      severity: "success",
      summary: "Erfolg",
      detail: "Training erfolgreich gelöscht",
      life: 3000,
    });
  } catch (error) {
    // Prüfe, ob es sich um einen JSON-Parse-Fehler handelt
    if (error instanceof SyntaxError && error.message.includes("JSON")) {
      // Das Training wurde wahrscheinlich erfolgreich gelöscht, trotz leerer Antwort
      trainings.value = trainings.value.filter((training) => training.documentId !== documentId);
      toast.add({
        severity: "success",
        summary: "Erfolg",
        detail: "Training wurde gelöscht",
        life: 3000,
      });
    } else {
      console.error("Error deleting training:", error);
      toast.add({
        severity: "error",
        summary: "Fehler",
        detail: "Fehler beim Löschen des Trainings",
        life: 3000,
      });
    }
  }
};

const formatDate = (dateString) => {
  if (!dateString) return "-";
  return new Date(dateString).toLocaleDateString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const getStatusText = (status) => {
  switch (status) {
    case "completed":
      return "Abgeschlossen";
    case "in_progress":
      return "In Bearbeitung";
    case "draft":
      return "Entwurf";
    default:
      return "Nicht gesetzt";
  }
};

const navigateToCreate = () => {
  navigateTo("/trainings/create");
};

const navigateToDetails = (documentId) => {
  navigateTo(`/trainings/details/${documentId}`);
};

const openPlayerSelection = (training) => {
  selectedTrainingId.value = training.id;
  selectedDocumentId.value = training.documentId;
  showPlayerSelection.value = true;
};

const onTrainingStarted = (selectedPlayers) => {
  const documentId = selectedDocumentId.value;
  navigateTo(`/trainings/details/${documentId}`);
};

const useAsTemplate = (documentId) => {
  navigateTo(`/trainings/create?template=${documentId}`);
};

const confirmDelete = (training) => {
  confirm.require({
    message: "Möchten Sie dieses Training wirklich löschen?",
    header: "Löschen bestätigen",
    icon: "pi pi-exclamation-triangle",
    acceptLabel: "Ja, löschen",
    rejectLabel: "Abbrechen",
    accept: () => deleteTraining(training.documentId),
  });
};

const loadTraining = async (documentId) => {
  try {
    loading.value = true;
    console.log(`Lade Training-Details für documentId: ${documentId}`);

    const response = await api.get(
      `/trainings/${documentId}?populate[exercises][populate][0]=Steps&populate[exercises][populate][1]=Steps.Image&populate[exercises][populate][2]=categories&populate[exercises][populate][3]=focusareas&populate[players]=*`
    );
    console.log("Training Details Response:", response);

    if (response.data) {
      selectedTraining.value = {
        ...response.data,
        exercises: response.data.exercises || [],
        players: response.data.players || [],
      };
      console.log("Verarbeitete Training-Details:", selectedTraining.value);
    } else {
      throw new Error("Training nicht gefunden");
    }
  } catch (err) {
    console.error("Error loading training:", err);
    toast.add({
      severity: "error",
      summary: "Fehler",
      detail: "Training konnte nicht geladen werden. Bitte überprüfen Sie die Berechtigungen in Strapi.",
      life: 5000,
    });
  } finally {
    loading.value = false;
  }
};

const loadExercises = async () => {
  try {
    const response = await api.get("/exercises?populate=*");
    console.log("Exercises Response:", response);

    if (response.data) {
      exercises.value = response.data;
    }
  } catch (err) {
    console.error("Error loading exercises:", err);
    toast.add({
      severity: "error",
      summary: "Fehler",
      detail: "Übungen konnten nicht geladen werden",
      life: 3000,
    });
  }
};

const loadPlayers = async () => {
  try {
    const response = await api.get("/players?populate=*");
    console.log("Players Response:", response);

    if (response.data) {
      players.value = response.data;
    }
  } catch (err) {
    console.error("Error loading players:", err);
    toast.add({
      severity: "error",
      summary: "Fehler",
      detail: "Spieler konnten nicht geladen werden",
      life: 3000,
    });
  }
};

// Neue Hilfsfunktion für Status-Farben
const getStatusSeverity = (status) => {
  switch (status) {
    case "completed":
      return "success";
    case "in_progress":
      return "info";
    case "draft":
      return "warning";
    default:
      return "secondary";
  }
};

const recentTrainings = computed(() => {
  if (!trainings.value) return [];
  // Alle Trainings anzeigen, sortiert nach Datum
  return trainings.value.sort((a, b) => new Date(b.Date) - new Date(a.Date));
});

const navigateToArchive = () => {
  navigateTo("/trainings/archive");
};

onMounted(async () => {
  const authStore = useAuthStore();

  // Prüfen, ob ein aktiver Club gesetzt ist
  if (!authStore.activeClub) {
    console.warn("Kein aktiver Club gefunden. Versuche Clubs zu laden...");
    await authStore.loadUserClubs();
    if (!authStore.activeClub) {
      toast.add({
        severity: "warning",
        summary: "Kein Verein",
        detail: "Bitte wählen Sie einen Verein aus",
        life: 5000,
      });
      return;
    }
  }

  loadTrainings();
});
</script>

<style>
/* Keine individuellen Styles mehr nötig, da alles über globale Klassen gesteuert wird */
</style>
