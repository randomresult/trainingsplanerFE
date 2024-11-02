<!-- components/NavBar.vue oder ähnlich -->
<template>
  <nav class="surface-ground p-4 border-bottom-1 surface-border">
    <div class="flex gap-2">
      <NuxtLink to="/">
        <Button label="Home" severity="primary" />
      </NuxtLink>
      <NuxtLink to="/listtraining">
        <Button label="List Trainings" severity="primary" />
      </NuxtLink>
      <NuxtLink to="/listplayer">
        <Button label="List Player" severity="primary" />
      </NuxtLink>
    </div>
  </nav>
</template>

<style scoped>
:deep(a) {
  text-decoration: none;
}

:deep(a.router-link-active .p-button) {
  background: var(--primary-700);
}

nav {
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}
</style>