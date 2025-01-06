# Trainings-Management System - Project Scope

## **Project Overview**
Ein System zur Verwaltung von Trainingseinheiten, methodischen Reihen, Spielern und Gegnern.

## **Core Objectives**
1. Verwaltung von Trainingseinheiten
   - Flexible Trainingsdauer ohne zeitliche Begrenzung
   - Hinweis auf übliche Trainingsdauer von 120 Minuten
   - Übersichtliche Darstellung der 10 aktuellsten Trainings
   - Separates Archiv für ältere Trainings mit erweiterten Funktionen:
     - Tabellarische Übersicht aller Trainings
     - Sortierung nach Datum, Name und Status
     - Paginierung für bessere Übersichtlichkeit
     - Schnellzugriff auf Details und Vorlagenerstellung
2. Organisation methodischer Reihen
3. Spieler- und Gegnerverwaltung
4. Detaillierte Dokumentation von Trainingsabläufen

## **Technical Architecture**

### **Integrations**
- Nuxt.js Framework
- Vue.js Components
- Strapi v5 Backend
  - WICHTIG: Verwendet documentId statt numerischer IDs für die meisten API-Aufrufe
  - API-Pfad-Format: `/api/[collection-name]/[collection-name]/[documentId]`
  - Authentifizierung erforderlich für alle API-Endpunkte
  - Ausnahmen müssen explizit dokumentiert werden

### **Functions**
- CRUD-Operationen für Trainings
- CRUD-Operationen für methodische Reihen
- Spieler- und Gegnerverwaltung
- Dokumentenbasierte ID-Verwaltung

### **UI Features**
- Responsive Design
- Kompaktes Hauptmenü mit optimierter Navigation:
  - Dashboard (Icon)
  - Training
    - Aktuelle Trainings (letzte 10)
    - Archiv mit Tabellenansicht
    - Sortier- und Filterfunktionen
    - Paginierung mit anpassbarer Seitengröße
  - Spieler
  - Gegner
  - MÜR (Methodische Übungsreihen)
  - Übungen
  - Analyse
- Dynamische Routing-Struktur mit [id] und [documentId] Pattern
- Detailansichten für alle Hauptentitäten:
  - Spieleransicht mit zweispaltigem Kopfbereich
  - Übersichtliche Darstellung von Spielerinfos
  - Visuelle Trainingsteilnahme-Matrix
  - Responsive Layouts für alle Bildschirmgrößen
- Wiederverwendbare Filterkomponenten:
  - FilterSection für flexible Entitätsfilterung
  - Unterstützung für Kategorien, Schwerpunkte und Level
  - Vorbereitet für zukünftige Erweiterungen (Spieler, Teams etc.)
  - Responsive Checkbox-basierte Filterauswahl

### **User Features**
- Trainings erstellen und bearbeiten
- Methodische Reihen verwalten
- Spieler- und Gegnerprofile pflegen
- Trainertisch-Einträge:
  - Schwerpunkte dokumentieren (gearbeitet/zu verbessern)
  - Notizen zum Training
  - Datumsbezogene Einträge

## **Data Structures**
- Trainings
- Methodische Reihen
  - Übungen mit Kategorien und Schwerpunkten
  - Spielerfortschritte
    - Abgeschlossene Übungen
    - Beherrschungsstatus
    - Zeitstempel der letzten Aktualisierung
- Spieler
  - Persönliche Informationen
  - Trainingsgruppen und Teams
  - Ausrüstung und Material
  - Spielerfortschritte
  - Match-Analysen
  - Battlebook-Einträge
- Gegner

## **Methodische Reihen - Implementierungsdetails**

### **Datenstruktur**
```javascript
methodicalSeries: {
  id: number,
  documentId: string,
  name: string,
  category: string,
  goal: string,
  description: string,
  exercises: [{
    id: number,
    documentId: string,
    name: string,
    type: string,
    minutes: number,
    description: string,
    categories: Array,
    focusareas: Array
  }]
}

playerProgress: [{
  id: number,
  documentId: string,
  player: {
    id: number,
    firstname: string,
    Name: string
  },
  completedExercises: number[],
  lastUpdated: string,
  mastered: boolean,
  showDetails: boolean
}]
```

