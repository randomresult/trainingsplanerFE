/**
 * API Test Script for Training Endpoint
 *
 * This script demonstrates what data is returned from the /trainings endpoint
 * It uses the test user account for authentication
 *
 * To run:
 * node apiTest.js
 *
 * NOTE: This is a demonstration script - the actual testing should be done
 * through the web interface (http://localhost:3001/tests/api-tester)
 */

// Import the api service
import { api } from "./services/api.js";

// Test user credentials from apiTester.js
const TEST_USER = {
  email: "harry.glatz@analog.de",
  password: "JuliusL3onard!",
};

// Endpoints to test
const ENDPOINTS = {
  trainings: "/trainings",
  training: "/training", // Testing singular form as well
};

/**
 * Test the GET /trainings and /training endpoints
 */
async function testEndpoints() {
  try {
    console.log("Testing training endpoint...");

    // Authenticate
    console.log(`Authenticating as ${TEST_USER.email}...`);
    const authResponse = await api.login(TEST_USER.email, TEST_USER.password);
    console.log("Authentication successful!");
    console.log(`User: ${authResponse.user?.username || "Unknown"}`);
    console.log(`Role: ${authResponse.role || "Unknown"}`);

    // Get all trainings (plural form)
    console.log("\nFetching from PLURAL endpoint: /trainings");
    const trainingsResponse = await api.get(ENDPOINTS.trainings);

    // Log the response structure
    console.log("\nTrainings response structure:");
    console.log("---------------------------");
    console.log(JSON.stringify(trainingsResponse, null, 2));

    // Basic analysis of the response
    if (trainingsResponse && trainingsResponse.data && Array.isArray(trainingsResponse.data)) {
      console.log(`\nFound ${trainingsResponse.data.length} trainings`);
      console.log(`Response structure has 'data' array and 'meta' object with pagination info`);

      if (trainingsResponse.meta && trainingsResponse.meta.pagination) {
        console.log(`Pagination info: page ${trainingsResponse.meta.pagination.page} of ${trainingsResponse.meta.pagination.pageCount}`);
        console.log(`Total records: ${trainingsResponse.meta.pagination.total}`);
      }

      if (trainingsResponse.data.length > 0) {
        console.log("\nSample training object structure:");
        console.log("---------------------------");
        const sampleTraining = trainingsResponse.data[0];

        // List of important fields in a training
        console.log("Key fields in a training object:");
        console.log(`- documentId: ${sampleTraining.documentId}`);
        console.log(`- Name: ${sampleTraining.Name}`);
        console.log(`- Date: ${sampleTraining.Date}`);
        console.log(`- Minutes: ${sampleTraining.Minutes}`);
        console.log(`- Status: ${sampleTraining.Status}`);

        // Show if the training has exercises
        if (sampleTraining.exercises && Array.isArray(sampleTraining.exercises)) {
          console.log(`- exercises: Array with ${sampleTraining.exercises.length} items`);
        } else {
          console.log("- exercises: Not populated (use ?populate=* to include exercises)");
        }

        // Show if the training has club information
        if (sampleTraining.clubs && Array.isArray(sampleTraining.clubs)) {
          console.log(`- clubs: Array with ${sampleTraining.clubs.length} items`);
        } else {
          console.log("- clubs: Not populated (use ?populate=* to include club information)");
        }
      }
    } else {
      console.log("\nResponse is not an array as expected. Check the actual structure above.");
    }

    // Test with population
    console.log("\nFetching trainings with population...");
    const populatedResponse = await api.get(`${ENDPOINTS.trainings}?populate=*`);
    console.log("Populated response received");

    if (populatedResponse && populatedResponse.data && Array.isArray(populatedResponse.data) && populatedResponse.data.length > 0) {
      const samplePopulated = populatedResponse.data[0];

      console.log("\nSample training with populated relations:");
      console.log("---------------------------");

      // Check if exercises are populated
      if (samplePopulated.exercises && Array.isArray(samplePopulated.exercises)) {
        console.log(`- exercises: Array with ${samplePopulated.exercises.length} items`);
        if (samplePopulated.exercises.length > 0) {
          const exercise = samplePopulated.exercises[0];
          console.log("  Sample exercise:");
          console.log(`  - documentId: ${exercise.documentId}`);
          console.log(`  - Name: ${exercise.Name}`);
          console.log(`  - Minutes: ${exercise.Minutes}`);
          console.log(`  - Description: ${exercise.Description?.substring(0, 50)}...`);
        }
      }

      // Check if clubs are populated
      if (samplePopulated.clubs && Array.isArray(samplePopulated.clubs)) {
        console.log(`- clubs: Array with ${samplePopulated.clubs.length} items`);
        if (samplePopulated.clubs.length > 0) {
          const club = samplePopulated.clubs[0];
          console.log("  Sample club:");
          console.log(`  - documentId: ${club.documentId}`);
          console.log(`  - Name: ${club.Name}`);
        }
      }
    }
    // Now test the singular form
    console.log("\n\n====================================");
    console.log("TESTING SINGULAR ENDPOINT: /training");
    console.log("====================================");

    try {
      console.log("\nFetching from SINGULAR endpoint: /training");
      const trainingResponse = await api.get(ENDPOINTS.training);

      console.log("\nSingular training response structure:");
      console.log("---------------------------");
      console.log(JSON.stringify(trainingResponse, null, 2));

      // Basic analysis of the response
      if (trainingResponse && trainingResponse.data && Array.isArray(trainingResponse.data)) {
        console.log(`\nFound ${trainingResponse.data.length} items in data array from singular endpoint`);
      } else if (trainingResponse && typeof trainingResponse === "object") {
        console.log("\nResponse is an object with structure:");
        console.log(`Top-level keys: ${Object.keys(trainingResponse).join(", ")}`);

        // Check if it's a standard Strapi error response
        if (trainingResponse.error) {
          console.log(`Error message: ${trainingResponse.error.message}`);
          console.log(`Error status: ${trainingResponse.error.status}`);
        }
      } else {
        console.log(`\nResponse type: ${typeof trainingResponse}`);
      }
    } catch (error) {
      console.error("\nError testing singular training endpoint:", error.message);
      console.log("\nNOTE: The singular endpoint '/training' appears to not exist or returns an error.");
      console.log("This is expected behavior - the correct endpoint is the plural form '/trainings'");
      console.log("Strapi v5 typically uses plural form for collection endpoints.");
    }
  } catch (error) {
    console.error("Error testing trainings endpoint:", error);
    console.error("Error details:", error.message);
    if (error.response) {
      console.error("API response:", error.response);
    }
  }
}

// Execute the tests
testEndpoints();
