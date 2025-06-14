<template>
  <Dialog
    :visible="modelValue"
    @update:visible="$emit('update:modelValue', $event)"
    modal
    header="Trainertisch-Eintrag"
    :style="{ width: '50vw', minWidth: '320px' }"
    class="trainer-table-modal"
  >
    <div class="trainer-form">
      <!-- Datum -->
      <div class="form-field">
        <label for="date" class="field-label required">Datum</label>
        <Calendar
          v-model="formData.Date"
          :showTime="false"
          :showIcon="true"
          dateFormat="dd.mm.yy"
          class="w-full"
        />
      </div>

      <!-- Notiz -->
      <div class="form-field">
        <label for="note" class="field-label">Notiz</label>
        <Textarea
          v-model="formData.Note"
          autoResize
          rows="3"
          class="w-full"
          placeholder="Notizen zum Training..."
        />
      </div>

      <!-- Gearbeitete Schwerpunkte -->
      <div class="form-field">
        <label for="workedonfocusareas" class="field-label">Gearbeitete Schwerpunkte</label>
        <MultiSelect
          v-model="formData.workedonfocusareas"
          :options="availableFocusareas"
          optionLabel="Name"
          placeholder="Schwerpunkte auswählen"
          display="chip"
          class="w-full"
        />
      </div>

      <!-- Zu verbessernde Schwerpunkte -->
      <div class="form-field">
        <label for="needfocusareas" class="field-label">Zu verbessernde Schwerpunkte</label>
        <MultiSelect
          v-model="formData.needfocusareas"
          :options="availableFocusareas"
          optionLabel="Name"
          placeholder="Schwerpunkte auswählen"
          display="chip"
          class="w-full"
        />
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <Button
          label="Abbrechen"
          icon="pi pi-times"
          @click="closeModal"
          class="p-button-text"
        />
        <Button
          label="Speichern"
          icon="pi pi-check"
          @click="saveEntry"
          :loading="isSaving"
        />
      </div>
    </template>
  </Dialog>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useToast } from 'primevue/usetoast';
import Dialog from 'primevue/dialog';
import Button from 'primevue/button';
import Calendar from 'primevue/calendar';
import MultiSelect from 'primevue/multiselect';
import Textarea from 'primevue/textarea';
import Accordion from 'primevue/accordion';
import AccordionTab from 'primevue/accordiontab';
import { api } from '~/services/api';

const props = defineProps({
  modelValue: Boolean,
  playerId: String
});

const emit = defineEmits(['update:modelValue', 'saved']);
const toast = useToast();

const formData = ref({
  Date: new Date(),
  Note: '',
  workedonfocusareas: [],
  needfocusareas: []
});

const availableFocusareas = ref([]);
const isSaving = ref(false);

onMounted(async () => {
  await loadFocusareas();
});

const loadFocusareas = async () => {
  try {
    const response = await api.get('/focusareas');
    if (response?.data) {
      availableFocusareas.value = response.data;
    } else {
      console.error('Keine Schwerpunkte in der API-Antwort:', response);
    }
  } catch (error) {
    console.error('Fehler beim Laden der Schwerpunkte:', error);
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: 'Schwerpunkte konnten nicht geladen werden',
      life: 3000
    });
  }
};

const saveEntry = async () => {
  isSaving.value = true;
  try {
    const playerResponse = await api.get(`/players/${props.playerId}?populate=Playerlog`);
    const playerData = playerResponse.data;
    
    // Neuen Eintrag vorbereiten - IDs für Focusareas in Dynamic Zone
    const newEntry = {
      __component: 'playerlog.trainertable',
      Date: formData.value.Date.toISOString().split('T')[0],
      Note: formData.value.Note || '',
      workedonfocusareas: formData.value.workedonfocusareas.map(area => area.id),
      needfocusareas: formData.value.needfocusareas.map(area => area.id)
    };

    // Bestehende Einträge beibehalten - nur Felder hinzufügen die existieren
    const updatedPlayerlog = [
      ...(playerData.Playerlog || []).map(entry => {
        const baseEntry = {
          __component: entry.__component,
          Date: entry.Date,
          Note: entry.Note
        };
        
        // Nur Focus Area Felder hinzufügen wenn sie in der ursprünglichen Komponente existieren
        if (entry.__component === 'playerlog.trainertable') {
          if (entry.hasOwnProperty('workedonfocusareas')) {
            baseEntry.workedonfocusareas = Array.isArray(entry.workedonfocusareas) 
              ? entry.workedonfocusareas.map(area => area.id || area)
              : [];
          }
          if (entry.hasOwnProperty('needfocusareas')) {
            baseEntry.needfocusareas = Array.isArray(entry.needfocusareas)
              ? entry.needfocusareas.map(area => area.id || area)
              : [];
          }
        }
        
        return baseEntry;
      }),
      newEntry
    ];

    const payload = {
      data: {
        Playerlog: updatedPlayerlog
      }
    };

    console.log('Final Payload:', JSON.stringify(payload, null, 2));

    const response = await api.put(`/players/${props.playerId}`, payload);

    if (response.error) {
      throw new Error(response.error?.message || 'Fehler beim Speichern');
    }

    toast.add({
      severity: 'success',
      summary: 'Gespeichert',
      detail: 'Trainertisch-Eintrag wurde erfolgreich gespeichert',
      life: 3000
    });

    emit('saved');
    closeModal();
  } catch (error) {
    console.error('Error saving entry:', error);
    toast.add({
      severity: 'error',
      summary: 'Fehler',
      detail: error.message || 'Fehler beim Speichern des Eintrags',
      life: 3000
    });
  } finally {
    isSaving.value = false;
  }
};