### **API-Endpunkte**
- GET `/api/methodische-reihen?filters[documentId][$eq]=${documentId}&populate[exercises][populate]=*&populate[playerProgresses][populate][player][populate]=*`
- PUT `/api/player-progresses/${documentId}`
- GET `/api/player-progresses?filters[player][id][$eq]=${playerId}&populate[methodicalSeries]=*`

### **Besonderheiten**
1. Beherrschungsstatus:
   - Kann nur als "beherrscht" markiert werden, wenn alle Übungen abgeschlossen sind
   - Automatische Validierung vor dem Setzen des Status
   - Warnung bei unvollständigen Übungen

2. Fortschrittsverfolgung:
   - Detaillierte Ansicht der abgeschlossenen Übungen pro Spieler
   - Zeitstempel der letzten Aktualisierung
   - Expandierbare Detailansicht für jede Übung
   - Unterstützung für Übungen in mehreren methodischen Reihen
   - Korrekte Aktualisierung aller betroffenen Reihen beim Trainingsabschluss

3. Datenverarbeitung:
   - Verwendung von documentId für alle API-Aufrufe
   - Robuste Fehlerbehandlung bei fehlenden Daten
   - Automatische Datenstrukturierung nach API-Antwort
   - Vollständiges Laden aller benötigten Relationen mit populate=*

4. Trainingsabschluss:
   - Mehrfachzuordnung von Übungen zu methodischen Reihen möglich
   - Automatische Aktualisierung aller relevanten Spielerfortschritte
   - Verwendung von documentId für alle Update-Operationen
   - Robuste Fehlerbehandlung bei parallelen Updates

## **Spieler - Implementierungsdetails**

### **Datenstruktur**
```javascript
player: {
  id: number,
  documentId: string,
  firstname: string,
  Name: string,
  QTTR: number,
  dateofbirth: string,
  Height: number,
  playerlevel: {
    id: number,
    documentId: string,
    Name: string
  },
  teams: [{
    id: number,
    documentId: string,
    Name: string
  }],
  traininggroups: [{
    id: number,
    documentId: string,
    Name: string
  }],
  Material: [{
    __component: string,
    id: number,
    Racket: string,
    Rubberfront: string,
    Rubberback: string
  }],
  Battlebook: [{
    __component: string,
    id: number,
    Name: string,
    Note: string
  }],
  match_analyses: [{
    id: number,
    documentId: string,
    sets: Array,
    winner: string,
    finalScore: Object,
    timestamp: string,
    matchHistory: Array
  }],
  playerProgresses: [{
    id: number,
    documentId: string,
    completedExercises: number[],
    lastUpdated: string,
    mastered: boolean
  }]
}
```

### **API-Endpunkte**
- GET `/api/players?filters[documentId][$eq]=${documentId}&populate=*`
- PUT `/api/players/${documentId}`
- GET `/api/players?populate[match_analyses][populate]=*&populate[playerProgresses][populate]=*`

### **Besonderheiten**
1. Spielerprofil:
   - Vollständige Verwaltung persönlicher Daten
   - Integration mit Trainingsgruppen und Teams
   - Verwaltung von Ausrüstung und Material

2. Fortschrittsverfolgung:
   - Tracking von Trainingsfortschritten
   - Match-Analysen mit detaillierter Historie
   - Battlebook für Gegneranalysen

3. Datenverarbeitung:
   - Verwendung von documentId für alle API-Aufrufe
   - Verschachtelte Datenstrukturen mit Beziehungen
   - Automatische Aktualisierung von Zeitstempeln

### Wichtige Hinweise
- Immer die `documentId` zum Filtern von Clubs verwenden, nicht die numerische `id`
- Die Spieler sind direkt in der Club-Antwort unter `Players` verfügbar
- Beim Anzeigen von Spielern immer den aktiven Club berücksichtigen
- Die Beziehung wird vom Club verwaltet, nicht vom Spieler
- In der Spieler-Detailansicht muss geprüft werden, ob der aktive Club Zugriff auf den Spieler hat

