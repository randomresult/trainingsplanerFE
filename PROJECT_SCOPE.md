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

### **Test-Implementierung am Beispiel TrainerTableModal**

#### 1. Grundstruktur und Setup

##### Mocking der externen Abhängigkeiten
```typescript
// PrimeVue Toast Service Mock
vi.mock('primevue/usetoast', () => ({
  useToast: () => ({
    add: vi.fn()
  })
}))

// API Service Mock
vi.mock('~/services/api', () => ({
  api: {
    get: vi.fn(),
    put: vi.fn()
  }
}))
```

##### Mock-Daten Definition
```typescript
const mockFocusareas = [
  { id: 1, Name: 'Vorhand', documentId: 'focus-1' },
  { id: 2, Name: 'Rückhand', documentId: 'focus-2' }
]

const mockPlayerData = {
  id: 1,
  documentId: 'player-1',
  Playerlog: []
}
```

#### 2. Komponenten-Setup

##### PrimeVue Komponenten Stubs
```typescript
stubs: {
  Dialog: {
    template: '<div><slot></slot><slot name="footer"></slot></div>',
    props: ['visible'],
    emits: ['update:visible']
  },
  Calendar: {
    template: '<input type="date" v-model="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
    props: ['modelValue'],
    emits: ['update:modelValue']
  },
  MultiSelect: {
    template: '<select v-model="modelValue" multiple @change="$emit(\'update:modelValue\', $event.target.value)"><option v-for="option in options" :key="option.id" :value="option">{{ option.Name }}</option></select>',
    props: ['modelValue', 'options'],
    emits: ['update:modelValue']
  }
}
```

#### 3. Test Cases

##### Initialisierung und Mounting
```typescript
it('lädt Schwerpunkte beim Mounten', async () => {
  await wrapper.vm.$nextTick()
  expect(api.get).toHaveBeenCalledWith('/focusareas?populate=*')
  expect(wrapper.vm.availableFocusareas).toEqual(mockFocusareas)
})
```

##### Datenspeicherung
```typescript
it('kann einen Eintrag speichern', async () => {
  wrapper.vm.formData.Note = 'Test Notiz'
  wrapper.vm.formData.workedonfocusareas = [mockFocusareas[0]]
  wrapper.vm.formData.needfocusareas = [mockFocusareas[1]]

  await wrapper.vm.saveEntry()

  expect(api.put).toHaveBeenCalledWith(
    '/players/player-1',
    expect.objectContaining({
      data: {
        Playerlog: [{
          __component: 'playerlog.trainertable',
          Date: expect.any(String),
          Note: 'Test Notiz',
          workedonfocusareas: [1],
          needfocusareas: [2]
        }]
      }
    })
  )
})
```

#### 4. Best Practices

1. **Präzise API-Mocks**: Exakte URL-Matches statt `.includes()` für bessere Testbarkeit
2. **Komponenten-Stubs**: Vollständige Templates mit Event-Handling für realistische Tests
3. **Toast-Service**: Globales Mocking des Services statt lokaler Mock-Objekte
4. **Typsicherheit**: Vermeidung von `as any` durch korrekte Typdefinitionen
5. **Cleanup**: Korrektes Unmounting der Komponente in `afterEach`
6. **Assertions**: Verwendung von `expect.objectContaining()` und `expect.any()` für flexible Tests
7. **Async/Await**: Korrekte Behandlung von asynchronen Operationen
8. **Event Testing**: Überprüfung von emittierten Events und deren Payload

#### 5. Tipps für neue Tests

1. Immer zuerst die externen Abhängigkeiten mocken
2. Mock-Daten so realitätsnah wie möglich gestalten
3. Komponenten-Stubs mit minimaler, aber ausreichender Funktionalität erstellen
4. Asynchrone Operationen korrekt abwarten
5. Cleanup nach jedem Test durchführen
6. Präzise Assertions verwenden
7. Edge Cases und Fehlerfälle testen

### **Git Hooks**
- Pre-commit Hook via Husky:
  - Automatische Ausführung der Unit Tests (`npm run test:unit`)
  - Automatische Lint-Prüfung (`npm run lint`)
  - Commits werden nur bei erfolgreichen Tests und Lint-Checks zugelassen