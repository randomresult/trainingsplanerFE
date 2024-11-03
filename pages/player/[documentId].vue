<template>
  <div v-if="player" class="p-4">
    <h1 class="text-2xl font-bold mb-4">{{ player.firstname }} {{ player.Name }}</h1>

    <div class="player-details bg-white shadow rounded p-4">
      <!-- Basic Player Info -->
      <div class="grid grid-cols-2 gap-4 mb-6">
        <div class="space-y-2">
          <div><strong>Name:</strong> {{ player.firstname }} {{ player.Name }}</div>
          <div><strong>QTTR:</strong> {{ player.QTTR || '-' }}</div>
          <div><strong>Geburtsdatum:</strong> {{ formatDate(player.dateofbirth) }}</div>
        </div>
        <div class="space-y-2">
          <div><strong>Level:</strong> {{ player.playerlevel?.Name || '-' }}</div>
          <div><strong>Teams:</strong> {{ player.teams?.map(team => team.Name).join(', ') || '-' }}</div>
          <div><strong>Trainingsgruppen:</strong> {{ player.traininggroups?.map(group => group.Name).join(', ') || '-' }}</div>
        </div>
      </div>

      <!-- Accordion Sections -->
      <Accordion :multiple="true" class="mt-6">
        <!-- Playerlog Section -->
        <AccordionTab v-for="(log, index) in sortedPlayerlog"
                      :key="`log-${index}`"
                      :header="formatLogHeader(log)">
          <div class="p-2">
            <div class="text-sm text-gray-600 mb-2">{{ formatDate(log.Date) }}</div>

            <!-- Trainingslager spezifische Infos -->
            <div v-if="log.__component === 'playerlog.trainingscamp'" class="mt-2">
              <div><strong>Dauer:</strong> {{ log.Days }} Tage</div>
            </div>

            <!-- Wettkampf spezifische Infos -->
            <div v-if="log.__component === 'playerlog.competition' && log.Note"
                 class="mt-2 prose prose-sm"
                 v-html="log.Note">
            </div>
          </div>
        </AccordionTab>

        <!-- Material Section -->
        <AccordionTab v-if="player.Material?.length"
                      header="Spielmaterial">
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card v-for="(material, index) in player.Material"
                  :key="`material-${index}`"
                  class="shadow-sm">
              <template #title>
                Schläger {{ index + 1 }}
              </template>
              <template #content>
                <!-- Holz -->
                <div class="mb-3">
                  <div class="font-medium text-gray-700">Holz</div>
                  <div class="ml-4 text-sm">
                    {{ material.Racket }}
                  </div>
                </div>

                <!-- Beläge -->
                <div class="mb-3">
                  <div class="font-medium text-gray-700">Beläge</div>
                  <div class="ml-4 space-y-2 text-sm">
                    <div>
                      <strong>VH:</strong> {{ material.Rubberfront }}
                    </div>
                    <div>
                      <strong>RH:</strong> {{ material.Rubberback }}
                    </div>
                  </div>
                </div>
              </template>
            </Card>
          </div>
        </AccordionTab>
      </Accordion>

      <NuxtLink to="/listplayer"
                class="mt-6 inline-block bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition-colors">
        Zurück zur Liste
      </NuxtLink>
    </div>
  </div>
  <div v-else class="text-center p-4">
    <p>Lade Spielerdaten...</p>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useRoute } from 'vue-router';
import Accordion from 'primevue/accordion';
import AccordionTab from 'primevue/accordiontab';
import Card from 'primevue/card';

const route = useRoute();
const player = ref(null);

// Sortiert die Playerlog-Einträge nach Datum (neueste zuerst)
const sortedPlayerlog = computed(() => {
  if (!player.value?.Playerlog) return [];
  return [...player.value.Playerlog].sort((a, b) => new Date(b.Date) - new Date(a.Date));
});

const formatLogHeader = (log) => {
  const type = log.__component === 'playerlog.trainingscamp' ? 'Trainingslager' : 'Wettkampf';
  return `${type}: ${log.Name}`;
};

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
  } catch (error) {
    console.error('Fehler beim Laden der Spielerdaten:', error);
  }
};

// Initial data fetch
fetchPlayer();
</script>

<style scoped>
.player-details {
  max-width: 1200px;
  margin: 0 auto;
}

.prose :deep(p) {
  margin-bottom: 0.5rem;
}

/* PrimeVue Accordion Anpassungen */
:deep(.p-accordion-header-link) {
  padding: 1rem !important;
  font-weight: 600 !important;
}

:deep(.p-accordion-content) {
  padding: 1.25rem !important;
}

/* Card Anpassungen */
:deep(.p-card) {
  height: 100%;
}

:deep(.p-card-content) {
  padding-top: 0;
}

:deep(.p-card-title) {
  font-size: 1.25rem !important;
  font-weight: 600 !important;
}
</style>