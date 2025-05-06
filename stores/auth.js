import { defineStore } from "pinia";
import { ref, computed } from "vue";

export const useAuthStore = defineStore("auth", {
  state: () => ({
    user: null,
    token: null,
    role: null,
    activeClubDocumentId: null,
    userClubs: [],
  }),

  getters: {
    isAuthenticated: (state) => !!state.token && !!state.user,
    isAdmin: (state) => state.role === "Admin" || state.role === "admin" || state.role === "Authenticated",
    isUser: (state) => state.role === "User" || state.role === "user",
    activeClub: (state) => state.userClubs.find((club) => club.documentId === state.activeClubDocumentId),
    hasMultipleClubs: (state) => state.userClubs.length > 1,
    activeClubFilter: (state) => {
      if (!state.activeClubDocumentId) return {};
      return {
        filters: {
          Club: {
            documentId: {
              $eq: state.activeClubDocumentId,
            },
          },
        },
      };
    },
  },

  actions: {
    async login(email, password) {
      try {
        const response = await $fetch("https://trainingsplaner-strapi.onrender.com/api/auth/local", {
          method: "POST",
          body: JSON.stringify({
            identifier: email,
            password: password,
          }),
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (response.jwt && response.user) {
          this.token = response.jwt;
          this.user = response.user;

          // Strapi v5 stores roles differently
          if (response.user.role) {
            this.role = response.user.role.name;
          } else if (response.user.roles && response.user.roles.length > 0) {
            this.role = response.user.roles[0].name;
          } else {
            this.role = "Authenticated";
          }

          if (typeof window !== "undefined") {
            localStorage.setItem("auth_token", response.jwt);
            localStorage.setItem("auth_user", JSON.stringify(response.user));
            localStorage.setItem("auth_role", this.role);
          }
        }

        return response;
      } catch (error) {
        console.error("Login error:", error);
        throw error;
      }
    },

    logout() {
      this.token = null;
      this.user = null;
      this.role = null;
      this.activeClubDocumentId = null;
      this.userClubs = [];

      if (typeof window !== "undefined") {
        localStorage.removeItem("auth_token");
        localStorage.removeItem("auth_user");
        localStorage.removeItem("auth_role");
        localStorage.removeItem("activeClubDocumentId");
      }

      navigateTo("/login");
    },

    async initializeFromStorage() {
      if (typeof window !== "undefined") {
        const token = localStorage.getItem("auth_token");
        const user = localStorage.getItem("auth_user");
        const role = localStorage.getItem("auth_role");
        const clubId = localStorage.getItem("activeClubDocumentId");

        if (token && user) {
          this.token = token;
          this.user = JSON.parse(user);
          this.role = role;

          // Lade zuerst die Clubs
          await this.loadUserClubs();

          // Setze den aktiven Club
          if (clubId && this.userClubs.some((club) => club.documentId === clubId)) {
            this.activeClubDocumentId = clubId;
          } else if (this.userClubs.length > 0) {
            // Wenn kein Club gespeichert ist oder der gespeicherte nicht gefunden wurde,
            // setze den ersten verfügbaren Club
            this.setActiveClub(this.userClubs[0].documentId);
          }

          console.log("Auth Store initialisiert:", {
            activeClubDocumentId: this.activeClubDocumentId,
            activeClub: this.activeClub,
            userClubs: this.userClubs,
          });
        }
      }
    },

    async setActiveClub(clubDocumentId) {
      // Wenn der gleiche Club gewählt wird, nichts tun
      if (this.activeClubDocumentId === clubDocumentId) {
        return;
      }

      this.activeClubDocumentId = clubDocumentId;
      // Speichern in localStorage für Persistenz
      localStorage.setItem("activeClubDocumentId", clubDocumentId);

      // Trigger ein Custom Event für den Club-Wechsel
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("club-changed", {
            detail: { clubDocumentId },
          })
        );
      }

      // Seite nur neu laden, wenn es eine echte Änderung gab
      window.location.reload();
    },

    async loadUserClubs() {
      try {
        console.log("loadUserClubs: Starting with token:", this.token ? "Token exists" : "No token");

        // Korrekter Plural-Endpunkt: 'clubs' statt 'Club'
        const response = await $fetch("https://trainingsplaner-strapi.onrender.com/api/clubs?populate=Managers", {
          method: "GET",
          headers: {
            Authorization: `Bearer ${this.token}`,
            "Content-Type": "application/json",
          },
        });

        if (!response.data) {
          console.error("Keine Daten in der API-Antwort");
          return;
        }

        // Debug
        console.log("API Response:", response);

        // Strapi v5 Response-Struktur
        const clubs = response.data.map((club) => {
          console.log("Processing club:", club);
          return {
            id: club.id,
            documentId: club.documentId,
            Name: club.Name,
            ClubId: club.ClubId,
            Managers: club.Managers || [],
          };
        });

        console.log("Processed clubs:", clubs);

        // Alle Clubs dem Benutzer zuweisen, ohne komplizierte Filterung
        this.userClubs = clubs;
        console.log("All clubs assigned to user:", this.userClubs);

        // Lade gespeicherten Club aus localStorage
        const savedClubId = localStorage.getItem("activeClubDocumentId");
        console.log("Saved club documentId from localStorage:", savedClubId);

        if (savedClubId && this.userClubs.some((club) => club.documentId === savedClubId)) {
          console.log(`Found saved club with documentId ${savedClubId} in user's clubs`);
          // Setze den Club direkt ohne reload
          this.activeClubDocumentId = savedClubId;
        } else if (this.userClubs.length > 0 && !this.activeClubDocumentId) {
          // Setze den ersten Club als aktiv, wenn keiner gespeichert ist
          // und kein aktiver Club gesetzt ist
          console.log(`No saved club found or not valid, setting first club: ${this.userClubs[0].Name}`);
          this.activeClubDocumentId = this.userClubs[0].documentId;
          localStorage.setItem("activeClubDocumentId", this.userClubs[0].documentId);
        }

        console.log("Active club set to:", this.activeClubDocumentId, "Active club object:", this.activeClub);
      } catch (error) {
        console.error("Fehler beim Laden der Vereine:", error);
        console.error("Stack:", error.stack);
        this.userClubs = [];
      }
    },
  },
});