### Zugriffskontrolle
```javascript
// Prüfen ob ein Spieler zum aktiven Club gehört
const checkPlayerAccess = async (playerDocumentId, activeClubDocumentId) => {
  const clubResponse = await api.get(`/clubs?filters[documentId][$eq]=${activeClubDocumentId}&populate=Players`)
  const clubPlayers = clubResponse.data[0]?.Players || []
  return clubPlayers.some(player => player.documentId === playerDocumentId)
}

// Verwendung in der Spieler-Detailansicht
if (!await checkPlayerAccess(playerDocumentId, activeClub.documentId)) {
  // Zugriff verweigern und zur Übersicht zurückleiten
  router.push('/player')
  toast.add({
    severity: 'error',
    summary: 'Zugriff verweigert',
    detail: 'Sie haben keine Berechtigung diesen 
    Spieler anzuzeigen',
    life: 3000
  })
}

### Code-Beispiel
```

# Projekt-Umfang

## Aktuelle Features

### Übungsverwaltung
- Kompakte Listenansicht für Übungen mit effizienter Platznutzung
- Kategorisierung und Tagging von Übungen
- Schnellzugriff auf Übungsbeschreibungen via Info-Icon
- Drag & Drop Funktionalität für Übungsreihenfolge
- Zeitmanagement mit visueller Rückmeldung bei Überschreitung der üblichen Trainingsdauer
- Sticky-Positionierung der ausgewählten Übungen für bessere Übersicht

### Training

## Design-Entscheidungen

### Farbschema und Theming
- Verwendung von CSS-Variablen für konsistente Farbgebung (--text-color, --surface-0, etc.)
- Dunkles Theme als Basis mit kontrastreichem Text für optimale Lesbarkeit
- Einheitliche Textfarben über die gesamte Anwendung für bessere UX

### Benutzerinteraktion
- Klare visuelle Rückmeldung bei Hover-Zuständen
- Konsistente Klickbereiche für bessere Bedienbarkeit
- Eindeutige Aktions-Buttons mit Icons für intuitive Bedienung

## Funktionale Anforderungen

### Übungsverwaltung
- Einfaches Hinzufügen und Entfernen von Übungen im Training
- Drag & Drop Funktionalität für die Übungsreihenfolge
- Filter für Kategorien, Schwerpunkte und Spielerniveau

### Übungsfilter
- Dynamische Filterung der Übungen nach mehreren Kriterien
- Sofortige Aktualisierung der Übungsliste bei Filteränderungen
- Klare visuelle Darstellung der aktiven Filter

## **Testing Guidelines**

### **Test-Implementierung am Beispiel TrainingForm**

#### 1. Mock-Setup
```typescript
// Toast-Service Mock
const mockToastService = {
  add: vi.fn()
}

// API Mock mit präzisen URL-Matches
vi.mock('~/services/api', () => ({
  api: {
    get: vi.fn((url) => {
      if (url === '/exercises?populate=*') {
        return Promise.resolve({
          data: [
            { id: 1, documentId: 'exercise1', Name: 'Übung 1', Minutes: 30 },
            { id: 2, documentId: 'exercise2', Name: 'Übung 2', Minutes: 45 }
          ]
        })
      }
      // ... weitere URL-Matches
    }),
    post: vi.fn()
  }
}))
```

#### 2. Komponenten-Setup
```typescript
beforeEach(async () => {
  wrapper = mount(TrainingForm, {
    global: {
      plugins: [pinia, PrimeVue, ToastService],
      stubs: {
        'ClientOnly': true,
        'ExerciseFilter': true,
        'Calendar': {
          template: `<input type="date" :value="modelValue" @input="$emit('update:modelValue', $event.target.value)" />`,
          props: ['modelValue']
        },
        // ... weitere Stubs
      },
      provide: {
        [Symbol.for('primevue.usetoast')]: mockToastService
      }
    }
  })
})
```

#### 3. Testfälle für TrainingForm
1. **Basis-Funktionalität**
   - Erfolgreiches Mounting
   - Formular-Rendering
   - Vorhandensein erforderlicher Felder

2. **Daten-Laden**
   - Laden der Übungsdaten
   - Laden von Template-Trainings
   - Korrekte API-Aufrufe

3. **Benutzerinteraktion**
   - Reaktion auf Eingaben
   - Speichern von Trainings
   - API-Integration beim Speichern

4. **Erfolgsmeldungen**
   - Korrekte Toast-Meldungen
   - API-Aufruf-Validierung

#### 4. Best Practices für TrainingForm Tests
1. **Mock-Struktur**
   - Einheitliche Toast-Service-Mocks
   - Präzise API-URL-Matches
   - Realistische Datenstrukturen

2. **Komponenten-Setup**
   - Korrekte Plugin-Integration
   - Sinnvolle Stubs
   - Toast-Service-Bereitstellung

