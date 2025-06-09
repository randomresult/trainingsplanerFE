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

  // Für Gegner und Trainings Many-to-Many Beziehung berücksichtigen
  // WICHTIG: methodische-reihen und exercises sind immer neutral (nicht einem Verein zugehörig)
  if ((url.includes("/opponents") || url.includes("/trainings")) && !url.includes("/methodische-reihen") && !url.includes("/exercises")) {
    const separator = url.includes("?") ? "&" : "?";
    // Für Many-to-Many Beziehung müssen wir nach Clubs filtern
    const finalUrl = `${url}${separator}filters[clubs][id]=${activeClubId}`;
    console.log("Request URL with club filter:", finalUrl);
    return finalUrl;
  }

  // Für andere Entitäten deaktivieren wir die serverseitige Filterung
  return url;
};

export const api = {
  async get(url) {
    const config = {
      headers: {},
    };

    const token = typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // URL mit Club-Filter verarbeiten
    const finalUrl = withClubFilter(url);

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

    const token = typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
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

        // Versuche, einen Fallback zu verwenden, falls User Clubs vorhanden sind
        if (authStore.userClubs && authStore.userClubs.length > 0) {
          console.log("Verwende ersten verfügbaren Club als Fallback");
          const fallbackClub = authStore.userClubs[0];
          activeClubId = fallbackClub.id;

          // Club auch im Store aktualisieren für zukünftige Anfragen
          authStore.activeClubDocumentId = fallbackClub.documentId;
          if (typeof window !== "undefined") {
            localStorage.setItem("activeClubDocumentId", fallbackClub.documentId);
          }
        } else {
          throw new Error("Kein aktiver Club ausgewählt oder Club-ID nicht verfügbar");
        }
      }

      if (!data.data) data.data = {};

      // Füge die Club-Beziehung für alle relevanten Entitäten hinzu
      // WICHTIG: methodische-reihen und exercises sind immer neutral (nicht einem Verein zugehörig)
      if (url.includes("/players") || url.includes("/opponents")) {
        // Für Player/Opponent: one-to-many Beziehung
        data.data = {
          ...data.data,
          club: activeClubId,
        };
      } else if (url.includes("/trainings") && !url.includes("/methodische-reihen") && !url.includes("/exercises")) {
        // Für Trainings: many-to-many Beziehung
        data.data = {
          ...data.data,
          clubs: activeClubId ? [activeClubId] : [],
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

    const token = typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Füge Club zu den Daten hinzu, außer bei Auth-Endpunkten oder Player-Individual-Exercise Updates
    if (!url.includes("auth/") && !url.includes("/players/")) {
      const authStore = useAuthStore();
      const activeClubId = authStore.activeClub?.id;

      if (!activeClubId) {
        console.warn("Kein aktiver Club gefunden oder Club-ID nicht verfügbar:", {
          activeClubDocumentId: authStore.activeClubDocumentId,
          activeClub: authStore.activeClub,
          userClubs: authStore.userClubs,
        });

        // Versuche, einen Fallback zu verwenden, falls User Clubs vorhanden sind
        if (authStore.userClubs && authStore.userClubs.length > 0) {
          console.log("Verwende ersten verfügbaren Club als Fallback");
          const fallbackClub = authStore.userClubs[0];
          activeClubId = fallbackClub.id;

          // Club auch im Store aktualisieren für zukünftige Anfragen
          authStore.activeClubDocumentId = fallbackClub.documentId;
          if (typeof window !== "undefined") {
            localStorage.setItem("activeClubDocumentId", fallbackClub.documentId);
          }
        } else {
          throw new Error("Kein aktiver Club ausgewählt oder Club-ID nicht verfügbar");
        }
      }

      // data.data wird für PUT requests nicht benötigt, da bereits korrekt strukturiert
      // if (!data.data) data.data = {};

      // Füge die Club-Beziehung für alle relevanten Entitäten hinzu
      // WICHTIG: methodische-reihen und exercises sind immer neutral (nicht einem Verein zugehörig)
      // WICHTIG: Für PUT Requests (Player Updates) club nicht überschreiben, da es bereits gesetzt ist
      if (url.includes("/trainings") && !url.includes("/methodische-reihen") && !url.includes("/exercises")) {
        // Für Trainings: many-to-many Beziehung
        data.data = {
          ...data.data,
          clubs: activeClubId ? [activeClubId] : [],
        };
      }
      // Club wird bei PUT Requests für Players/Opponents nicht hinzugefügt, da es bereits gesetzt ist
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

    const token = typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Füge die API-Basis-URL hinzu
    const apiUrl = "https://trainingsplaner-strapi.onrender.com/api";
    const fullUrl = url.startsWith("http") ? url : `${apiUrl}${url}`;

    console.log("API Delete URL:", fullUrl);

    return await $fetch(fullUrl, {
      ...config,
      method: "DELETE",
    });
  },
};
