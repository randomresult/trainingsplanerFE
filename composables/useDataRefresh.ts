export const useDataRefresh = () => {
  const refreshTrigger = ref(0)

  const triggerRefresh = () => {
    refreshTrigger.value++
    console.log('🔄 Data refresh triggered:', refreshTrigger.value)
  }

  const watchRefresh = (callback: () => void) => {
    watch(refreshTrigger, callback, { immediate: false })
  }

  return {
    refreshTrigger: readonly(refreshTrigger),
    triggerRefresh,
    watchRefresh
  }
}