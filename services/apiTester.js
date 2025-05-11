/**
 * API Tester Service
 *
 * Provides helper functions for testing authenticated API endpoints
 * Includes pre-configured endpoints, example request bodies, and response parsing utilities
 */
import { api } from "~/services/api";

// Default test user credentials
export const TEST_USER = {
  email: "harry.glatz@analog.de",
  password: "JuliusL3onard!",
};

// List of endpoint groups with their names and values
export const endpointGroups = [
  { name: "Players", value: "players" },
  { name: "Exercises", value: "exercises" },
  { name: "Trainings", value: "trainings" },
  { name: "Opponents", value: "opponents" },
  { name: "Clubs", value: "clubs" },
  { name: "Methodische Reihen", value: "methodische-reihen" },
  { name: "Custom", value: "custom" },
];

/**
 * Returns a list of available endpoints for a group
 * @param {string} groupValue - The value of the endpoint group
 * @returns {Array} - List of available endpoints
 */
export function getEndpointsForGroup(groupValue) {
  switch (groupValue) {
    case "players":
      return [
        { name: "Get All Players", value: "/players", method: "GET" },
        { name: "Get Player by ID", value: "/players/{id}", method: "GET" },
        { name: "Get Players with Populate", value: "/players?populate=*", method: "GET" },
        { name: "Create Player", value: "/players", method: "POST" },
        { name: "Update Player", value: "/players/{id}", method: "PUT" },
        { name: "Delete Player", value: "/players/{id}", method: "DELETE" },
      ];
    case "exercises":
      return [
        { name: "Get All Exercises", value: "/exercises", method: "GET" },
        { name: "Get Exercise by ID", value: "/exercises/{id}", method: "GET" },
        { name: "Get Exercises with Populate", value: "/exercises?populate=*", method: "GET" },
        { name: "Get Exercises by Category", value: "/exercises?filters[categories][id][$eq]={id}", method: "GET" },
        { name: "Create Exercise", value: "/exercises", method: "POST" },
        { name: "Update Exercise", value: "/exercises/{id}", method: "PUT" },
        { name: "Delete Exercise", value: "/exercises/{id}", method: "DELETE" },
      ];
    case "trainings":
      return [
        { name: "Get All Trainings", value: "/trainings", method: "GET" },
        { name: "Get Training by ID", value: "/trainings/{id}", method: "GET" },
        { name: "Get Trainings with Populate", value: "/trainings?populate=*", method: "GET" },
        { name: "Get Recent Trainings", value: "/trainings?sort=Date:desc&pagination[limit]=10", method: "GET" },
        { name: "Create Training", value: "/trainings", method: "POST" },
        { name: "Update Training", value: "/trainings/{id}", method: "PUT" },
        { name: "Delete Training", value: "/trainings/{id}", method: "DELETE" },
      ];
    case "opponents":
      return [
        { name: "Get All Opponents", value: "/opponents", method: "GET" },
        { name: "Get Opponent by ID", value: "/opponents/{id}", method: "GET" },
        { name: "Get Opponents with Populate", value: "/opponents?populate=*", method: "GET" },
        { name: "Create Opponent", value: "/opponents", method: "POST" },
        { name: "Update Opponent", value: "/opponents/{id}", method: "PUT" },
        { name: "Delete Opponent", value: "/opponents/{id}", method: "DELETE" },
      ];
    case "clubs":
      return [
        { name: "Get All Clubs", value: "/clubs", method: "GET" },
        { name: "Get Club by ID", value: "/clubs/{id}", method: "GET" },
        { name: "Get Clubs with Populate", value: "/clubs?populate=*", method: "GET" },
        { name: "Get Clubs with Managers", value: "/clubs?populate=Managers", method: "GET" },
        { name: "Get Clubs with Players", value: "/clubs?populate=Players", method: "GET" },
        { name: "Create Club", value: "/clubs", method: "POST" },
        { name: "Update Club", value: "/clubs/{id}", method: "PUT" },
        { name: "Delete Club", value: "/clubs/{id}", method: "DELETE" },
      ];
    case "methodische-reihen":
      return [
        { name: "Get All Methodische Reihen", value: "/methodische-reihen", method: "GET" },
        { name: "Get Methodische Reihe by ID", value: "/methodische-reihen/{id}", method: "GET" },
        { name: "Get Methodische Reihen with Populate", value: "/methodische-reihen?populate=*", method: "GET" },
        { name: "Get Player Progresses", value: "/player-progresses", method: "GET" },
        { name: "Create Methodische Reihe", value: "/methodische-reihen", method: "POST" },
        { name: "Update Methodische Reihe", value: "/methodische-reihen/{id}", method: "PUT" },
        { name: "Delete Methodische Reihe", value: "/methodische-reihen/{id}", method: "DELETE" },
      ];
    case "custom":
    default:
      return [];
  }
}

/**
 * Checks if an endpoint exists
 * @param {string} endpoint - The endpoint to check
 * @returns {boolean} - Whether the endpoint exists
 */
export function checkEndpointExists(endpoint) {
  // Simple check for now - could be expanded to check against a more comprehensive list
  if (!endpoint) return false;

  // Strip query parameters
  const baseEndpoint = endpoint.split("?")[0];

  // Check if it's a valid endpoint pattern (more advanced validation could be added)
  return baseEndpoint.startsWith("/");
}