const closeModal = () => {
  formData.value = {
    Date: new Date(),
    Note: '',
    workedonfocusareas: [],
    needfocusareas: []
  };
  emit('update:modelValue', false);
};

// Hilfsfunktionen
const formatLogHeader = (log) => {
  switch (log.__component) {
    case 'playerlog.trainingscamp':
      // Implementieren Sie hier die Formatierung für Trainingscamp-Logs
      break;
    case 'playerlog.trainertable':
      // Implementieren Sie hier die Formatierung für Trainertisch-Logs
      break;
    default:
      return '';
  }
};

const sortedPlayerlog = computed(() => {
  if (!player.value?.Playerlog) return [];
  
  return [...player.value.Playerlog].sort((a, b) => {
    return new Date(b.Date) - new Date(a.Date);
  });
});
</script>

<style scoped>
.trainer-form {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  padding: 1rem;
}

.form-field {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.field-label {
  font-weight: 600;
  color: #f8f9fa;
}

.field-label.required::after {
  content: "*";
  color: var(--red-500);
  margin-left: 0.25rem;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}

/* PrimeVue Dialog Overrides */
:deep(.p-dialog-header) {
  color: #f8f9fa;
}

:deep(.p-dialog-title) {
  color: #f8f9fa;
}

:deep(.p-dialog-content) {
  background: #343a40;
  color: #f8f9fa;
}

:deep(.p-dialog-footer) {
  background: #343a40;
}

:deep(.p-calendar), 
:deep(.p-multiselect),
:deep(.p-textarea) {
  width: 100%;
  background: #343a40;
  border: 1px solid #495057;
  color: #f8f9fa;
}

:deep(.p-calendar:hover),
:deep(.p-multiselect:hover),
:deep(.p-textarea:hover) {
  border-color: #6c757d;
}

:deep(.p-calendar:focus),
:deep(.p-multiselect:focus),
:deep(.p-textarea:focus) {
  border-color: #868e96;
  box-shadow: 0 0 0 1px #868e96;
}

:deep(.p-calendar .p-inputtext) {
  color: #f8f9fa;
}

:deep(.p-multiselect-label),
:deep(.p-multiselect-trigger) {
  color: #f8f9fa;
}

:deep(.p-placeholder) {
  color: #6c757d;
}

/* Spezifischere Regel für die Labels */
.trainer-form .form-field .field-label {
  color: #f8f9fa !important;
}

/* Dialog Header Text */
:deep(.p-dialog-header-text) {
  color: #f8f9fa;
}

/* Alle Text-Elemente im Dialog */
:deep(.p-dialog) {
  color: #f8f9fa;
}

/* MultiSelect Dropdown Items */
:deep(.p-multiselect-panel) {
  background: #343a40;
}

:deep(.p-multiselect-items) {
  color: #f8f9fa;
}

:deep(.p-multiselect-item) {
  color: #f8f9fa;
}

/* Calendar Popup */
:deep(.p-datepicker) {
  background: #343a40;
  color: #f8f9fa;
}

:deep(.p-datepicker-header) {
  color: #f8f9fa;
}

:deep(.p-datepicker table td > span) {
  color: #f8f9fa;
}

/* Input Placeholder Text */
:deep(.p-inputtext::placeholder) {
  color: #6c757d;
}

/* Eingabefelder */
:deep(.p-inputtext) {
  color: #f8f9fa !important;
  background: #343a40 !important;
}

/* Calendar spezifisch */
:deep(.p-calendar input) {
  color: #f8f9fa !important;
  background: #343a40 !important;
}

/* MultiSelect */
:deep(.p-multiselect-label) {
  color: #f8f9fa !important;
}

:deep(.p-multiselect) {
  background: #343a40 !important;
}

/* Textarea */
:deep(.p-textarea textarea) {
  color: #f8f9fa !important;
  background: #343a40 !important;
}

/* Placeholder Text */
:deep(.p-inputtext::placeholder),
:deep(.p-multiselect-label-empty) {
  color: #6c757d !important;
}

/* Calendar Popup zusätzliche Styles */
:deep(.p-datepicker) {
  background: #343a40 !important;
}

:deep(.p-datepicker table td) {
  padding: 0.2rem;
}

:deep(.p-datepicker table td > span) {
  color: #f8f9fa !important;
}

:deep(.p-datepicker table td.p-datepicker-today > span) {
  background: #6c757d;
  color: #f8f9fa !important;
}

:deep(.p-datepicker table td.p-datepicker-selected > span) {
  background: #868e96;
  color: #f8f9fa !important;
}

:deep(.p-datepicker-header) {
  background: #343a40 !important;
  color: #f8f9fa !important;
}

:deep(.p-datepicker-header button) {
  color: #f8f9fa !important;
}

:deep(.p-datepicker table th) {
  color: #f8f9fa !important;
}
</style> 