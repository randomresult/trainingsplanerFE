<script setup lang="ts">

</script>

<template>
  <nav class="navigation">
    <nuxt-link to="/">
      <Button label="Home" />
    </nuxt-link>
    <nuxt-link to="/listtraining">
      <Button label="List Trainings" />
    </nuxt-link>
    <nuxt-link to="/listplayer">
      <Button label="List Player" />
    </nuxt-link>
  </nav>
</template>

<style scoped>
.navigation {
  display: flex;
  gap: 1rem;
  padding: 1rem;
  background-color: #f5f5f5;
  border-bottom: 1px solid #e0e0e0;
}
</style>