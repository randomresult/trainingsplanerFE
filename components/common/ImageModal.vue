<template>
  <Dialog 
    v-model:visible="isVisible" 
    :modal="true"
    :dismissableMask="true"
    :style="{ width: '90vw', maxWidth: '1000px' }"
    @hide="closeModal"
  >
    <template #header>
      <h3 v-if="title" class="modal-title">{{ title }}</h3>
    </template>
    <div class="image-modal-content">
      <img 
        :src="imageUrl" 
        :alt="title || 'Bild in Großansicht'"
        class="modal-image"
      />
    </div>
  </Dialog>
</template>

<script setup>
import Dialog from 'primevue/dialog';

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  imageUrl: {
    type: String,
    required: true
  },
  title: {
    type: String,
    default: ''
  }
});

const emit = defineEmits(['update:visible']);

const isVisible = computed({
  get: () => props.visible,
  set: (value) => emit('update:visible', value)
});

const closeModal = () => {
  emit('update:visible', false);
};
</script>

<style scoped>
.image-modal-content {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 1rem;
}

.modal-image {
  max-width: 100%;
  max-height: 80vh;
  object-fit: contain;
}

.modal-title {
  margin: 0;
  font-size: 1.25rem;
}
</style> 