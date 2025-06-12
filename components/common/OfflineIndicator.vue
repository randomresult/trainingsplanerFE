<template>
  <div class="offline-indicator" :class="{ 'offline': !isOnline, 'syncing': isSyncing }">
    <div class="status-content">
      <i :class="statusIcon" class="status-icon"></i>
      <span class="status-text">{{ statusText }}</span>
      <div v-if="syncQueue.length > 0" class="sync-count" @click="forceSyncNow">
        {{ syncQueue.length }}
      </div>
      <Button 
        v-if="isOnline && syncQueue.length > 0 && !isSyncing" 
        icon="pi pi-refresh" 
        class="p-button-sm p-button-text sync-button"
        @click="forceSyncNow"
        title="Jetzt synchronisieren"
      />
    </div>
    
    <transition name="fade">
      <div v-if="showSyncMessage" class="sync-message">
        <i class="pi pi-check-circle"></i>
        <span>Daten synchronisiert</span>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { useOfflineStore } from '~/stores/offline'

const offlineStore = useOfflineStore()

const { isOnline, isSyncing, syncQueue } = storeToRefs(offlineStore)

const showSyncMessage = ref(false)
const syncMessageTimer = ref(null)

const forceSyncNow = async () => {
  if (isOnline.value && syncQueue.value.length > 0) {
    console.log('🔄 Manual sync requested from UI')
    await offlineStore.forceSyncIfOnline()
  }
}

const statusIcon = computed(() => {
  if (!isOnline.value) return 'pi pi-wifi-slash'
  if (isSyncing.value) return 'pi pi-sync'
  if (syncQueue.value.length > 0) return 'pi pi-clock'
  return 'pi pi-wifi'
})

const statusText = computed(() => {
  if (!isOnline.value) return 'Offline'
  if (isSyncing.value) return 'Synchronisiert...'
  if (syncQueue.value.length > 0) return 'Warteschlange'
  return 'Online'
})

// Watch for successful sync completion
watch([isSyncing, syncQueue], ([newIsSyncing, newSyncQueue], [oldIsSyncing, oldSyncQueue]) => {
  // If sync just finished and queue got smaller
  if (oldIsSyncing && !newIsSyncing && oldSyncQueue.length > newSyncQueue.length) {
    showSyncMessage.value = true
    
    if (syncMessageTimer.value) {
      clearTimeout(syncMessageTimer.value)
    }
    
    syncMessageTimer.value = setTimeout(() => {
      showSyncMessage.value = false
    }, 3000)
  }
})

onUnmounted(() => {
  if (syncMessageTimer.value) {
    clearTimeout(syncMessageTimer.value)
  }
})
</script>

<style scoped>
.offline-indicator {
  position: fixed;
  top: 1rem;
  right: 1rem;
  z-index: 1000;
  background: var(--surface-card);
  border: 1px solid var(--surface-border);
  border-radius: 0.5rem;
  padding: 0.5rem 1rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
}

.offline-indicator.offline {
  background: #fee2e2;
  border-color: #fca5a5;
  color: #dc2626;
}

.offline-indicator.syncing {
  background: #fef3c7;
  border-color: #fcd34d;
  color: #d97706;
}

.status-content {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  font-weight: 500;
}

.status-icon {
  font-size: 1rem;
}

.offline-indicator.syncing .status-icon {
  animation: spin 1s linear infinite;
}

.sync-count {
  background: var(--primary-color);
  color: white;
  border-radius: 50%;
  width: 1.5rem;
  height: 1.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  font-weight: bold;
}

.sync-message {
  position: absolute;
  top: 100%;
  right: 0;
  margin-top: 0.5rem;
  background: #dcfce7;
  border: 1px solid #86efac;
  color: #166534;
  padding: 0.5rem 1rem;
  border-radius: 0.375rem;
  font-size: 0.875rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  white-space: nowrap;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

@media (max-width: 768px) {
  .offline-indicator {
    top: 0.5rem;
    right: 0.5rem;
    padding: 0.25rem 0.5rem;
  }
  
  .status-content {
    font-size: 0.75rem;
  }
  
  .status-text {
    display: none;
  }
}
</style>