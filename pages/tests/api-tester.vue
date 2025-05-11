<template>
  <div class="api-tester-container">
    <h1>API Tester</h1>

    <div class="auth-section">
      <h2>Authentication</h2>
      <div class="auth-status">
        <div><strong>Status:</strong> {{ authStore.isAuthenticated ? "Authenticated" : "Not Authenticated" }}</div>
        <div v-if="authStore.isAuthenticated"><strong>User:</strong> {{ authStore.user?.username || "Unknown" }}</div>
        <div v-if="authStore.isAuthenticated"><strong>Role:</strong> {{ authStore.role || "Unknown" }}</div>
        <div v-if="authStore.isAuthenticated && authStore.activeClub"><strong>Active Club:</strong> {{ authStore.activeClub.Name || "Unknown" }}</div>
      </div>

      <div v-if="!authStore.isAuthenticated" class="login-form">
        <div class="p-field">
          <label for="email">Email</label>
          <InputText id="email" v-model="email" type="email" class="p-inputtext-sm" placeholder="harry.glatz@analog.de" />
        </div>
        <div class="p-field">
          <label for="password">Password</label>
          <Password id="password" v-model="password" toggleMask class="p-inputtext-sm" placeholder="JuliusL3onard!" />
        </div>
        <Button label="Login" @click="login" />
      </div>
      <div v-else>
        <Button label="Logout" @click="authStore.logout" class="p-button-danger" />
      </div>
    </div>

    <div class="endpoint-section">
      <h2>API Endpoint</h2>
      <div class="endpoint-selector">
        <div class="p-field">
          <label for="endpoint-group">Endpoint Group</label>
          <Dropdown id="endpoint-group" v-model="selectedEndpointGroup" :options="endpointGroups" optionLabel="name" class="p-inputtext-sm" placeholder="Select a group" @change="updateEndpoints" />
        </div>

        <div class="p-field">
          <label for="endpoint">Endpoint</label>
          <Dropdown id="endpoint" v-model="selectedEndpoint" :options="availableEndpoints" optionLabel="name" class="p-inputtext-sm" placeholder="Select an endpoint" @change="updateEndpointDetails" />
        </div>

        <div class="p-field">
          <label for="custom-endpoint">Custom Endpoint (without /api prefix)</label>
          <InputText id="custom-endpoint" v-model="customEndpoint" class="p-inputtext-sm" placeholder="/players/players" />
        </div>
      </div>
    </div>

    <div class="request-section">
      <h2>Request</h2>
      <div class="method-selector">
        <div class="p-field">
          <label for="method">HTTP Method</label>
          <SelectButton id="method" v-model="method" :options="httpMethods" />
        </div>
      </div>

      <div class="parameters" v-if="method === 'GET'">
        <h3>Query Parameters</h3>
        <DataTable :value="queryParams" editMode="cell" class="p-datatable-sm" responsiveLayout="scroll">
          <Column field="name" header="Name">
            <template #editor="{ data, field }">
              <InputText v-model="data[field]" />
            </template>
          </Column>
          <Column field="value" header="Value">
            <template #editor="{ data, field }">
              <InputText v-model="data[field]" />
            </template>
          </Column>
          <Column header="Actions" style="width: 100px">
            <template #body="slotProps">
              <Button icon="pi pi-trash" class="p-button-rounded p-button-danger p-button-sm" @click="removeQueryParam(slotProps.index)" />
            </template>
          </Column>
        </DataTable>
        <Button label="Add Parameter" icon="pi pi-plus" @click="addQueryParam" class="p-button-sm" />
      </div>

      <div class="request-body" v-if="method === 'POST' || method === 'PUT'">
        <h3>Request Body</h3>
        <div class="p-field">
          <Textarea v-model="requestBody" rows="10" class="p-inputtext-sm code-editor" />
        </div>
      </div>

      <div class="request-options">
        <div class="p-field-checkbox">
          <Checkbox id="add-club-filter" v-model="addClubFilter" binary />
          <label for="add-club-filter">Add Club Filter</label>
        </div>
        <div class="p-field-checkbox">
          <Checkbox id="include-auth" v-model="includeAuth" binary />
          <label for="include-auth">Include Auth Token</label>
        </div>
      </div>

      <Button label="Send Request" icon="pi pi-send" @click="sendRequest" :disabled="!isEndpointSelected" class="p-button-primary" />
    </div>

    <div class="response-section" v-if="responseData">
      <h2>Response</h2>
      <ResponseViewer :response="formattedResponseObj" />
    </div>

    <div class="saved-tests-section">
      <h2>Saved Tests</h2>
      <div class="saved-tests-list">
        <DataTable :value="savedTests" class="p-datatable-sm" responsiveLayout="scroll">
          <Column field="name" header="Name" />
          <Column field="endpoint" header="Endpoint" />
          <Column field="method" header="Method" />
          <Column header="Actions">
            <template #body="slotProps">
              <Button icon="pi pi-play" class="p-button-rounded p-button-success p-button-sm" @click="loadTest(slotProps.data)" tooltip="Run Test" />
              <Button icon="pi pi-trash" class="p-button-rounded p-button-danger p-button-sm" @click="deleteTest(slotProps.index)" tooltip="Delete Test" />
            </template>
          </Column>
        </DataTable>
      </div>
      <div class="save-test" v-if="isEndpointSelected">
        <div class="p-field">
          <label for="test-name">Test Name</label>
          <InputText id="test-name" v-model="testName" class="p-inputtext-sm" />
        </div>
        <Button label="Save Test" icon="pi pi-save" @click="saveTest" :disabled="!testName" class="p-button-sm" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from "vue";
