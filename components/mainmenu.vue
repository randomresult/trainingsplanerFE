<template>
  <nav class="surface-ground border-bottom-1 surface-border">
    <div class="container">
      <div class="nav-wrapper">
        <!-- Logo/Brand area -->
        <div class="brand-section">
          <NuxtLink to="/" class="brand-link">
            <img src="/Logo.svg" alt="Brand Logo" class="brand-logo" />
          </NuxtLink>
        </div>

        <!-- Mobile Menu Button -->
        <Button
          class="menu-toggle p-button-text"
          @click="isMenuOpen = !isMenuOpen"
          v-show="isMobile"
        >
          <i class="pi" :class="isMenuOpen ? 'pi-times' : 'pi-bars'"></i>
        </Button>

        <!-- Navigation Links -->
        <div class="nav-links" :class="{ 'nav-open': isMenuOpen || !isMobile }">
          <NuxtLink
            v-for="item in menuItems"
            :key="item.path"
            :to="item.path"
            @click="isMenuOpen = false"
          >
            <Button
              :label="item.label"
              :icon="item.icon"
              :class="[
                'nav-button',
                {
                  'p-button-primary': isActivePath(item.path),
                  'p-button-outlined': !isActivePath(item.path)
                }
              ]"
            />
          </NuxtLink>
          
          <!-- Logout Button -->
          <Button
            icon="pi pi-power-off"
            label="Abmelden"
            severity="danger"
            @click="handleLogout"
            text
            class="nav-button"
          />
        </div>
      </div>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '~/stores/auth'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const isMenuOpen = ref(false)
const isMobile = ref(false)

const menuItems = [
  {
    label: 'Dashboard',
    icon: 'pi pi-home',
    path: '/'
  },
  {
    label: 'Spieler',
    icon: 'pi pi-user',
    path: '/player'
  },
  {
    label: 'Gegner',
    icon: 'pi pi-users',
    path: '/opponent'
  },
  {
    label: 'Trainings',
    icon: 'pi pi-table',
    path: '/trainings'
  },
  {
    label: 'Übungen',
    icon: 'pi pi-list',
    path: '/exercises'
  },
  {
    label: 'Match-Analyse',
    icon: 'pi pi-chart-bar',
    path: '/match-analysis'
  }
]

const isActivePath = (path: string) => {
  return route.path === path
}

const handleResize = () => {
  isMobile.value = window.innerWidth < 768
  if (!isMobile.value) isMenuOpen.value = false
}

const handleLogout = async () => {
  authStore.clearAuth()
  router.push('/login')
}

onMounted(() => {
  handleResize()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
})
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
  position: relative;
}

.brand-section {
  color: var(--primary-color);
  display: flex;
  align-items: center;
}

.brand-link {
  display: flex;
  align-items: center;
  text-decoration: none;
  color: inherit;
}

.brand-logo {
  height: 40px;
  width: auto;
  display: block;
}

.nav-links {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

:deep(a) {
  text-decoration: none;
}

:deep(.nav-button) {
  border-radius: 4px;
  padding: 0.5rem 1rem;
  transition: all 0.2s ease;
  min-width: 120px;
}

:deep(.nav-button:hover) {
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(0,0,0,0.2);
}

:deep(.menu-toggle) {
  display: none;
  font-size: 1.5rem;
  padding: 0.5rem;
}

:deep(.menu-toggle .pi) {
  margin: 0;
}

/* Mobile Styles */
@media (max-width: 768px) {
  .container {
    padding: 0 1.5rem;
  }

  .nav-wrapper {
    flex-wrap: wrap;
    padding: 1rem 0;
  }

  .brand-logo {
    height: 32px;
  }

  :deep(.menu-toggle) {
    display: flex;
    align-items: center;
    padding: 0.75rem;
    margin-right: -0.75rem;
  }

  .nav-links {
    display: none;
    width: 100%;
    flex-direction: column;
    padding: 1.5rem 0 0.5rem;
    gap: 0.75rem;
    background: var(--surface-card);
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    z-index: 1000;
  }

  .nav-links.nav-open {
    display: flex;
  }

  :deep(.nav-button) {
    width: 100%;
    justify-content: flex-start;
    padding: 0.75rem 1rem;
  }

  .brand-section {
    flex: 1;
    padding: 0.5rem 0;
  }
}

/* Dark theme specific adjustments */
:deep(.p-button-outlined:not(:hover)) {
  background: transparent;
  border-color: var(--primary-400);
  color: var(--primary-400);
}

:deep(.p-button-outlined:hover) {
  background: var(--primary-600);
  border-color: var(--primary-400);
  color: var(--surface-0);
}

:deep(.p-button-primary) {
  background: var(--primary-600);
  border-color: var(--primary-700);
}

:deep(.p-button-primary:hover) {
  background: var(--primary-500);
  border-color: var(--primary-600);
}
</style>