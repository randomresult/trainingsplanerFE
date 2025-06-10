<template>
  <nav class="main-navigation">
    <div class="nav-left">
      <!-- PLAYER ONLY Navigation -->
      <div v-if="isPlayerUser" class="player-nav">
        <NuxtLink to="/player-dashboard" class="nav-item">
          <i class="pi pi-home"></i>
          Dashboard
        </NuxtLink>
        <NuxtLink to="/exercises" class="nav-item">Meine Übungen</NuxtLink>
      </div>

      <!-- TRAINER Navigation -->
      <div v-else-if="authStore.isAuthenticated" class="trainer-nav">
        <NuxtLink to="/" class="nav-item">
          <i class="pi pi-home"></i>
          Home
        </NuxtLink>
        <NuxtLink to="/trainings" class="nav-item">Trainings</NuxtLink>
        <NuxtLink to="/player" class="nav-item">Spieler</NuxtLink>
        <NuxtLink to="/opponents" class="nav-item">Gegner</NuxtLink>
        <NuxtLink to="/mur" class="nav-item">MÜR</NuxtLink>
        <NuxtLink to="/exercises" class="nav-item">Übungen</NuxtLink>
        
        <!-- Admin/Trainer only links -->
        <div v-if="authStore.isAdmin || authStore.isTrainer" class="admin-section">
          <NuxtLink to="/admin/pending-users" class="nav-item admin-nav-item">
            <i class="pi pi-users"></i>
            <span class="nav-text">Benutzer bestätigen</span>
            <Badge v-if="pendingUsersCount > 0" :value="pendingUsersCount" severity="warning" class="pending-badge"></Badge>
          </NuxtLink>
        </div>
      </div>

      <!-- GUEST Navigation -->
      <div v-else class="guest-nav">
        <NuxtLink to="/" class="nav-item">
          <i class="pi pi-home"></i>
          Home
        </NuxtLink>
      </div>
    </div>

    <div class="nav-right">
      <!-- Club Switcher (Trainers/Admins only) -->
      <div v-if="authStore.isAuthenticated && !authStore.isPlayerOnly" class="club-switcher">
        <Dropdown v-model="selectedClub" :options="authStore.userClubs" optionLabel="Name" placeholder="Verein auswählen" class="club-dropdown" @change="switchClub" />
      </div>

      <!-- Player Info -->
      <div v-if="authStore.isPlayerOnly" class="player-info">
        <span class="player-name">{{ authStore.user?.player?.firstname }} {{ authStore.user?.player?.Name }}</span>
      </div>

      <!-- User Menu -->
      <div v-if="authStore.isAuthenticated" class="user-menu">
        <Button @click="logout" class="p-button-text" :title="authStore.isPlayerOnly ? 'Abmelden' : 'Logout'">
          <i class="pi pi-sign-out"></i>
        </Button>
      </div>

      <!-- Login Links for guests -->
      <div v-else class="login-links">
        <NuxtLink to="/player-login" class="nav-item player-login-link">
          <i class="pi pi-user"></i>
          Spieler Login
        </NuxtLink>
        <NuxtLink to="/login" class="nav-item admin-login-link">
          <i class="pi pi-cog"></i>
          Trainer Login
        </NuxtLink>
      </div>
    </div>
  </nav>
</template>

<script setup>
import { ref, computed, onMounted, watch } from "vue";
import { useAuthStore } from "~/stores/auth";
import Dropdown from "primevue/dropdown";
import Button from "primevue/button";
import Badge from "primevue/badge";

const authStore = useAuthStore();
const selectedClub = ref(null);
const pendingUsersCount = ref(0);

// Simple computed to check if user is a player
const isPlayerUser = computed(() => {
  return authStore.isAuthenticated && authStore.user && authStore.user.player;
});

onMounted(async () => {
  if (authStore.isAuthenticated) {
    console.log("Navigation: Loading user clubs...");
    await authStore.loadUserClubs();
    console.log("Navigation: User clubs loaded:", authStore.userClubs);
    selectedClub.value = authStore.activeClub;
    console.log("Navigation: Selected club set to:", selectedClub.value);
    
    // Load pending users count for trainers/admins
    if (authStore.isAdmin || authStore.isTrainer) {
      await loadPendingUsersCount();
    }
  }

  // Debug navigation state
  console.log("=== NAVIGATION DEBUG ===");
  console.log("authStore.isAuthenticated:", authStore.isAuthenticated);
  console.log("authStore.user:", authStore.user);
  console.log("authStore.user?.player:", authStore.user?.player);
  console.log("isPlayerUser:", isPlayerUser.value);
  console.log("========================");
});

const loadPendingUsersCount = async () => {
  try {
    const response = await $fetch("https://trainingsplaner-strapi.onrender.com/api/users?filters[confirmed][$eq]=false", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${authStore.token}`,
        "Content-Type": "application/json",
      },
    });
    
    if (response) {
      pendingUsersCount.value = response.length;
    }
  } catch (error) {
    console.error('Error loading pending users count:', error);
  }
};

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
  background-color: var(--surface-200);
  color: var(--text-color);
}

.nav-item.router-link-active {
  background-color: var(--primary-color);
  color: white;
}

.nav-item.router-link-active:hover {
  background-color: var(--primary-600);
  color: white;
}

.club-switcher {
  display: flex;
  align-items: center;
  position: relative;
}

.club-dropdown {
  min-width: 200px;
}

.player-info {
  display: flex;
  align-items: center;
  padding: 0.5rem 1rem;
  background: var(--primary-50);
  border-radius: var(--border-radius);
  border: 1px solid var(--primary-200);
}

.player-name {
  color: var(--primary-color);
  font-weight: 600;
  font-size: 0.9rem;
}

.login-links {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.player-login-link {
  background: var(--primary-color) !important;
  color: white !important;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem !important;
  border-radius: var(--border-radius);
  font-weight: 500;
}

.player-login-link:hover {
  background: var(--primary-600) !important;
}

.admin-login-link {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--text-color-secondary) !important;
  border: 1px solid var(--surface-border);
  padding: 0.5rem 1rem !important;
  border-radius: var(--border-radius);
}

.admin-login-link:hover {
  background: var(--surface-hover) !important;
  color: var(--text-color) !important;
}

.user-menu {
  display: flex;
  align-items: center;
}

.admin-section {
  display: flex;
  align-items: center;
  margin-left: 1rem;
  padding-left: 1rem;
  border-left: 1px solid var(--surface-border);
}

.admin-nav-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  position: relative;
  background: var(--surface-100) !important;
  border: 1px solid var(--surface-border);
  border-radius: var(--border-radius);
  font-weight: 500;
}

.admin-nav-item:hover {
  background: var(--surface-200) !important;
}

.admin-nav-item.router-link-active {
  background: var(--primary-color) !important;
  border-color: var(--primary-color);
}

.nav-text {
  font-size: 0.9rem;
}

.pending-badge {
  position: absolute;
  top: -8px;
  right: -8px;
  z-index: 1;
}
</style>
