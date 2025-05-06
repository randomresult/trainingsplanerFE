<template>
  <nav class="main-navigation">
    <div class="nav-left">
      <NuxtLink to="/" class="nav-item">
        <i class="pi pi-home"></i>
      </NuxtLink>
      <NuxtLink v-if="authStore.isAuthenticated" to="/training" class="nav-item">Training</NuxtLink>
      <NuxtLink v-if="authStore.isAuthenticated" to="/players" class="nav-item">Spieler</NuxtLink>
      <NuxtLink v-if="authStore.isAuthenticated" to="/opponents" class="nav-item">Gegner</NuxtLink>
      <NuxtLink v-if="authStore.isAuthenticated" to="/mur" class="nav-item">MÜR</NuxtLink>
      <NuxtLink v-if="authStore.isAuthenticated" to="/exercises" class="nav-item">Übungen</NuxtLink>
    </div>

    <div class="nav-right">
      <!-- Club Switcher -->
      <div v-if="authStore.isAuthenticated" class="club-switcher">
        <Dropdown v-model="selectedClub" :options="authStore.userClubs" optionLabel="Name" placeholder="Verein auswählen" class="club-dropdown" @change="switchClub" />
      </div>

      <!-- User Menu -->
      <div v-if="authStore.isAuthenticated" class="user-menu">
        <Button @click="logout" class="p-button-text">
          <i class="pi pi-sign-out"></i>
        </Button>
      </div>
    </div>
  </nav>
</template>

<script setup>
import { ref, onMounted, watch } from "vue";
import { useAuthStore } from "~/stores/auth";
import Dropdown from "primevue/dropdown";
import Button from "primevue/button";

const authStore = useAuthStore();
const selectedClub = ref(null);

onMounted(async () => {
  if (authStore.isAuthenticated) {
    console.log("Navigation: Loading user clubs...");
    await authStore.loadUserClubs();
    console.log("Navigation: User clubs loaded:", authStore.userClubs);
    selectedClub.value = authStore.activeClub;
    console.log("Navigation: Selected club set to:", selectedClub.value);
  }
});

// Watch für Club-Änderungen
watch(
  () => authStore.activeClub,
  (newClub) => {
    console.log("Navigation: Active club changed:", newClub);
    if (newClub) {
      selectedClub.value = newClub;
    }
  }
);

const switchClub = (event) => {
  console.log("Navigation: Switching to club:", event.value);
  authStore.setActiveClub(event.value.documentId);
};

const logout = () => {
  authStore.logout();
};
</script>

<style scoped>
.main-navigation {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem 1rem;
  background-color: var(--surface-0);
  border-bottom: 1px solid var(--surface-200);
}

.nav-left {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.nav-right {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.nav-item {
  text-decoration: none;
  color: var(--text-color);
  padding: 0.5rem;
  border-radius: 4px;
}

.nav-item:hover {
  background-color: var(--surface-100);
}

.club-switcher {
  display: flex;
  align-items: center;
  position: relative;
}

.club-dropdown {
  min-width: 200px;
}

.user-menu {
  display: flex;
  align-items: center;
}
</style>
