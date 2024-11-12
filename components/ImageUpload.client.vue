<template>
  <div class="image-upload-container">
    <div class="upload-options">
      <div class="file-upload-wrapper">
        <FileUpload
          :url="`${API_URL}/api/upload`"
          :multiple="false"
          accept="image/*"
          :maxFileSize="5000000"
          @upload="handleUpload"
          @error="handleError"
          :auto="true"
          :customUpload="true"
          @uploader="uploadFile"
          chooseLabel="Bild auswählen"
          class="image-upload"
        >
          <template #empty>
            <p>Ziehen Sie ein Bild hierher oder klicken Sie zum Auswählen.</p>
          </template>
        </FileUpload>
      </div>
      
      <Button 
        icon="pi pi-images" 
        label="Aus Medienbibliothek wählen"
        @click="showMediaLibrary = true"
        class="media-library-button p-button-secondary"
      />
    </div>

    <div v-if="previewUrl" class="preview-container">
      <img 
        :src="previewUrl" 
        alt="Vorschau" 
        class="preview-image"
      />
      <Button 
        icon="pi pi-trash" 
        severity="danger" 
        @click="deleteImage" 
        class="delete-button"
        aria-label="Bild löschen"
      />
    </div>

    <Dialog 
      v-model:visible="showMediaLibrary" 
      header="Medienbibliothek" 
      :modal="true"
      :style="{ width: '80vw' }"
    >
      <div class="media-search">
        <span class="p-input-icon-left w-full">
          <i class="pi pi-search" />
          <InputText 
            v-model="searchQuery" 
            placeholder="Bilder durchsuchen..." 
            class="w-full"
          />
        </span>
      </div>

      <div class="media-grid">
        <div 
          v-for="image in filteredImages" 
          :key="image.id" 
          class="media-item"
          :class="{ selected: selectedImage?.id === image.id }"
          @click="selectImage(image)"
        >
          <img :src="`${API_URL}${image.url}`" :alt="image.name" />
          <div class="image-name">{{ image.name }}</div>
        </div>
      </div>
      <template #footer>
        <Button label="Auswählen" @click="confirmImageSelection" :disabled="!selectedImage" />
        <Button label="Abbrechen" @click="showMediaLibrary = false" severity="secondary" />
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, computed } from 'vue';
import FileUpload from 'primevue/fileupload';
import Button from 'primevue/button';
import Dialog from 'primevue/dialog';
import PrimeButton from 'primevue/button';
import InputText from 'primevue/inputtext';

const props = defineProps({
  modelValue: {
    type: [String, Number, null, Object],
    default: null
  },
  uploadPath: {
    type: String,
    required: true
  }
});

const emit = defineEmits(['update:modelValue', 'upload-success', 'upload-error']);

const API_URL = 'https://trainingsplaner-strapi.onrender.com';
const previewUrl = ref(null);
const showMediaLibrary = ref(false);
const existingImages = ref([]);
const selectedImage = ref(null);
const searchQuery = ref('');

const handleUpload = (event) => {
  if (event.files && event.files[0]) {
    emit('upload-success', event.files[0]);
  }
};

const uploadFile = async (event) => {
  try {
    const formData = new FormData();
    const file = event.files[0];
    formData.append('files', file);
    
    if (props.uploadPath) {
      formData.append('ref', props.uploadPath);
    }

    const response = await fetch(`${API_URL}/api/upload`, {
      method: 'POST',
      body: formData
    });

    if (!response.ok) {
      throw new Error(`Upload failed: ${response.statusText}`);
    }

    const result = await response.json();
    
    if (result && result[0]) {
      emit('update:modelValue', result[0].id);
      previewUrl.value = `${API_URL}${result[0].url}`;
      emit('upload-success', result[0]);
    }

    event.options.clear();

  } catch (error) {
    console.error('Upload error:', error);
    emit('upload-error', error);
  }
};

const handleError = (error) => {
  console.error('Upload error:', error);
  emit('upload-error', error);
};

const selectImage = (image) => {
  selectedImage.value = image;
};

