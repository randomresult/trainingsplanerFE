<template>
  <div class="editor-wrapper">
    <div v-if="editor" class="editor-toolbar">
      <Button
          class="p-button-text"
          :class="{ 'is-active': editor.isActive('bold') }"
          @click="editor.chain().focus().toggleBold().run()"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"></path>
          <path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"></path>
        </svg>
      </Button>
      <Button
          class="p-button-text"
          :class="{ 'is-active': editor.isActive('italic') }"
          @click="editor.chain().focus().toggleItalic().run()"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <line x1="19" y1="4" x2="10" y2="4"></line>
          <line x1="14" y1="20" x2="5" y2="20"></line>
          <line x1="15" y1="4" x2="9" y2="20"></line>
        </svg>
      </Button>
      <div class="divider"></div>
      <Button
          class="p-button-text"
          :class="{ 'is-active': editor.isActive('bulletList') }"
          @click="editor.chain().focus().toggleBulletList().run()"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <line x1="8" y1="6" x2="21" y2="6"></line>
          <line x1="8" y1="12" x2="21" y2="12"></line>
          <line x1="8" y1="18" x2="21" y2="18"></line>
          <line x1="3" y1="6" x2="3.01" y2="6"></line>
          <line x1="3" y1="12" x2="3.01" y2="12"></line>
          <line x1="3" y1="18" x2="3.01" y2="18"></line>
        </svg>
      </Button>
      <Button
          class="p-button-text"
          :class="{ 'is-active': editor.isActive('orderedList') }"
          @click="editor.chain().focus().toggleOrderedList().run()"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <line x1="10" y1="6" x2="21" y2="6"></line>
          <line x1="10" y1="12" x2="21" y2="12"></line>
          <line x1="10" y1="18" x2="21" y2="18"></line>
          <path d="M4 6h1v4"></path>
          <path d="M4 10h2"></path>
          <path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"></path>
        </svg>
      </Button>
    </div>
    <editor-content v-if="editor" :editor="editor" class="rich-editor" />
  </div>
</template>

<script setup>
import { useEditor, EditorContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import { watch, onBeforeUnmount } from 'vue'
import Button from 'primevue/button'

const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['update:modelValue'])

const editor = useEditor({
  content: props.modelValue,
  extensions: [
    StarterKit,
  ],
  onUpdate: ({ editor }) => {
    emit('update:modelValue', editor.getHTML())
  }
})

watch(() => props.modelValue, (newValue) => {
  const isSame = newValue === editor.value?.getHTML()
  if (!isSame && editor.value) {
    editor.value.commands.setContent(newValue)
  }
})

onBeforeUnmount(() => {
  if (editor.value) {
    editor.value.destroy()
  }
})
</script>


<style scoped>

:deep(.pi) {
   font-family: 'PrimeIcons' !important;
   /* andere Styling-Eigenschaften */
}
/* Base Editor Styles */
.editor-wrapper {
  width: 100%;
}

/* Toolbar Styles */
.editor-toolbar {
  display: flex;
  padding: 0.5rem;
  background: var(--surface-800);
  border: 1px solid var(--surface-700);
  border-top-left-radius: 6px;
  border-top-right-radius: 6px;
  gap: 0.25rem;
}

.divider {
  width: 1px;
  background: var(--surface-700);
  margin: 0 0.5rem;
}

/* Editor Content Styles */
.rich-editor {
  border: 1px solid var(--surface-700);
  border-top: none;
  border-bottom-left-radius: 6px;
  border-bottom-right-radius: 6px;
  background: var(--surface-900);
  color: var(--surface-0);
}

/* Button Styles */
:deep(.p-button.p-button-text) {
  background: var(--surface-700);
  border: 1px solid var(--surface-600);
  color: var(--surface-0);
  margin: 2px;
  padding: 0.5rem;
}

:deep(.p-button.p-button-text:hover) {
  background: var(--surface-600);
}

:deep(.p-button.p-button-text.is-active) {
  background: var(--primary-600);
  color: var(--surface-0);
}

/* Icon Styles */
:deep(.pi) {
  color: var(--surface-0) !important;
  font-size: 1.1rem !important;
  font-weight: normal !important;
  font-family: 'PrimeIcons' !important;
}

/* ProseMirror Styles */
:deep(.ProseMirror) {
  padding: 1rem;
  min-height: 200px;
  outline: none;
  background: var(--surface-900);
  color: var(--surface-0);
}

:deep(.ProseMirror:focus) {
  outline: none;
  border-color: var(--primary-400);
}

:deep(.ProseMirror p) {
  margin: 1em 0;
}

:deep(.ProseMirror p:first-child) {
  margin-top: 0;
}

:deep(.ProseMirror ul, .ProseMirror ol) {
  padding-left: 2rem;
}

:deep(.ProseMirror li) {
  margin: 0.5em 0;
}

:deep(.ProseMirror strong) {
  font-weight: bold;
}

:deep(.ProseMirror em) {
  font-style: italic;
}

</style>