<template>
  <div>
    <mainmenu />
    <NuxtPage />
  </div>
</template>

<script setup lang="ts">
import Mainmenu from "~/components/mainmenu.vue";
import 'primevue/resources/themes/lara-light-blue/theme.css'
import 'primevue/resources/primevue.css'
import 'primeicons/primeicons.css'

console.log('root')
</script>

<style>
/* Hier können zusätzliche globale Styles definiert werden */
</style>