3. **Asynchrone Tests**
   - Korrektes Warten auf Updates
   - Mehrfache nextTick-Aufrufe
   - Timeout für langsame Operationen

4. **Assertions**
   - Überprüfung von API-Aufrufen
   - Validierung von Toast-Meldungen
   - Verifizierung von Datenstrukturen

#### 5. Spezielle Überlegungen
1. **API-Integration**
   - Verwendung von documentId
   - Korrekte Datenstrukturen
   - Fehlerbehandlung

2. **Toast-Meldungen**
   - Erfolgs- und Fehlermeldungen
   - Korrekte Meldungsstruktur
   - Lebensdauer der Meldungen

3. **Formular-Handling**
   - Direkte State-Manipulation
   - Event-Handling
   - Asynchrone Updates

### **Git Hooks**
- Pre-commit Hook via Husky:
  - Automatische Ausführung der Unit Tests (`npm run test:unit`)
  - Automatische Lint-Prüfung (`npm run lint`)
  - Commits werden nur bei erfolgreichen Tests und Lint-Checks zugelassen

## **Mandanten-System - Implementierungsdetails**

### **Phasenplan**

#### Phase 1: Grundlegende Vereinsstruktur
1. **Strapi-Modelle**
   - Club-Modell erstellen
   - User-Modell erweitern (role, club)
   - Erste Admin-Accounts einrichten

2. **Auth-System Anpassung**
   - Auth-Store erweitern
   - Neue Rollen implementieren
   - Basis-Berechtigungssystem

3. **Migration**
   - Ersten Verein anlegen
   - Existierende Benutzer dem Verein zuordnen
   - Existierende Übungen/MÜR als "global" markieren

#### Phase 2: Vereins-Management
1. **Vereinsverwaltung**
   - Vereins-Dashboard
   - Mitgliederverwaltung
   - Vereinseinstellungen

2. **Datenverknüpfung**
   - Trainings mit Verein verknüpfen
   - Spieler mit Verein verknüpfen
   - Gegner mit Verein verknüpfen

#### Phase 3: Übungs/MÜR-Workflow
1. **Freigabe-System**
   - Status-System für Übungen/MÜR
   - Freigabe-Workflow
   - Benachrichtigungssystem

2. **Vereinsspezifische Ansichten**
   - Filterung nach Vereinszugehörigkeit
   - Unterscheidung global/vereinsspezifisch

### **Datenmodelle**

#### Club (Verein)
```javascript
{
  Name: String (required),
  ClubId: UID (targetField: Name),
  Address: String,
  Logo: Media (single),
  Email: Email,
  ClubStatus: Enum['active', 'inactive'] (default: 'active'),
  Settings: JSON,
  
  // Relationen
  Managers: Relation['plugin::users-permissions.user'] (manyToMany, inversedBy: 'clubs'),
  players: Relation['api::player.player'] (oneToMany),
  trainings: Relation['api::training.training'] (oneToMany),
  opponents: Relation['api::opponent.opponent'] (oneToMany)
}
```

#### User (Erweiterung)
```javascript
{
  ...existingFields,
  role: Enum['admin', 'manager', 'player'],
  club: Relation[Club],
  isActive: Boolean,
  lastLogin: DateTime,
  notifications: JSON,
  preferences: JSON
}
```

#### Training (Erweiterung)
```javascript
{
  ...existingFields,
  club: Relation[Club],
  visibility: Enum['club_only', 'public'],
  participants: Relation[User]
}
```

### **Berechtigungshierarchie**

#### Admin
- Voller Zugriff auf alle Funktionen
- Kann Vereine anlegen/verwalten
- Kann globale Übungen/MÜR erstellen
- Muss Übungen/MÜR von Managern freigeben
- Globale Statistiken sehen
- Vereine deaktivieren/reaktivieren
- Globale Ankündigungen erstellen

#### Manager
- Kann nur eigenen Verein verwalten
- Kann Übungen/MÜR vorschlagen (Status: 'draft' -> 'pending')
- Voller Zugriff auf Vereins-Trainings
- Kann Spieler/Gegner für den Verein verwalten
- Vereinsstatistiken sehen
- Vereinsankündigungen erstellen
- Spielerstatistiken einsehen

