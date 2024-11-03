<template>
  <nav class="surface-ground p-3 border-bottom-1 surface-border">
    <div class="flex gap-2">
      <NuxtLink to="/">
        <Button label="Home"
                :class="{ 'p-button-primary': $route.path === '/',
                         'p-button-outlined p-button-primary': $route.path !== '/' }" />
      </NuxtLink>
      <NuxtLink to="/listtraining">
        <Button label="List Trainings"
                :class="{ 'p-button-primary': $route.path === '/listtraining',
                         'p-button-outlined p-button-primary': $route.path !== '/listtraining' }" />
      </NuxtLink>
      <NuxtLink to="/listplayer">
        <Button label="List Player"
                :class="{ 'p-button-primary': $route.path === '/listplayer',
                         'p-button-outlined p-button-primary': $route.path !== '/listplayer' }" />
      </NuxtLink>
      <NuxtLink to="/trainings/">
        <Button label="Training"
                :class="{ 'p-button-primary': $route.path === 'trainings/',
                         'p-button-outlined p-button-primary': $route.path !== '/trainings/' }" />
      </NuxtLink>
    </div>
  </nav>
</template>

<script setup lang="ts">
// keine zusätzliche Logik nötig
</script>

<style scoped>
:deep(a) {
  text-decoration: none;
}

:deep(.p-button) {
  border-radius: 20px;
  padding: 0.5rem 1rem;
}

:deep(.p-button-outlined:not(:hover)) {
  background: transparent;
}

nav {
  background: white;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}
</style>