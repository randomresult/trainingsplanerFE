<template>
  <div class="response-viewer">
    <div class="response-details">
      <div><strong>Status:</strong> {{ response.status }}</div>
      <div><strong>Time:</strong> {{ response.time }}ms</div>
    </div>

    <TabView>
      <TabPanel header="Response">
        <div v-if="responseIsEmpty" class="empty-response">
          <i class="pi pi-info-circle"></i>
          <span>No data in response</span>
        </div>
        <div v-else class="json-tree-container">
          <JsonTree :json="response.data" :deep="3" :show-line="true" theme="dark" />
        </div>
      </TabPanel>
      <TabPanel header="Headers">
        <div v-for="(value, key) in response.headers" :key="key" class="header-item">
          <strong>{{ key }}:</strong> {{ value }}
        </div>
      </TabPanel>
      <TabPanel header="Raw">
        <pre class="response-json">{{ formattedResponse }}</pre>
      </TabPanel>
    </TabView>
  </div>
</template>

<script setup>
import { computed } from "vue";
import JsonTree from "vue-json-tree";

const props = defineProps({
  response: {
    type: Object,
    required: true,
    default: () => ({
      data: null,
      status: "",
      time: 0,
      headers: {},
    }),
  },
});

const responseIsEmpty = computed(() => {
  return !props.response.data || (typeof props.response.data === "object" && Object.keys(props.response.data).length === 0);
});

const formattedResponse = computed(() => {
  if (!props.response.data) return "";
  try {
    return JSON.stringify(props.response.data, null, 2);
  } catch (e) {
    return String(props.response.data);
  }
});
</script>

<style scoped>
.response-viewer {
  width: 100%;
}

.response-details {
  display: flex;
  gap: 2rem;
  margin-bottom: 1rem;
}

.json-tree-container {
  background-color: var(--surface-ground);
  padding: 1rem;
  border-radius: 4px;
  overflow: auto;
  max-height: 400px;
  font-family: monospace;
  color: var(--text-color);
}

.response-json {
  background-color: var(--surface-ground);
  padding: 1rem;
  border-radius: 4px;
  overflow: auto;
  max-height: 400px;
  font-family: monospace;
  color: var(--text-color);
  white-space: pre-wrap;
}

.header-item {
  padding: 0.5rem;
  border-bottom: 1px solid var(--surface-border);
}

.empty-response {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  color: var(--text-color-secondary);
  font-style: italic;
}

.empty-response i {
  font-size: 2rem;
  margin-bottom: 0.5rem;
}
</style>
