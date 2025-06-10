<template>
  <nav class="surface-ground border-bottom-1 surface-border main-nav">
    <div class="container">
      <div class="nav-wrapper">
        <!-- Logo and Menu Toggle -->
        <div class="header-section">
          <NuxtLink :to="authStore.isPlayerOnly ? '/player-dashboard' : '/'" class="brand-link">
            <img src="/Logo.svg" alt="Brand Logo" class="brand-logo" />
          </NuxtLink>

          <!-- Menu Toggle Button (now always visible regardless of screen size) -->
          <Button icon="pi pi-bars" @click="isMenuOpen = !isMenuOpen" class="menu-toggle-button p-button-text p-button-rounded" style="color: var(--surface-900); background: var(--surface-0)" aria-label="Toggle menu" />
        </div>
      </div>
    </div>

    <!-- Mobile Menu Overlay -->
    <Sidebar v-model:visible="isMenuOpen" position="right" class="mobile-menu-sidebar">
      <div class="mobile-menu-content">
        <!-- Login Buttons für Gäste (oben) -->
        <div v-if="!authStore.isAuthenticated" class="login-buttons-top">
          <NuxtLink to="/player-login" class="w-full login-button-item">
            <Button icon="pi pi-user" label="Spieler Login" severity="info" class="w-full" @click="isMenuOpen = false" />
          </NuxtLink>
          <NuxtLink to="/login" class="w-full login-button-item">
            <Button icon="pi pi-cog" label="Trainer Login" severity="success" class="w-full" @click="isMenuOpen = false" />
          </NuxtLink>
        </div>

        <!-- Navigation Links -->
        <div class="nav-links">
          <div class="nav-menu">
              <NuxtLink v-for="item in menuItems" :key="item.to" :to="item.to" @click="isMenuOpen = false" class="nav-menu-link" :class="{ active: isActivePath(item.to) }">
                <i :class="item.icon"></i>
                <span>{{ item.label || "Dashboard" }}</span>
              </NuxtLink>
          </div>
        </div>

        <!-- Auth Buttons für eingeloggte Benutzer (unten) -->
        <div v-if="authStore.isAuthenticated" class="auth-buttons">
          <!-- Club Switcher (only for trainers/admins) -->
          <div v-if="!authStore.user?.player" class="club-section">
            <Dropdown v-model="selectedClub" :options="authStore.userClubs" optionLabel="Name" placeholder="Verein auswählen" class="club-dropdown w-full" />
          </div>

          <Button icon="pi pi-power-off" label="Abmelden" severity="danger" @click="handleLogout" class="w-full mb-md" />
        </div>
      </div>
    </Sidebar>
  </nav>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, watch } from "vue";
import { useRouter, useRoute } from "vue-router";
import { useAuthStore } from "~/stores/auth";
import Dropdown from "primevue/dropdown";
import Sidebar from "primevue/sidebar";

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const isMenuOpen = ref(false);
const isMobile = ref(false);
const selectedClub = ref<any>(null);

// Debug-Logging für Club-Tracking
const logClubState = () => {
  console.log("Club State:", {
    activeClub: authStore.activeClub,
    activeClubDocumentId: authStore.activeClubDocumentId,
    userClubs: authStore.userClubs,
    selectedClub: selectedClub.value,
  });
};

// Watch für Club-Änderungen
watch(
  () => authStore.activeClub,
  (newClub) => {
    console.log("activeClub changed:", newClub);
    if (newClub) {
      selectedClub.value = newClub;
      console.log("selectedClub set to:", selectedClub.value);
    }
    logClubState();
  },
  { immediate: true }
);

// Watch für Club-Auswahl
watch(selectedClub, (newClub) => {
  console.log("selectedClub changed:", newClub);
  if (newClub && newClub.documentId) {
    console.log("Setting active club to:", newClub.documentId);
    authStore.setActiveClub(newClub.documentId);
  }
  logClubState();
});

onMounted(async () => {
  if (!process.client) return;
  handleResize();
  window.addEventListener("resize", handleResize);

  if (authStore.isAuthenticated) {
    console.log("Loading user clubs...");
    await authStore.loadUserClubs();
    console.log("User clubs loaded:", authStore.userClubs);
    selectedClub.value = authStore.activeClub;
    console.log("selectedClub set to activeClub:", selectedClub.value);
    logClubState();
  }
});

