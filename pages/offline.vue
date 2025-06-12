<template>
  <div class="offline-page">
    <div class="offline-content">
      <i class="pi pi-wifi-slash offline-icon"></i>
      <h1>Offline Modus</h1>
      <p>Sie sind derzeit offline. Ihre lokalen Daten sind weiterhin verfügbar.</p>
      <div class="offline-actions">
        <Button label="Zu den Übungen" @click="$router.push('/exercises')" class="p-button-outlined" />
        <Button label="Zu den Trainings" @click="$router.push('/trainings')" class="p-button-outlined" />
        <Button label="Zu den Spielern" @click="$router.push('/players')" class="p-button-outlined" />
      </div>
      <div class="sync-status" v-if="isOnline">
        <i class="pi pi-sync"></i>
        <span>Synchronisierung läuft...</span>
      </div>
    </div>
  </div>
</template>

<script setup>
const isOnline = ref(navigator.onLine)

onMounted(() => {
  window.addEventListener('online', () => {
    isOnline.value = true
    setTimeout(() => {
      navigateTo('/')
    }, 2000)
  })
  
  window.addEventListener('offline', () => {
    isOnline.value = false
  })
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