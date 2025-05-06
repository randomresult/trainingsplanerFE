import { useAuthStore } from "~/stores/auth";

// Hilfsfunktion für API-Aufrufe mit Club-Filter
export const withClubFilter = (url) => {
  const authStore = useAuthStore();

  // Prüfe, ob ein aktiver Club existiert
  if (!authStore.activeClub) {
    console.warn("Kein aktiver Club gefunden:", {
      activeClubDocumentId: authStore.activeClubDocumentId,
      activeClub: authStore.activeClub,
      userClubs: authStore.userClubs,
    });
    return url;
  }

  const activeClubId = authStore.activeClub.id;

  // Für Gegner und Trainings behalten wir die normale Filterlogik bei
  if (url.includes("/opponents") || url.includes("/trainings")) {
    const separator = url.includes("?") ? "&" : "?";
    const finalUrl = `${url}${separator}populate=*&filters[$and][0][club][id][$eq]=${activeClubId}`;
    console.log("Request URL with club filter:", finalUrl);
    return finalUrl;
  }

  return url;
};

export const api = {
  async get(url) {
    const config = {
      headers: {},
    };

    const token = localStorage.getItem("auth_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Füge Club-Filter hinzu, außer bei Auth-Endpunkten
    const finalUrl = url.includes("auth/") ? url : withClubFilter(url);

    // Füge die API-Basis-URL hinzu
    const apiUrl = "https://trainingsplaner-strapi.onrender.com/api";
    const fullUrl = finalUrl.startsWith("http") ? finalUrl : `${apiUrl}${finalUrl}`;

    console.log("API Request URL:", fullUrl);

    return await $fetch(fullUrl, {
      ...config,
      method: "GET",
    });
  },

  async post(url, data) {
    const config = {
      headers: {
        "Content-Type": "application/json",
      },
    };

    const token = localStorage.getItem("auth_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Füge Club zu den Daten hinzu, außer bei Auth-Endpunkten
    if (!url.includes("auth/")) {
      const authStore = useAuthStore();
      const activeClubId = authStore.activeClub?.id;

      if (!activeClubId) {
        console.warn("Kein aktiver Club gefunden oder Club-ID nicht verfügbar:", {
          activeClubDocumentId: authStore.activeClubDocumentId,
          activeClub: authStore.activeClub,
          userClubs: authStore.userClubs,
        });
        throw new Error("Kein aktiver Club ausgewählt oder Club-ID nicht verfügbar");
      }

      if (!data.data) data.data = {};

      // Füge die Club-Beziehung für alle relevanten Entitäten hinzu
      if (url.includes("/players") || url.includes("/opponents") || url.includes("/trainings")) {
        // Strapi v5: Verknüpfe mit dem Club
        data.data = {
          ...data.data,
          club: activeClubId,
        };
      }
    }

    // Füge die API-Basis-URL hinzu
    const apiUrl = "https://trainingsplaner-strapi.onrender.com/api";
    const fullUrl = url.startsWith("http") ? url : `${apiUrl}${url}`;

    console.log("API Post URL:", fullUrl);
    console.log("API Post Data:", data);

    return await $fetch(fullUrl, {
      ...config,
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async put(url, data) {
    const config = {
      headers: {
        "Content-Type": "application/json",
      },
    };

    const token = localStorage.getItem("auth_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Füge die API-Basis-URL hinzu
    const apiUrl = "https://trainingsplaner-strapi.onrender.com/api";
    const fullUrl = url.startsWith("http") ? url : `${apiUrl}${url}`;

    console.log("API Put URL:", fullUrl);
    console.log("API Put Data:", data);

    return await $fetch(fullUrl, {
      ...config,
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  async delete(url) {
    const config = {
      headers: {},
    };

    const token = localStorage.getItem("auth_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return await $fetch(url, {
      ...config,
      method: "DELETE",
    });
  },
};