import { useAuthStore } from "~/stores/auth";
import { api } from "~/services/api";
import { useToast } from "primevue/usetoast";
import ResponseViewer from "~/components/tests/ResponseViewer.vue";
import { endpointGroups as apiEndpointGroups, getEndpointsForGroup, checkEndpointExists, generateExampleBody, parseResponse } from "~/services/apiTester";

const toast = useToast();
const authStore = useAuthStore();

// Auth variables
const email = ref("harry.glatz@analog.de");
const password = ref("JuliusL3onard!");

// Endpoint selection
const endpointGroups = ref(apiEndpointGroups);
const selectedEndpointGroup = ref(null);
const availableEndpoints = ref([]);
const selectedEndpoint = ref(null);
const customEndpoint = ref("");

// Request variables
const httpMethods = ref(["GET", "POST", "PUT", "DELETE"]);
const method = ref("GET");
const queryParams = ref([]);
const requestBody = ref('{\n  "data": {\n    \n  }\n}');
const addClubFilter = ref(true);
const includeAuth = ref(true);

// Response variables
const responseData = ref(null);
const responseStatus = ref("");
const responseTime = ref(0);
const responseHeaders = ref({});

// Saved tests
const savedTests = ref([]);
const testName = ref("");

// Computed properties
const isEndpointSelected = computed(() => {
  return selectedEndpoint.value || customEndpoint.value;
});

const formattedResponse = computed(() => {
  if (!responseData.value) return "";
  try {
    return JSON.stringify(responseData.value, null, 2);
  } catch (e) {
    return responseData.value;
  }
});

const formattedResponseObj = computed(() => {
  return {
    data: responseData.value,
    status: responseStatus.value,
    time: responseTime.value,
    headers: responseHeaders.value,
  };
});

// Methods
async function login() {
  try {
    await authStore.login(email.value, password.value);
    toast.add({
      severity: "success",
      summary: "Login successful",
      detail: `Logged in as ${authStore.user?.username}`,
      life: 3000,
    });
  } catch (error) {
    toast.add({
      severity: "error",
      summary: "Login failed",
      detail: error.message || "Invalid credentials",
      life: 3000,
    });
  }
}

function updateEndpoints() {
  if (!selectedEndpointGroup.value) {
    availableEndpoints.value = [];
    return;
  }

  availableEndpoints.value = getEndpointsForGroup(selectedEndpointGroup.value.value);
}

function updateEndpointDetails() {
  if (!selectedEndpoint.value) return;

  method.value = selectedEndpoint.value.method;

  if (method.value === "GET") {
    queryParams.value = [];
    if (selectedEndpoint.value.value.includes("?")) {
      const paramsString = selectedEndpoint.value.value.split("?")[1];
      const paramsPairs = paramsString.split("&");

      paramsPairs.forEach((pair) => {
        const [name, value] = pair.split("=");
        queryParams.value.push({ name, value: value || "" });
      });
    }
  } else if (method.value === "POST" || method.value === "PUT") {
    const endpoint = selectedEndpoint.value.value;
    requestBody.value = generateExampleBody(endpoint);
  }
}

function addQueryParam() {
  queryParams.value.push({ name: "", value: "" });
}

function removeQueryParam(index) {
  queryParams.value.splice(index, 1);
}

