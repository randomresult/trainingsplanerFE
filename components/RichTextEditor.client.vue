<template>
  <div class="editor-wrapper">
    <div v-if="editor" class="editor-toolbar">
      <Button
          icon="pi pi-bold"
          @click="editor.chain().focus().toggleBold().run()"
          :class="{ 'is-active': editor.isActive('bold') }"
          class="p-button-text"
      />
      <Button
          icon="pi pi-italic"
          @click="editor.chain().focus().toggleItalic().run()"
          :class="{ 'is-active': editor.isActive('italic') }"
          class="p-button-text"
      />
      <div class="divider"></div>
      <Button
          icon="pi pi-list"
          @click="editor.chain().focus().toggleBulletList().run()"
          :class="{ 'is-active': editor.isActive('bulletList') }"
          class="p-button-text"
      />
      <Button
          icon="pi pi-list-ol"
          @click="editor.chain().focus().toggleOrderedList().run()"
          :class="{ 'is-active': editor.isActive('orderedList') }"
          class="p-button-text"
      />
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
.editor-wrapper {
  width: 100%;
}

.editor-toolbar {
  display: flex;
  padding: 0.5rem;
  background: var(--surface-800);
  border: 1px solid var(--surface-700);
  border-top-left-radius: 6px;
  border-top-right-radius: 6px;
  gap: 0.5rem;
}

.divider {
  width: 1px;
  background: var(--surface-700);
  margin: 0 0.5rem;
}

.rich-editor {
  border: 1px solid var(--surface-700);
  border-top: none;
  border-bottom-left-radius: 6px;
  border-bottom-right-radius: 6px;
  background: var(--surface-900);
  color: var(--surface-0);
}

:deep(.p-button.p-button-text) {
  color: var(--surface-0);
  padding: 0.5rem;
}

:deep(.p-button.p-button-text:hover) {
  background: var(--surface-700);
}

:deep(.p-button.p-button-text.is-active) {
  background: var(--primary-700);
  color: var(--surface-0);
}

:deep(.ProseMirror) {
  padding: 1rem;
  min-height: 200px;
  outline: none;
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

/* Dark theme Anpassungen */
:deep(.ProseMirror) {
  background: var(--surface-900);
  color: var(--surface-0);
}

:deep(.ProseMirror:focus) {
  outline: none;
  border-color: var(--primary-400);
}
</style>