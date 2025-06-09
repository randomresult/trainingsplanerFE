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
    isPlayer: (state) => !!state.user?.player,
    isTrainer: (state) => (state.role === "Admin" || state.role === "admin" || state.role === "Authenticated") && !state.user?.player,
    isPlayerOnly: (state) => !!state.user?.player && state.role !== "Admin" && state.role !== "admin" && state.role !== "Authenticated",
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

          // Load player profile if user has one
          await this.loadUserPlayer();

          if (typeof window !== "undefined") {
            localStorage.setItem("auth_token", response.jwt);
            localStorage.setItem("auth_user", JSON.stringify(this.user));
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
      const wasPlayer = this.isPlayerOnly;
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
      // Keine Weiterleitung mehr hier!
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

      // Seite nur neu laden, wenn es eine echte Änderung gab und nicht für Spieler
      if (!this.isPlayerOnly) {
        window.location.reload();
      }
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

    async loadUserPlayer() {
      try {
        if (!this.user?.id || !this.token) return;

        console.log("Loading player profile for user ID:", this.user.id);

        // Use /users/me endpoint which is accessible by the authenticated user
        const response = await $fetch("https://trainingsplaner-strapi.onrender.com/api/users/me?populate=player", {
          method: "GET",
          headers: {
            Authorization: `Bearer ${this.token}`,
            "Content-Type": "application/json",
          },
        });

        console.log("User /me API response:", response);

        if (response?.player) {
          this.user.player = response.player;
          console.log("Player profile loaded:", this.user.player);
        } else {
          console.log("No player profile found for this user");
          // Try to find player by searching all players that have this user
          await this.findPlayerByUser();
        }
      } catch (error) {
        console.error("Error loading player profile:", error);
        // Try alternative approach
        await this.findPlayerByUser();
      }
    },

    async findPlayerByUser() {
      try {
        if (!this.user?.id || !this.token) return;

        console.log("Searching for player with user ID:", this.user.id);

        // Get all players and find the one with matching user.id
        const response = await $fetch("https://trainingsplaner-strapi.onrender.com/api/players?populate=user", {
          method: "GET",
          headers: {
            Authorization: `Bearer ${this.token}`,
            "Content-Type": "application/json",
          },
        });

        console.log("All players response:", response);
        console.log("Looking for user ID:", this.user.id);
        console.log("Looking for user documentId:", this.user.documentId);

        if (response?.data && response.data.length > 0) {
          // Debug: Show all player-user relationships
          response.data.forEach((player, index) => {
            console.log(`Player ${index}: ${player.Name} ${player.firstname}`);
            console.log(`  - User ID: ${player.user?.id || "NO USER"}`);
            console.log(`  - User documentId: ${player.user?.documentId || "NO DOCUMENT ID"}`);
          });

          // Try to find player by user.id first
          let myPlayer = response.data.find((player) => player.user?.id === this.user.id);

          // If not found by id, try by documentId
          if (!myPlayer && this.user.documentId) {
            myPlayer = response.data.find((player) => player.user?.documentId === this.user.documentId);
            console.log("Trying search by documentId:", this.user.documentId);
          }

          // If still not found, try by user.id as string
          if (!myPlayer) {
            myPlayer = response.data.find((player) => String(player.user?.id) === String(this.user.id));
            console.log("Trying search by stringified ID");
          }

          // TEMPORARY: If still not found and username contains "leo", use Leonard Frör
          if (!myPlayer && this.user.username && this.user.username.toLowerCase().includes("leo")) {
            myPlayer = response.data.find((player) => player.firstname && player.firstname.toLowerCase().includes("leo"));
            if (myPlayer) {
              console.log("TEMPORARY: Using Leo based on username match");
            }
          }

          if (myPlayer) {
            this.user.player = myPlayer;
            console.log("Player profile found via search:", this.user.player);
          } else {
            console.log("No player found that belongs to this user");
            console.log("Available user IDs in players:", response.data.map((p) => p.user?.id).filter(Boolean));
            console.log("Available user documentIds in players:", response.data.map((p) => p.user?.documentId).filter(Boolean));
          }
        } else {
          console.log("No players found in system");
        }
      } catch (error) {
        console.error("Error searching for player:", error);
      }
    },
  },
});
