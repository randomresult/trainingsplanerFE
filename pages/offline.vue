<template>
  <div class="offline-page">
    <div class="offline-content">
      <i class="pi pi-wifi-slash offline-icon"></i>
      <h1>Offline Modus</h1>
      <p>Du bist derzeit offline. Deine lokalen Daten sind weiterhin verfügbar.</p>
      <div class="offline-actions">
        <NuxtLink to="/player-dashboard">
          <Button label="Zum Dashboard" class="p-button-outlined" />
        </NuxtLink>
        <NuxtLink to="/player-exercises">
          <Button label="Zu den Übungen" class="p-button-outlined" />
        </NuxtLink>
        <NuxtLink to="/player-trainings">
          <Button label="Zu den Trainings" class="p-button-outlined" />
        </NuxtLink>
      </div>
      <div class="connection-test">
        <Button 
          label="Verbindung testen" 
          icon="pi pi-refresh"
          @click="testConnection" 
          :loading="testing"
          class="p-button-secondary"
        />
      </div>
      <div class="sync-status" v-if="isOnline">
        <i class="pi pi-check-circle"></i>
        <span>Verbindung wiederhergestellt!</span>
      </div>
    </div>
  </div>
</template>

<script setup>
const isOnline = ref(false)
const testing = ref(false)

const testConnection = async () => {
  testing.value = true
  try {
    const response = await fetch('/?_t=' + Date.now(), { 
      method: 'HEAD',
      cache: 'no-cache'
    })
    if (response.ok) {
      isOnline.value = true
      setTimeout(() => {
        navigateTo('/')
      }, 1500)
    }
  } catch (error) {
    console.log('Still offline')
  } finally {
    testing.value = false
  }
}

const updateOnlineStatus = () => {
  const online = navigator.onLine
  if (online !== isOnline.value) {
    isOnline.value = online
    if (online) {
      setTimeout(() => {
        navigateTo('/')
      }, 1500)
    }
  }
}

onMounted(() => {
  updateOnlineStatus()
  
  window.addEventListener('online', updateOnlineStatus)
  window.addEventListener('offline', updateOnlineStatus)
})

onUnmounted(() => {
  window.removeEventListener('online', updateOnlineStatus)
  window.removeEventListener('offline', updateOnlineStatus)
})
</script>

<style scoped>
.offline-page {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.offline-content {
  text-align: center;
  padding: 2rem;
  max-width: 400px;
}

.offline-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
  opacity: 0.8;
}

h1 {
  margin-bottom: 1rem;
  font-size: 2rem;
}

p {
  margin-bottom: 2rem;
  opacity: 0.9;
}

.offline-actions {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin-bottom: 2rem;
}

.connection-test {
  margin-bottom: 1rem;
}

.sync-status {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  justify-content: center;
  color: #4ade80;
}

.sync-status i {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
</style>