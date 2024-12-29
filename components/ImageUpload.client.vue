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
import { api } from '~/services/api';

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
      const [, collection, type, field] = props.uploadPath.split('.');
      formData.append('ref', collection);
      formData.append('refId', type);
      formData.append('field', field);
    }

    console.log('Uploading file with formData:', {
      ref: formData.get('ref'),
      refId: formData.get('refId'),
      field: formData.get('field')
    });

    const response = await api.uploadFile('/upload', formData);
    console.log('Upload response:', response);
    
    if (response && response[0]) {
      const imageData = {
        id: response[0].id,
        url: response[0].url,
        formats: response[0].formats
      };
      console.log('Processed image data:', imageData);
      emit('update:modelValue', imageData);
      previewUrl.value = `${API_URL}${response[0].url}`;
      emit('upload-success', imageData);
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
    const imageData = {
      id: selectedImage.value.id,
      url: selectedImage.value.url,
      formats: selectedImage.value.formats
    };
    emit('update:modelValue', imageData);
    previewUrl.value = `${API_URL}${selectedImage.value.url}`;
    emit('upload-success', imageData);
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
        const data = await api.get(`/upload/files/${props.modelValue}`);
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
      await api.delete(`/upload/files/${imageId}`);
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
    const data = await api.get('/upload/files');
    console.log('Loaded images:', data);
    existingImages.value = data.map(image => ({
      id: image.id,
      name: image.name,
      url: image.url,
      formats: image.formats,
      alternativeText: image.alternativeText,
      caption: image.caption
    }));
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