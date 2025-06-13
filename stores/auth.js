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
        console.log("Login attempt to:", "https://trainingsplaner-strapi.onrender.com/api/auth/local");
        console.log("Login payload:", { identifier: email, password: "***" });
        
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
        
        console.log("Login response received:", response);
        console.log("User confirmed status:", response.user?.confirmed);
        console.log("User confirmed type:", typeof response.user?.confirmed);
        console.log("Full user object:", response.user);

        if (response.jwt && response.user) {
          // Check if user is confirmed
          if (!response.user.confirmed) {
            console.log("Blocking login because user not confirmed:", {
              confirmed: response.user.confirmed,
              email: response.user.email
            });
            throw new Error("Dein Account wartet noch auf Bestätigung durch den Trainer. Bitte wende dich an deinen Verein.");
          }

          this.token = response.jwt;
          this.user = response.user;

          // Strapi v5 stores roles differently
          if (response.user.role) {
            this.role = response.user.role.name;
          } else if (response.user.roles && response.user.roles.length > 0) {
            this.role = response.user.roles[0].name;
          } else {
            // Fallback: If no role set, try to determine based on player profile first
            console.log("No role found, checking for player profile...");
            this.role = "Authenticated";
          }

          // Load player profile if user has one
          await this.loadUserPlayer();
          
          // If no role was set but user has a player profile, set Player role
          if (!response.user.role && this.user.player) {
            console.log("User has player profile but no role - setting to Player");
            this.role = "Player";
          }

          // Cache full player data after successful login and perform initial sync
          if (this.user.player) {
            await this.cachePlayerData();
            
            // Trigger initial data sync with progress tracking
            try {
              const { pwaApi } = await import('~/services/pwa-api')
              await pwaApi.performInitialSync(this.user.player.documentId)
            } catch (syncError) {
              console.error('Initial sync failed:', syncError)
            }
          }

          if (typeof window !== "undefined") {
            localStorage.setItem("auth_token", response.jwt);
            localStorage.setItem("auth_user", JSON.stringify(this.user));
            localStorage.setItem("auth_role", this.role);
          }
        }

        return response;
      } catch (error) {
        console.error("Login error:", error);
        console.error("Error details:", {
          message: error.message,
          status: error.status,
          statusText: error.statusText,
          data: error.data
        });
        
        // Enhanced error message for user
        let userMessage = "Anmeldung fehlgeschlagen.";
        
        if (error.message?.includes("Failed to fetch")) {
          userMessage = "Server nicht erreichbar. Bitte überprüfe deine Internetverbindung oder versuche es später erneut.";
        } else if (error.status === 400) {
          userMessage = "Ungültige Anmeldedaten. Bitte überprüfe E-Mail und Passwort.";
        } else if (error.status === 429) {
          userMessage = "Zu viele Anmeldeversuche. Bitte warte einen Moment und versuche es erneut.";
        } else if (error.data?.error?.message) {
          userMessage = error.data.error.message;
        }
        
        // Create enhanced error for UI
        const enhancedError = new Error(userMessage);
        enhancedError.originalError = error;
        throw enhancedError;
      }
    },

    async register(email, password, username, clubDocumentId, firstName, lastName) {
      try {
        // Use custom registration endpoint that handles all fields at once
        const response = await $fetch("https://trainingsplaner-strapi.onrender.com/api/custom-register", {
          method: "POST",
          body: JSON.stringify({
            username: username,
            email: email,
            password: password,
            clubDocumentId: clubDocumentId,
            firstName: firstName,
            lastName: lastName,
          }),
          headers: {
            "Content-Type": "application/json",
          },
        });

        console.log("Custom registration response:", response);

        // For pending users, we don't store auth data yet
        // They need to be approved first
        return response;
      } catch (error) {
        console.error("Registration error:", error);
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

        // Check if offline first
        const isOnline = navigator?.onLine ?? true;
        
        if (!isOnline) {
          console.log("Offline - loading clubs from cache");
          const cachedClubs = localStorage.getItem("cached_clubs");
          if (cachedClubs) {
            this.userClubs = JSON.parse(cachedClubs);
            return;
          } else {
            console.log("No cached clubs available");
            return;
          }
        }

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

        // Role-based club assignment: Admin -> all, Player -> their club, Trainer -> managed clubs
        if (this.isAdmin) {
          this.userClubs = clubs;
          console.log("Admin user - all clubs assigned:", this.userClubs);
        } else if (this.isPlayer) {
          // Player: Get clubs through their player profile
          this.userClubs = clubs.filter(club => {
            const playerClub = this.user.player?.Club;
            const playerTeamClub = this.user.player?.team?.Club;
            return (playerClub && (playerClub.documentId === club.documentId || playerClub.id === club.id)) ||
                   (playerTeamClub && (playerTeamClub.documentId === club.documentId || playerTeamClub.id === club.id));
          });
          console.log("Player user - clubs from player profile:", this.userClubs);
        } else {
          // Trainer: Only clubs where they are managers
          this.userClubs = clubs.filter(club => 
            club.Managers && club.Managers.some(manager => 
              manager.id === this.user.id || manager.documentId === this.user.documentId
            )
          );
          console.log("Trainer user - managed clubs:", this.userClubs);
        }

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
        
        // Cache clubs for offline use
        if (typeof window !== "undefined" && this.userClubs.length > 0) {
          localStorage.setItem("cached_clubs", JSON.stringify(this.userClubs));
        }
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

        // Check if we're offline first
        const isOnline = navigator?.onLine ?? true;
        
        if (!isOnline) {
          console.log("Offline - loading player from local storage if available");
          await this.loadPlayerFromCache();
          return;
        }

        // Use /users/me endpoint which is accessible by the authenticated user
        console.log("Making request with token:", this.token ? "exists" : "missing");
        const response = await $fetch("https://trainingsplaner-strapi.onrender.com/api/users/me?populate[player][populate]=Club", {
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
          
          // Cache player data for offline use
          await this.cachePlayerData();
        } else {
          console.log("No player profile found for this user");
          // Try to find player by searching all players that have this user
          await this.findPlayerByUser();
        }
      } catch (error) {
        console.error("Error loading player profile:", error);
        
        // If network error or offline, try to load from cache
        if (error.message?.includes("Failed to fetch") || !navigator.onLine) {
          console.log("Network error - falling back to cached player data");
          await this.loadPlayerFromCache();
          return;
        }
        
        // If 401 error, skip player search - user might not have proper permissions yet
        if (error.status === 401) {
          console.log("401 error - skipping player profile search. User may need role assignment.");
          return;
        }
        
        // Try alternative approach for other errors
        await this.findPlayerByUser();
      }
    },

    async findPlayerByUser() {
      try {
        if (!this.user?.id || !this.token) return;

        console.log("Searching for player with user ID:", this.user.id);

        // Get all players and find the one with matching user.id
        console.log("Making players request with token:", this.token ? "exists" : "missing");
        const response = await $fetch("https://trainingsplaner-strapi.onrender.com/api/players?populate[user]=*&populate[Club]=*", {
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


          if (myPlayer) {
            this.user.player = myPlayer;
            console.log("Player profile found via search:", this.user.player);
          } else {
            console.log("No player found that belongs to this user");
            console.log("Available user IDs in players:", response.data.map((p) => p.user?.id).filter(Boolean));
            console.log("Available user documentIds in players:", response.data.map((p) => p.user?.documentId).filter(Boolean));
            
            // For new users without player profile, this is normal
            // They can be trainers or need to have a player profile created by an admin
          }
        } else {
          console.log("No players found in system");
        }
      } catch (error) {
        console.error("Error searching for player:", error);
        
        // If 401 error, user doesn't have permission to search players
        if (error.status === 401) {
          console.log("401 error - user cannot search players. This is normal for users without proper role assignment.");
          return;
        }
      }
    },

    async cachePlayerData() {
      try {
        if (typeof window !== "undefined" && this.user?.player) {
          localStorage.setItem("cached_player", JSON.stringify(this.user.player));
          console.log("Player data cached for offline use");
        }
      } catch (error) {
        console.error("Error caching player data:", error);
      }
    },

    async loadPlayerFromCache() {
      try {
        if (typeof window !== "undefined") {
          const cachedPlayer = localStorage.getItem("cached_player");
          if (cachedPlayer) {
            this.user.player = JSON.parse(cachedPlayer);
            console.log("Player data loaded from cache:", this.user.player);
            return true;
          }
        }
        return false;
      } catch (error) {
        console.error("Error loading player from cache:", error);
        return false;
      }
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

          // Check if offline and load cached player data first
          if (!navigator.onLine) {
            await this.loadPlayerFromCache();
          }

          // Lade zuerst die Clubs (nur wenn online)
          if (navigator.onLine) {
            await this.loadUserClubs();
          } else {
            // Load clubs from cache if offline
            const cachedClubs = localStorage.getItem("cached_clubs");
            if (cachedClubs) {
              this.userClubs = JSON.parse(cachedClubs);
            }
          }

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
            offline: !navigator.onLine
          });
        }
      }
    },
  },
});
