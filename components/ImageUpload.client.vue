<template>
  <div class="image-upload-container">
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
</template>

<script setup>
import { ref, onMounted, watch } from 'vue';
import FileUpload from 'primevue/fileupload';
import Button from 'primevue/button';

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

const uploadFile = async (event) => {
  try {
    const formData = new FormData();
    const file = event.files[0];
    
    // Füge die Datei zum FormData hinzu
    formData.append('files', file);
    
    // Optional: Füge den Pfad hinzu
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
      emit('upload-success', {
        id: result[0].id,
        url: result[0].url
      });
    }

    // FileUpload Komponente über erfolgreichen Upload informieren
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

// Lädt das Vorschaubild, wenn ein Wert bereits existiert
const loadExistingImage = async () => {
  if (props.modelValue) {
    try {
      const imageId = typeof props.modelValue === 'object' ? props.modelValue.id : props.modelValue;
      const response = await fetch(`${API_URL}/api/upload/files/${imageId}`);
      const data = await response.json();
      if (data && data.url) {
        previewUrl.value = `${API_URL}${data.url}`;
      }
    } catch (error) {
      console.error('Error loading existing image:', error);
    }
  }
};

// Beobachtet Änderungen am modelValue
watch(() => props.modelValue, (newValue) => {
  if (!newValue) {
    previewUrl.value = null;
  } else {
    loadExistingImage();
  }
});

onMounted(() => {
  loadExistingImage();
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
</script>

<style scoped>
.image-upload-container {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.preview-image {
  max-width: 300px;
  max-height: 300px;
  object-fit: contain;
  border-radius: 8px;
  border: 2px solid var(--surface-700);
}

:deep(.p-fileupload) {
  width: 100%;
}

:deep(.p-fileupload-content) {
  padding: 2rem;
  background: var(--surface-900);
  border: 2px dashed var(--surface-700);
  border-radius: 6px;
  display: flex;
  justify-content: center;
  align-items: center;
  color: var(--surface-0);
}

:deep(.p-fileupload-row) {
  color: var(--surface-0);
}

:deep(.p-button) {
  background: var(--primary-color);
  border: none;
}

:deep(.p-button:hover) {
  background: var(--primary-600);
}

:deep(.p-fileupload-choose) {
  width: 100%;
}

.preview-container {
  position: relative;
  display: inline-block;
}

.delete-button {
  position: absolute;
  top: 10px;
  right: 10px;
  padding: 0.5rem;
  border-radius: 50%;
}

:deep(.delete-button .p-button-icon) {
  font-size: 1rem;
}
</style>