#### Spieler
- Nur Lesezugriff auf freigegebene Inhalte
- Sieht nur Inhalte des eigenen Vereins
- Eigene Statistiken sehen
- Vereinstrainings einsehen
- An Übungen teilnehmen

### **API-Endpoints**
```javascript
/api/clubs
/api/clubs/:documentId/statistics
/api/exercises/pending
/api/exercises/approve/:documentId
/api/clubs/:documentId/announcements
```

### **Frontend-Routes**
```javascript
/admin/clubs
/admin/pending-exercises
/club/:documentId/dashboard
/club/:documentId/members
/club/:documentId/settings
```

## **Strapi Implementation ToDo**

### Schritt-für-Schritt Anleitung für Strapi Backend

#### 1. Club (Verein) anlegen:
1. Content-Type Builder öffnen
2. "Create new collection type" wählen
3. Name: "Club"
4. Felder hinzufügen:
   - `name`: Text (required)
   - `documentId`: UID (required, unique)
   - `address`: Text
   - `logo`: Media (single file, nur Bilder)
   - `contactEmail`: Email
   - `status`: Enumeration (Werte: active, inactive)
   - `settings`: JSON

5. Relationen hinzufügen:
   - Relation zu User (managers): Many-to-Many
   - Relation zu User (players): Many-to-Many
   - Relation zu Training: One-to-Many
   - Relation zu Opponent: One-to-Many
   - Relation zu Exercise: One-to-Many
   - Relation zu MethodicalSeries: One-to-Many
   - Relation zu User (createdBy): Many-to-One

#### 2. User erweitern:
1. Users & Permissions Plugin öffnen
2. Neue Felder hinzufügen:
   - `role`: Enumeration (Werte: admin, manager, player)
   - `isActive`: Boolean (default: true)
   - `lastLogin`: DateTime
   - `notifications`: JSON
   - `preferences`: JSON

3. Relation hinzufügen:
   - Relation zu Club: Many-to-One

#### 3. Exercise erweitern:
1. Zum bestehenden Exercise-Modell gehen
2. Neue Felder hinzufügen:
   - `status`: Enumeration (Werte: draft, pending, approved, rejected)
   - `visibility`: Enumeration (Werte: club_only, public)

3. Relationen hinzufügen:
   - Relation zu Club: Many-to-One
   - Relation zu User (approvedBy): Many-to-One
   - Relation zu User (createdBy): Many-to-One

#### 4. Training erweitern:
1. Zum bestehenden Training-Modell gehen
2. Neue Felder hinzufügen:
   - `visibility`: Enumeration (Werte: club_only, public)

3. Relationen hinzufügen:
   - Relation zu Club: Many-to-One
   - Relation zu User (participants): Many-to-Many
   - Relation zu User (createdBy): Many-to-One

#### 5. Opponent erweitern:
1. Zum bestehenden Opponent-Modell gehen
2. Relationen hinzufügen:
   - Relation zu Club: Many-to-One
   - Relation zu User (createdBy): Many-to-One

#### 6. MethodicalSeries erweitern:
1. Zum bestehenden MethodicalSeries-Modell gehen
2. Neue Felder hinzufügen:
   - `status`: Enumeration (Werte: draft, pending, approved, rejected)
   - `visibility`: Enumeration (Werte: club_only, public)

3. Relationen hinzufügen:
   - Relation zu Club: Many-to-One
   - Relation zu User (approvedBy): Many-to-One
   - Relation zu User (createdBy): Many-to-One

### Wichtige Hinweise:
- Bei allen Relationen die "inversedBy" Felder entsprechend benennen
- Bei UID-Feldern "Enable custom input" aktivieren
- Bei Enumerationen die Default-Werte setzen
- Bei den Media-Feldern die erlaubten Typen einschränken

### Nach der Implementation:
- [ ] Club-Model testen
- [ ] User-Erweiterungen testen
- [ ] Exercise-Erweiterungen testen
- [ ] Training-Erweiterungen testen
- [ ] Opponent-Erweiterungen testen
- [ ] MethodicalSeries-Erweiterungen testen
- [ ] Berechtigungen für alle Modelle setzen
- [ ] API-Endpoints testen

## **Club Implementation - Status**

### Implementierte Features
1. **Strapi Model**
   - Name: Text (required)
   - ClubId: UID (targetField: Name)
   - Address: String (formatiert aus street, number, zip, city)
   - Logo: Media (single)
   - Email: Email
   - ClubStatus: Enum['active', 'inactive'] (default: 'active')
   - Settings: JSON

