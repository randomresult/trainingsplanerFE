<template>
  <div>
    <Toast />
    <mainmenu />
    <NuxtPage />
  </div>
</template>

<script setup lang="ts">
import Mainmenu from "~/components/mainmenu.vue";
import 'primevue/resources/themes/bootstrap4-dark-blue/theme.css'
import 'primevue/resources/primevue.css'
import 'primeicons/primeicons.css'
import Toast from 'primevue/toast';
console.log('root')
</script>

<style>
/* Hier können zusätzliche globale Styles definiert werden */
</style>