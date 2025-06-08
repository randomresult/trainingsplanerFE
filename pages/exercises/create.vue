<template>
  <ExerciseForm mode="create" :template-id="templateId" />
</template>

<script setup>
import ExerciseForm from '~/components/exercises/ExerciseForm.vue'

definePageMeta({
  middleware: 'trainer-auth'
})

const route = useRoute()
const templateId = route.query.template
</script>