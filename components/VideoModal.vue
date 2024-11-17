<template>
  <div class="video-modal-trigger">
    <div class="video-badge" @click="openModal">
      <i class="pi pi-youtube" :title="'Video ansehen'"></i>
      <span>Video</span>
    </div>
    
    <Dialog 
      v-model:visible="showModal"
      :modal="true"
      :header="title || 'Video'"
      :style="{ width: '90vw', maxWidth: '900px' }"
      :dismissableMask="true"
    >
      <div class="video-container">
        <iframe
          v-if="showModal && embedUrl"
          :src="embedUrl"
          width="100%"
          height="500"
          frameborder="0"
          allow="autoplay; fullscreen; picture-in-picture"
          allowfullscreen
        ></iframe>
      </div>
    </Dialog>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import Dialog from 'primevue/dialog'

const props = defineProps({
  url: {
    type: String,
    required: true
  },
  title: {
    type: String,
    default: ''
  },
  iconClass: {
    type: String,
    default: ''
  }
})

const showModal = ref(false)

const embedUrl = computed(() => {
  if (!props.url) return null
  
  if (props.url.includes('youtube.com') || props.url.includes('youtu.be')) {
    const videoId = props.url.includes('youtu.be') 
      ? props.url.split('youtu.be/')[1]
      : props.url.split('v=')[1]?.split('&')[0]
    return `https://www.youtube.com/embed/${videoId}`
  }
  
  if (props.url.includes('vimeo.com')) {
    const videoId = props.url.split('vimeo.com/')[1]?.split('?')[0]
    return `https://player.vimeo.com/video/${videoId}`
  }
  
  return null
})

const openModal = () => {
  showModal.value = true
}
</script>

<style scoped>
.video-container {
  position: relative;
  padding-bottom: 56.25%;
  height: 0;
  overflow: hidden;
}

.video-container iframe {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
}

.cursor-pointer {
  cursor: pointer;
}

.cursor-pointer:hover {
  color: var(--primary-color);
}
</style> 