/**
 * Generates an example request body based on the endpoint
 * @param {string} endpoint - The endpoint to generate a body for
 * @returns {string} - JSON string of the example body
 */
export function generateExampleBody(endpoint) {
  // Extract collection name from the endpoint
  const parts = endpoint.split("/");
  const collection = parts[1]; // e.g., "players" from "/players"

  // Handle endpoints with IDs
  const hasId = endpoint.includes("{id}");

  switch (collection) {
    case "players":
      return JSON.stringify(
        {
          data: {
            firstname: "Example",
            Name: "Player",
            QTTR: 1500,
            dateofbirth: new Date().toISOString().split("T")[0],
            Height: 175,
            playerlevel: "1", // ID of playerlevel
            club: "1", // ID of club
          },
        },
        null,
        2
      );

    case "exercises":
      return JSON.stringify(
        {
          data: {
            Name: "Example Exercise",
            Description: "Example exercise description",
            Minutes: 15,
            categories: ["1"], // IDs of categories
            focusareas: ["1"], // IDs of focusareas
            level: "1", // ID of level
          },
        },
        null,
        2
      );

    case "trainings":
      return JSON.stringify(
        {
          data: {
            Name: "Example Training",
            Date: new Date().toISOString().split("T")[0],
            Minutes: 120,
            Status: "draft",
            exercises: ["1", "2"], // IDs of exercises
            clubs: ["1"], // IDs of clubs
          },
        },
        null,
        2
      );

    case "opponents":
      return JSON.stringify(
        {
          data: {
            Name: "Example Opponent",
            Club: "Example Club",
            QTTR: 1600,
            club: "1", // ID of club
          },
        },
        null,
        2
      );

    case "clubs":
      return JSON.stringify(
        {
          data: {
            Name: "Example Club",
            Email: "example@club.com",
            ClubStatus: "active",
            Managers: ["1"], // IDs of managers
          },
        },
        null,
        2
      );

    case "methodische-reihen":
      return JSON.stringify(
        {
          data: {
            name: "Example Reihe",
            category: "Example Category",
            goal: "Example Goal",
            description: "Example description",
            exercises: ["1", "2"], // IDs of exercises
          },
        },
        null,
        2
      );

    case "player-progresses":
      return JSON.stringify(
        {
          data: {
            player: "1", // ID of player
            methodicalSeries: "1", // ID of methodical series
            completedExercises: [1, 2], // IDs of completed exercises
            mastered: false,
          },
        },
        null,
        2
      );

    default:
      return '{\n  "data": {\n    \n  }\n}';
  }
}

/**
 * Parse API response for better display
 * @param {Object} response - The API response
 * @returns {Object} - Parsed response with metadata
 */
export function parseResponse(response) {
  if (!response) return null;

  try {
    // Extract metadata if available
    const metadata = {};
    if (response.meta) {
      metadata.pagination = response.meta.pagination;
    }

    // Extract data
    const data = response.data || response;

    // Return structured data with metadata
    return {
      data,
      metadata,
      rawResponse: response,
    };
  } catch (error) {
    console.error("Error parsing response:", error);
    return {
      data: response,
      metadata: {},
      error: "Failed to parse response",
    };
  }
}

/**
 * Perform an API request using test user credentials
 * @param {string} endpoint - API endpoint to call
 * @param {string} method - HTTP method (GET, POST, PUT, DELETE)
 * @param {Object} options - Request options
 * @param {Object} options.body - Request body for POST/PUT requests
 * @param {boolean} options.includeAuth - Whether to include auth token
 * @param {boolean} options.withClubFilter - Whether to include club filter
 * @returns {Promise<Object>} - API response
 */
export async function makeTestRequest(endpoint, method, options = {}) {
  const { body, includeAuth = true, withClubFilter = true } = options;

  try {
    let response;

    switch (method.toUpperCase()) {
      case "GET":
        response = await api.get(endpoint, { withClubFilter });
        break;
      case "POST":
        response = await api.post(endpoint, body, { withClubFilter });
        break;
      case "PUT":
        response = await api.put(endpoint, body, { withClubFilter });
        break;
      case "DELETE":
        response = await api.delete(endpoint, { withClubFilter });
        break;
      default:
        throw new Error(`Unsupported HTTP method: ${method}`);
    }

    return response;
  } catch (error) {
    console.error("API Test Request failed:", error);

    // Return structured error for display in the tester UI
    return {
      error: true,
      status: error.status || 500,
      message: error.message || "Unknown error",
      data: error.data || null,
    };
  }
}

/**
 * Get a list of all endpoints for documentation
 * @returns {Array} - List of all available endpoints
 */
export function getAllEndpoints() {
  let allEndpoints = [];

  endpointGroups.forEach((group) => {
    if (group.value !== "custom") {
      const endpoints = getEndpointsForGroup(group.value);
      allEndpoints = [
        ...allEndpoints,
        ...endpoints.map((endpoint) => ({
          ...endpoint,
          group: group.name,
        })),
      ];
    }
  });

  return allEndpoints;
}
