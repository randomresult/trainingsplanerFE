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

        <!-- Navigation Links -->
        <div class="nav-links">
          <NuxtLink
            v-for="item in menuItems"
            :key="item.to"
            :to="item.to"
          >
            <Button
              :label="item.label"
              :icon="item.icon"
              :class="[
                'nav-button',
                {
                  'p-button-primary': isActivePath(item.to),
                  'p-button-outlined': !isActivePath(item.to)
                }
              ]"
            />
          </NuxtLink>
          
          <!-- Auth Buttons -->
          <div class="auth-buttons">
            <Button
              v-if="authStore.isAuthenticated"
              icon="pi pi-power-off"
              label="Abmelden"
              severity="danger"
              @click="handleLogout"
              class="nav-button logout-button"
            />
            <NuxtLink v-else to="/login">
              <Button
                icon="pi pi-sign-in"
                label="Anmelden"
                severity="success"
                class="nav-button login-button"
              />
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '~/stores/auth'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const isMenuOpen = ref(false)
const isMobile = ref(false)

const menuItems = computed(() => {
  const items = []

  // Dashboard für alle authentifizierten Benutzer
  if (authStore.isAuthenticated) {
    items.push({
      label: '',
      icon: 'pi pi-home',
      to: '/'
    })

    // Basis-Menüpunkte für alle authentifizierten Benutzer
    items.push(
      {
        label: 'Training',
        icon: 'pi pi-calendar',
        to: '/trainings'
      }
    )

    // Admin-spezifische Menüpunkte
    if (authStore.role === 'Admin' || authStore.role === 'admin' || authStore.role === 'Authenticated') {
      items.push(
        {
          label: 'Vereine',
          icon: 'pi pi-building',
          to: '/clubs'
        },
        {
          label: 'Spieler',
          icon: 'pi pi-users',
          to: '/player'
        },
        {
          label: 'Gegner',
          icon: 'pi pi-user',
          to: '/opponent'
        }
      )
    }

    items.push(
      {
        label: 'MÜR',
        icon: 'pi pi-list',
        to: '/methodische-reihen'
      }
    )

    if (authStore.role === 'Admin' || authStore.role === 'admin' || authStore.role === 'Authenticated') {
      items.push(
        {
          label: 'Übungen',
          icon: 'pi pi-list',
          to: '/exercises'
        },
        {
          label: 'Analyse',
          icon: 'pi pi-chart-line',
          to: '/match-analysis'
        }
      )
    }
  }

  return items
})

const isActivePath = (path: string) => {
  return route.path === path
}

const handleResize = () => {
  if (!process.client) return
  isMobile.value = window.innerWidth < 768
  if (!isMobile.value) isMenuOpen.value = false
}

const handleLogout = async () => {
  await authStore.logout()
  router.push('/login')
}

onMounted(() => {
  if (!process.client) return
  handleResize()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  if (!process.client) return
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
  margin-left: auto;
}

:deep(.nav-button) {
  border-radius: 4px;
  padding: 0.5rem 1rem;
  transition: all 0.2s ease;
}

:deep(.nav-button:hover) {
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(0,0,0,0.2);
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

/* Mobile Styles */
@media (max-width: 768px) {
  .nav-wrapper {
    flex-direction: column;
    align-items: stretch;
    gap: 1rem;
  }

  .nav-links {
    flex-direction: column;
  }

  .auth-buttons {
    margin-left: 0;
    margin-top: 1rem;
  }

  :deep(.nav-button) {
    width: 100%;
    justify-content: flex-start;
  }
}
</style>