2. **Relationen**
   - Managers: Many-to-Many mit users-permissions.user
   - Players: One-to-Many mit player
   - Trainings: One-to-Many mit training
   - Opponents: One-to-Many mit opponent

3. **API Tests**
   - ✅ GET /clubs (Liste aller Clubs)
   - ✅ GET /clubs/:id (Club-Details)
   - ✅ POST /clubs (Neuen Club erstellen)
   - ✅ PUT /clubs/:id (Club aktualisieren)
   - ✅ DELETE /clubs/:id (Club löschen)

4. **Club-Erstellungsformular**
   - ✅ Responsive Design mit PrimeVue Komponenten
   - ✅ Validierung aller Pflichtfelder (Name, Email, Status, Manager)
   - ✅ Manager-Auswahl via Dropdown (Benutzer mit Manager-Rolle)
   - ✅ Automatische ClubId-Generierung aus dem Namen (URL-freundlich)
   - ✅ Adressverwaltung mit Straße, Hausnummer, PLZ, Stadt
   - ✅ Konvertierung der Adressfelder in formatierten String für API
   - ✅ Logo-Upload mit Bildvorschau
   - ✅ Status-Auswahl (active/inactive)
   - ✅ Fehlerbehandlung und Benutzer-Feedback
   - ✅ Dark Theme Integration

5. **Club-Listing**
   - ✅ DataTable mit Pagination und Sortierung
   - ✅ Anzeige von Name, Status und Email
   - ✅ Status-Indikator mit farblichen Tags (active/inactive)
   - ✅ Direkte Links zu Club-Details
   - ✅ Bearbeiten- und Löschen-Aktionen
   - ✅ Lösch-Bestätigungsdialog
   - ✅ Rollenbasierte Aktionsbuttons (nur für Admin/Manager)
   - ✅ Responsive Layout
   - ✅ Dark Theme Integration

### Wichtige Entscheidungen
1. Übungen (Exercises) und MÜR sind global verfügbar, nicht club-spezifisch
2. ClubId statt documentId für bessere Namensklarheit
3. Großschreibung der Feldnamen für Konsistenz mit Strapi v5
4. Keine createdBy Relation, da nicht benötigt
5. Manager-Zuweisung über documentId statt id für Strapi v5 Kompatibilität
6. Verwendung von PrimeVue für einheitliches UI/UX
7. Adresse wird als formatierter String gespeichert, nicht als JSON-Objekt
8. Direkte Verwendung der API-Datenstruktur in DataTable ohne Transformation

### Nächste Schritte
- [ ] Club-Edit Komponente implementieren
- [ ] Berechtigungssystem implementieren
- [ ] Club-spezifische Ansichten entwickeln
- [ ] Migration existierender Daten planen

## Multi-Tenant System
- Implementierung eines Club-basierten Multi-Tenant Systems
- Jeder Club hat seine eigenen Benutzer, Daten und Einstellungen
- Benutzer können verschiedene Rollen haben (Admin, Manager, Player)

### Club Management
- Clubs können erstellt, bearbeitet und gelöscht werden
- Jeder Club hat folgende Attribute:
  - Name (wird als URL-freundliche documentId verwendet)
  - Email
  - Status (active/inactive)
  - Logo (optional)
  - Adresse (Straße, Hausnummer, PLZ, Stadt)
  - Manager (Benutzer mit Manager-Rolle)

### Manager-System
- Ein Manager kann mehrere Clubs betreuen
- Manager sind Benutzer mit der Rolle "Manager" oder "Admin"
- Beziehungen:
  - Club -> Manager: Many-to-One
  - Manager -> Clubs: One-to-Many

### Offene Punkte
- Frontend-Lösung für die Anzeige und Verwaltung mehrerer Clubs pro Manager
  - Dashboard für Manager mit Übersicht ihrer Clubs
  - Schnelle Umschaltung zwischen den verwalteten Clubs
  - Statusanzeige für jeden verwalteten Club

### Technische Implementierung
- Strapi v5 Backend
- Nuxt 3 Frontend
- PrimeVue UI-Komponenten
- Authentifizierung über JWT
- Dokumentbasierte IDs für bessere URL-Struktur