const confirmImageSelection = () => {
  if (selectedImage.value) {
    emit('update:modelValue', selectedImage.value.id);
    previewUrl.value = `${API_URL}${selectedImage.value.url}`;
    emit('upload-success', selectedImage.value);
    showMediaLibrary.value = false;
    selectedImage.value = null;
  }
};

// Lädt das Vorschaubild, wenn ein Wert bereits existiert
const loadExistingImage = async () => {
  if (props.modelValue) {
    try {
      console.log('Loading image for:', props.modelValue);
      if (typeof props.modelValue === 'object' && props.modelValue.url) {
        // Wenn modelValue bereits ein Objekt mit URL ist
        previewUrl.value = `${API_URL}${props.modelValue.url}`;
      } else {
        // Wenn modelValue eine ID ist
        const response = await fetch(`${API_URL}/api/upload/files/${props.modelValue}`);
        const data = await response.json();
        if (data && data.url) {
          previewUrl.value = `${API_URL}${data.url}`;
        }
      }
    } catch (error) {
      console.error('Error loading existing image:', error);
    }
  } else {
    previewUrl.value = null;
  }
};

// Beobachtet Änderungen am modelValue
watch(() => props.modelValue, (newValue) => {
  console.log('ModelValue changed:', newValue);
  if (!newValue) {
    previewUrl.value = null;
  } else {
    loadExistingImage();
  }
});

onMounted(() => {
  loadExistingImage();
  loadExistingImages();
});

const deleteImage = async () => {
  try {
    if (props.modelValue) {
      const imageId = typeof props.modelValue === 'object' ? props.modelValue.id : props.modelValue;
      const response = await fetch(`${API_URL}/api/upload/files/${imageId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Fehler beim Löschen des Bildes');
      }

      previewUrl.value = null;
      emit('update:modelValue', null);
    }
  } catch (error) {
    console.error('Error deleting image:', error);
    emit('upload-error', error);
  }
};

const loadExistingImages = async () => {
  try {
    console.log('Loading existing images...');
    const response = await fetch(`${API_URL}/api/upload/files`);
    const data = await response.json();
    console.log('Loaded images:', data);
    existingImages.value = data;
  } catch (error) {
    console.error('Error loading media library:', error);
  }
};

const filteredImages = computed(() => {
  if (!searchQuery.value) return existingImages.value;
  
  const query = searchQuery.value.toLowerCase();
  return existingImages.value.filter(image => 
    image.name.toLowerCase().includes(query) ||
    image.alternativeText?.toLowerCase().includes(query) ||
    image.caption?.toLowerCase().includes(query)
  );
});
</script>

<style scoped>
.image-upload-container {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.upload-options {
  display: flex;
  flex-direction: row;
  gap: 1rem;
  align-items: flex-start;
  width: 100%;
}

.file-upload-wrapper {
  flex: 1;
}

.media-library-button {
  flex-shrink: 0;
  align-self: flex-start;
}

.preview-container {
  max-width: 200px;
  position: relative;
  margin-top: 1rem;
}

.preview-image {
  width: 100%;
  height: auto;
  object-fit: contain;
  border-radius: var(--border-radius);
  border: 1px solid var(--surface-border);
}

.delete-button {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
  padding: 0.5rem;
  border-radius: 50%;
}

:deep(.delete-button .p-button-icon) {
  font-size: 1rem;
}

.media-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 1rem;
  padding: 1rem;
  max-height: 60vh;
  overflow-y: auto;
}

.media-item {
  position: relative;
  aspect-ratio: 1;
  cursor: pointer;
  border: 2px solid transparent;
  border-radius: 4px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.media-item img {
  width: 100%;
  height: calc(100% - 24px); /* Platz für den Namen */
  object-fit: cover;
}

.image-name {
  padding: 4px;
  font-size: 0.8rem;
  background: var(--surface-800);
  color: var(--surface-0);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-align: center;
}

.media-item.selected {
  border-color: var(--primary-color);
}

.media-item:hover {
  opacity: 0.8;
}

.media-search {
  margin-bottom: 1rem;
  padding: 0 1rem;
}

/* Responsive Anpassungen */
@media (max-width: 768px) {
  .media-grid {
    grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  }
}
</style>