const menuItems = computed(() => {
  const items = [];

  if (authStore.isAuthenticated) {
    // Check if user is a player
    const isPlayer = authStore.user && authStore.user.player;

    if (isPlayer) {
      // PLAYER MENU - Only show player-specific items
      items.push({
        label: "Dashboard",
        icon: "pi pi-home",
        to: "/player-dashboard",
      });
      items.push({
        label: "Meine Übungen verwalten",
        icon: "pi pi-cog",
        to: "/player-exercises",
      });
      items.push({
        label: "Übungen ansehen",
        icon: "pi pi-list",
        to: "/exercises",
      });
      items.push({
        label: "Meine Trainings",
        icon: "pi pi-calendar",
        to: "/player-trainings",
      });
    } else {
      // TRAINER/ADMIN MENU - Show full menu
      items.push({
        label: "",
        icon: "pi pi-home",
        to: "/",
      });

      // Basis-Menüpunkte für Trainer/Admin
      items.push({
        label: "Training",
        icon: "pi pi-calendar",
        to: "/trainings",
      });

      // Admin-spezifische Menüpunkte
      if (authStore.role === "Admin" || authStore.role === "admin" || authStore.role === "Authenticated") {
        items.push(
          {
            label: "Vereine",
            icon: "pi pi-building",
            to: "/clubs",
          },
          {
            label: "Spieler",
            icon: "pi pi-users",
            to: "/player",
          },
          {
            label: "Gegner",
            icon: "pi pi-user",
            to: "/opponent",
          }
        );
      }

      items.push({
        label: "MÜR",
        icon: "pi pi-list",
        to: "/methodische-reihen",
      });

      items.push({
        label: "Übungen",
        icon: "pi pi-list",
        to: "/exercises",
      });

      // Admin/Trainer specific items
      if (authStore.role === "Admin" || authStore.role === "admin" || authStore.role === "Authenticated") {
        items.push({
          label: "Benutzer bestätigen",
          icon: "pi pi-user-check",
          to: "/admin/pending-users",
        });
      }

      // API Tester nur für Admin/Entwickler
      items.push({
        label: "API-Test",
        icon: "pi pi-server",
        to: "/tests/api-tester",
      });
    }
  }

  return items;
});

const isActivePath = (path: string) => {
  return route.path === path;
};

const handleResize = () => {
  if (!process.client) return;
  isMobile.value = window.innerWidth < 768;
  if (!isMobile.value) isMenuOpen.value = false;
};

const handleLogout = async () => {
  await authStore.logout();
};

onUnmounted(() => {
  if (!process.client) return;
  window.removeEventListener("resize", handleResize);
});
</script>

<style scoped>
nav {
  background: var(--surface-900);
  position: sticky;
  top: 0;
  z-index: 1000;
  border-bottom: 1px solid var(--surface-800) !important;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 1rem;
}

.nav-wrapper {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 0;
}

.brand-section {
  flex-shrink: 0;
  margin-right: 2rem;
}

.brand-link {
  display: flex;
  align-items: center;
  text-decoration: none;
}

.brand-logo {
  height: 40px;
  width: auto;
}

.nav-links {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.auth-buttons {
  margin-left: 1rem;
}

.club-switcher {
  margin-left: auto;
}

:deep(.club-dropdown) {
  min-width: 200px;
  background: var(--surface-800);
  border-color: var(--surface-400);
  color: var(--surface-0);
}

:deep(.club-dropdown .p-dropdown-label) {
  color: var(--surface-0);
}

:deep(.club-dropdown .p-dropdown-trigger) {
  color: var(--surface-0);
}

:deep(.club-dropdown:hover) {
  border-color: var(--surface-200);
}

:deep(.club-dropdown-panel) {
  background: var(--surface-800);
}

:deep(.club-dropdown-item) {
  color: var(--surface-0);
  padding: 0.5rem 1rem;
}

:deep(.club-dropdown-item:hover) {
  background: var(--surface-700);
}

:deep(.club-dropdown-item.p-highlight) {
  background: var(--surface-600);
  color: var(--surface-0);
}

:deep(.nav-button) {
  border-radius: 4px;
  padding: 0.5rem 1rem;
  transition: all 0.2s ease;
}

:deep(.nav-button:hover) {
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
}

.logout-button {
  background: var(--red-600) !important;
  border-color: var(--red-700) !important;
}

.logout-button:hover {
  background: var(--red-500) !important;
  border-color: var(--red-600) !important;
}

.login-button {
  background: var(--green-600) !important;
  border-color: var(--green-700) !important;
}

.login-button:hover {
  background: var(--green-500) !important;
  border-color: var(--green-600) !important;
}

.main-nav {
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

/* Desktop Header Styles */
.header-section {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

.nav-links-desktop {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

/* Mobile Menu Toggle */
.menu-toggle-button {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-color);
  background: transparent;
  border: none;
}

.menu-toggle-button:hover {
  background: var(--surface-800);
}

/* Mobile Club Switcher */
.club-switcher-mobile {
  width: 100%;
  padding: 0.5rem 0;
}

/* Mobile Menu Sidebar */
:deep(.mobile-menu-sidebar) {
  width: 80vw;
  max-width: 300px;
  background: var(--surface-900);
}

.mobile-menu-content {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 1rem;
}


/* Sidebar Sections */
.sidebar-section {
  margin-bottom: 2rem;
}

.club-section {
  margin-bottom: 1rem;
}


/* Navigation Menu */
.nav-menu {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  flex: 1;
  overflow-y: auto;
}

.nav-menu-link {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  border-radius: var(--border-radius);
  color: var(--text-color);
  text-decoration: none;
  transition: background-color 0.2s;
}

.nav-menu-link:hover {
  background: var(--surface-700);
  color: var(--surface-50);
}

.nav-menu-link.active {
  background: var(--primary-color);
  color: var(--primary-text-color);
}

.nav-menu-link i {
  font-size: 1.25rem;
  width: 24px;
  text-align: center;
}

/* Login Buttons Top */
.login-buttons-top {
  padding-bottom: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.login-button-item {
  display: block;
}

/* Auth Buttons */
.auth-buttons {
  margin-top: auto;
  padding-top: 1rem;
  border-top: 1px solid var(--surface-700);
}
</style>