### Berechtigungen
- Nur Admins und Manager können Clubs erstellen/bearbeiten
- Manager können nur ihre zugewiesenen Clubs verwalten
- Spieler sind einem Club zugeordnet

### Datenmodell
#### Club
- documentId (generiert aus Name)
- Name
- Email
- Status
- Logo (Media)
- Address {
  - street
  - number
  - zip
  - city
}
- Manager (Relation zu User)

### Implementierte Features
1. Club-Verwaltung:
   - Übersichtsseite mit DataTable
   - Erstellung neuer Clubs mit validiertem Formular
   - Manager-Zuweisung über Dropdown
   - Automatische documentId-Generierung
   - Status-Management (active/inactive)

2. Manager-Integration:
   - Filterung der verfügbaren Manager (nur Admin und Manager-Rolle)
   - Beziehung zwischen Club und Manager
   - Mehrere Clubs pro Manager möglich

3. UI/UX:
   - Responsive Design
   - Form-Validierung
   - Fehlerbehandlung
   - Benutzerfreundliche Nachrichten
   - Dark Theme Integration

## **Multi-Club Management - Wichtige Hinweise**

### **Club-Switching**
- Manager können mehreren Vereinen zugeordnet sein
- Benötigt Club-Switcher in der Navigation
- Aktiver Club muss im State gespeichert werden
- Alle Datenabfragen müssen den aktiven Club berücksichtigen

### **Daten-Isolation**
1. **Globale Daten**
   - Übungen und deren Bilder sind global verfügbar
   - Methodische Reihen sind global
   - Kategorien und Schwerpunkte sind global

2. **Club-spezifische Daten**
   - Trainings sind club-spezifisch
   - Spieler sind club-spezifisch
   - Gegner sind club-spezifisch
   - Spieler- und Gegnerbilder müssen club-spezifisch sein ODER entfernt werden

### **Nächste Implementierungsschritte**
1. Club-Switcher
   - Dropdown in der Navigation
   - Speicherung des aktiven Clubs
   - API-Middleware für Club-Context

2. Daten-Isolation
   - Anpassung der API-Aufrufe für Trainings
   - Anpassung der API-Aufrufe für Spieler
   - Anpassung der API-Aufrufe für Gegner
   - Entscheidung über Bilder bei Spielern/Gegnern

3. UI/UX
   - Anzeige des aktiven Clubs
   - Feedback bei Club-Wechsel
   - Laden der club-spezifischen Daten

### **Offene Entscheidungen**
- [ ] Entscheidung über Bilder bei Spielern/Gegnern:
  - Option 1: Komplett entfernen
  - Option 2: Club-spezifische Speicherung
  - Option 3: Temporäre Deaktivierung bis Lösung gefunden

## **Clubs - Implementierungsdetails**

### **Datenstruktur**
```javascript
club: {
  id: number,
  documentId: string,
  Name: string,
  ClubStatus: string, // 'active' | 'inactive'
  Managers: [{
    id: number,
    username: string
  }]
}
```

### **API-Endpunkte**
- GET `/api/clubs?populate=Managers`
- POST `/api/clubs`
- GET `/api/clubs/${documentId}`
- PUT `/api/clubs/${documentId}`
- DELETE `/api/clubs/${id}`

### **Implementierte Features**
1. Club-Übersicht:
   - Tabellarische Darstellung aller Vereine
   - Sortierbare Spalten (Name, Status, Manager)
   - Paginierung (5, 10, 20, 50 Einträge)
   - Rollenbasierte Berechtigungen (Admin/Authenticated)
   - Schnellzugriff auf Details und Bearbeitung

2. Club-Verwaltung:
   - Vollständiges CRUD-Interface
   - Status-Management (aktiv/inaktiv)
   - Manager-Zuweisung
   - Validierung aller Eingaben
   - Bestätigungsdialoge für kritische Aktionen

3. Berechtigungen:
   - Nur authentifizierte Benutzer können Clubs erstellen
   - Admin-Rechte für Lösch- und Bearbeitungsfunktionen
   - Eingeschränkte Ansicht für nicht-authentifizierte Benutzer

### **Geplante Erweiterungen**
1. Team-Integration:
   - Verwaltung von Teams innerhalb der Clubs
   - Team-Hierarchie und Beziehungen

2. Spieler-Verknüpfung:
   - Zuordnung von Spielern zu Clubs
   - Spielertransfer-Management