async function sendRequest() {
  try {
    const endpoint = selectedEndpoint.value ? selectedEndpoint.value.value : customEndpoint.value;
    let url = endpoint;

    // Replace any {id} placeholders with user input
    if (url.includes("{id}")) {
      const idValue = prompt("Please enter the ID value:", "");
      if (!idValue) return;
      url = url.replace("{id}", idValue);
    }

    // Build query string for GET requests
    if (method.value === "GET" && queryParams.value.length > 0) {
      // Remove existing query parameters if URL already has them
      if (url.includes("?")) {
        url = url.split("?")[0];
      }

      const queryString = queryParams.value
        .filter((param) => param.name && param.value)
        .map((param) => `${encodeURIComponent(param.name)}=${encodeURIComponent(param.value)}`)
        .join("&");

      if (queryString) {
        url += `?${queryString}`;
      }
    }

    // Apply club filter if selected
    if (addClubFilter.value) {
      // Let the api service handle the club filtering
      // The withClubFilter function will be called internally
    } else {
      // We'll need to bypass the club filter by modifying the URL directly
      // This is a special case for the API tester
    }

    const startTime = Date.now();
    let response;

    if (method.value === "GET") {
      response = await api.get(url);
    } else if (method.value === "POST") {
      let bodyData;
      try {
        bodyData = JSON.parse(requestBody.value);
      } catch (e) {
        toast.add({
          severity: "error",
          summary: "Invalid JSON",
          detail: "The request body contains invalid JSON",
          life: 3000,
        });
        return;
      }
      response = await api.post(url, bodyData);
    } else if (method.value === "PUT") {
      let bodyData;
      try {
        bodyData = JSON.parse(requestBody.value);
      } catch (e) {
        toast.add({
          severity: "error",
          summary: "Invalid JSON",
          detail: "The request body contains invalid JSON",
          life: 3000,
        });
        return;
      }
      response = await api.put(url, bodyData);
    } else if (method.value === "DELETE") {
      response = await api.delete(url);
    }

    const endTime = Date.now();
    responseTime.value = endTime - startTime;

    // For demo purposes we'll show headers as an object
    responseHeaders.value = {
      "Content-Type": "application/json",
      Authorization: includeAuth.value ? "Bearer ******" : "None",
    };

    responseStatus.value = "200 OK";
    responseData.value = response;

    toast.add({
      severity: "success",
      summary: "Request Successful",
      detail: `${method.value} request to ${url} completed in ${responseTime.value}ms`,
      life: 3000,
    });
  } catch (error) {
    responseStatus.value = error.status || "500 Error";
    responseData.value = error.data || { error: error.message || "Unknown error" };
    responseTime.value = 0;
    responseHeaders.value = {};

    toast.add({
      severity: "error",
      summary: "Request Failed",
      detail: error.message || "An error occurred while processing your request",
      life: 5000,
    });
  }
}

function saveTest() {
  if (!testName.value) return;

  const endpoint = selectedEndpoint.value ? selectedEndpoint.value.value : customEndpoint.value;

  savedTests.value.push({
    name: testName.value,
    endpoint: endpoint,
    method: method.value,
    queryParams: [...queryParams.value],
    requestBody: requestBody.value,
    addClubFilter: addClubFilter.value,
    includeAuth: includeAuth.value,
  });

  // Save to localStorage
  localStorage.setItem("api-tester-saved-tests", JSON.stringify(savedTests.value));

  testName.value = "";

  toast.add({
    severity: "success",
    summary: "Test Saved",
    detail: `Test "${testName.value}" has been saved`,
    life: 3000,
  });
}

function loadTest(test) {
  // Set all the values from the saved test
  if (test.endpoint.startsWith("/")) {
    // This is a custom endpoint
    selectedEndpointGroup.value = endpointGroups.value.find((g) => g.value === "custom");
    customEndpoint.value = test.endpoint;
  } else {
    // Find the group and endpoint
    // This requires more complex logic that we're simplifying here
    customEndpoint.value = test.endpoint;
  }

  method.value = test.method;
  queryParams.value = [...test.queryParams];
  requestBody.value = test.requestBody;
  addClubFilter.value = test.addClubFilter;
  includeAuth.value = test.includeAuth;
}

function deleteTest(index) {
  if (confirm("Are you sure you want to delete this test?")) {
    savedTests.value.splice(index, 1);
    localStorage.setItem("api-tester-saved-tests", JSON.stringify(savedTests.value));
  }
}

onMounted(() => {
  // Load saved tests from localStorage
  const savedTestsStr = localStorage.getItem("api-tester-saved-tests");
  if (savedTestsStr) {
    try {
      savedTests.value = JSON.parse(savedTestsStr);
    } catch (e) {
      console.error("Error loading saved tests:", e);
    }
  }
});
</script>

<style scoped>
.api-tester-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1rem;
}

h1,
h2,
h3 {
  color: var(--text-color);
}

.auth-section,
.endpoint-section,
.request-section,
.response-section,
.saved-tests-section {
  margin-bottom: 2rem;
  padding: 1rem;
  background-color: var(--surface-card);
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.auth-status {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
  margin-bottom: 1rem;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  max-width: 400px;
}

.endpoint-selector {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1rem;
}

.method-selector {
  margin-bottom: 1rem;
}

.parameters,
.request-body,
.request-options {
  margin-bottom: 1rem;
}

.code-editor {
  font-family: monospace;
  width: 100%;
  background-color: var(--surface-ground);
}

.response-details {
  display: flex;
  gap: 2rem;
  margin-bottom: 1rem;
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

.saved-tests-list {
  margin-bottom: 1rem;
}

.save-test {
  display: flex;
  align-items: flex-end;
  gap: 1rem;
}

/* Responsive adjustments */
@media (max-width: 768px) {
  .endpoint-selector,
  .auth-status {
    grid-template-columns: 1fr;
  }

  .save-test {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