3. Club-Statistiken:
   - Leistungsübersicht
   - Mitgliederstatistiken
   - Trainingsauswertungen

4. Erweiterte Berechtigungen:
   - Club-Manager-Rollen
   - Team-Manager-Hierarchie
   - Differenzierte Zugriffsrechte

## **Abgeschlossene Migrationen**
- Spieler zu Club-Relation erfolgreich migriert
- Gegner zu Club-Relation manuell migriert (7 Gegner zum TTC Bammental)

### **API-Struktur**
- Strapi v5 API-Endpunkte geben Daten direkt im Objekt zurück (nicht unter attributes)
- Beispiel Club-Response:
```javascript
{
  id: number,
  documentId: string,
  Name: string,
  ClubId: string,
  Address: string,
  Email: string,
  ClubStatus: 'active' | 'inactive',
  Settings: object,
  Managers: Array
}
```

### **Club-Switcher**
- Implementiert in der Hauptnavigation
- Styling:
  - Dunkles Theme (surface-800 Hintergrund)
  - Weiße Schrift (surface-0)
  - Hover-Effekte mit helleren Grautönen
  - Responsive Design für mobile Ansicht
- Funktionalität:
  - Automatisches Laden der verfügbaren Clubs
  - Persistenz der Club-Auswahl im localStorage
  - Bidirektionale Synchronisation mit dem Store

### **Abgeschlossene Migrationen**
- Spieler zu Club-Relation erfolgreich migriert
- Gegner zu Club-Relation manuell migriert (7 Gegner zum TTC Bammental)

### **Nächste Implementierungsschritte**
1. Daten-Isolation
   - Anpassung der API-Aufrufe für Trainings
   - Anpassung der API-Aufrufe für Spieler
   - Anpassung der API-Aufrufe für Gegner
   - Entscheidung über Bilder bei Spielern/Gegnern

2. UI/UX
   - Feedback bei Club-Wechsel
   - Laden der club-spezifischen Daten
   - Optimierung der mobilen Ansicht

## Club-Spieler Beziehung

Die Beziehung zwischen Clubs und Spielern ist wie folgt strukturiert:

### Datenmodell
- Ein Club hat eine oneToMany-Beziehung zu Spielern
- Die Beziehung wird im Club-Modell als `Players` definiert
- Spieler werden über ihre ID mit dem Club verknüpft

### API-Zugriff
- Um die Spieler eines Clubs zu laden:
  ```javascript
  // Club über documentId finden und Spieler laden
  GET /api/clubs?filters[documentId][$eq]=${clubDocumentId}&populate=Players
  ```
- Die Antwort enthält den Club mit seinen Spielern in der Struktur:
  ```javascript
  {
    data: [{
      id: number,
      documentId: string,
      Name: string,
      Players: [
        {
          id: number,
          documentId: string,
          firstname: string,
          Name: string,
          // ... weitere Spielerattribute
        }
      ]
    }]
  }
  ```

### Wichtige Hinweise
- Immer die `documentId` zum Filtern von Clubs verwenden, nicht die numerische `id`
- Die Spieler sind direkt in der Club-Antwort unter `Players` verfügbar
- Beim Anzeigen von Spielern immer den aktiven Club berücksichtigen
- Die Beziehung wird vom Club verwaltet, nicht vom Spieler
- In der Spieler-Detailansicht muss geprüft werden, ob der aktive Club Zugriff auf den Spieler hat

### Zugriffskontrolle
```javascript
// Prüfen ob ein Spieler zum aktiven Club gehört
const checkPlayerAccess = async (playerDocumentId, activeClubDocumentId) => {
  const clubResponse = await api.get(`/clubs?filters[documentId][$eq]=${activeClubDocumentId}&populate=Players`)
  const clubPlayers = clubResponse.data[0]?.Players || []
  return clubPlayers.some(player => player.documentId === playerDocumentId)
}

// Verwendung in der Spieler-Detailansicht
if (!await checkPlayerAccess(playerDocumentId, activeClub.documentId)) {
  // Zugriff verweigern und zur Übersicht zurückleiten
  router.push('/player')
  toast.add({
    severity: 'error',
    summary: 'Zugriff verweigert',
    detail: 'Sie haben keine Berechtigung diesen 
    Spieler anzuzeigen',
    life: 3000
  })
}

### Code-Beispiel