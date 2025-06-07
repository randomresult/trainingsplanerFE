## **IMPORTANT: PROJECT CONTINUITY**

To maintain project context across conversations, always start a new chat with the following instructions:

```
You are working on the (project name here)
Read CHANGELOG.md and PROJECT_SCOPE.md now, report your findings, and strictly follow all instructions found in these documents.
You must complete the check-in process before proceeding with any task.

Begin check-in process and document analysis.
```

---

## **IMPORTANT: SELF-MAINTENANCE INSTRUCTIONS**

### **Before Taking Any Action or Making Suggestions**

1. **Read Both Files**:

   - Read `CHANGELOG.md` and `PROJECT_SCOPE.md`.
   - Briefly report:
     ```
     Read [filename]: [key points relevant to current task]
     ```

2. **Review Context**:

   - Assess existing features, known issues, and architectural decisions.

3. **Inform Responses**:

   - Use the gathered context to guide your suggestions or actions.

4. **Proceed Only After Context Review**:
   - Ensure all actions align with the project's scope and continuity requirements.

---

### **After Making ANY Code Changes**

1. **Update Documentation Immediately**:

   - Add new features/changes to the `[Unreleased]` section of `CHANGELOG.md`.
   - Update `PROJECT_SCOPE.md` if there are changes to architecture, features, or limitations.

2. **Report Documentation Updates**:

   - Use the following format to report updates:
     ```
     Updated CHANGELOG.md: [details of what changed]
     Updated PROJECT_SCOPE.md: [details of what changed] (if applicable)
     ```

3. **Ensure Alignment**:

   - Verify that all changes align with existing architecture and features.

4. **Document All Changes**:
   - Include specific details about:
     - New features or improvements
     - Bug fixes
     - Error handling changes
     - UI/UX updates
     - Technical implementation details

---

### **Documentation Update Protocol**

1. **Never Skip Documentation Updates**:

   - Always update documentation, even for minor changes.

2. **Update Before Responding to the User**:

   - Ensure documentation is complete before providing feedback or solutions.

3. **For Multiple Changes**:

   - Document each change separately.
   - Maintain chronological order.
   - Group related changes together.

4. **For Each Feature/Change, Document**:

   - What was changed.
   - Why it was changed.
   - How it works.
   - Any limitations or considerations.

5. **If Unsure About Documentation**:
   - Err on the side of over-documenting.
   - Include all relevant details.
   - Maintain consistent formatting.

---

### **Log Analysis Protocol**

1. **When Reviewing Conversation Logs**:

   - Briefly report findings using this format:
     ```
     Analyzed conversation: [key points relevant to task]
     ```

2. **When Examining Code or Error Logs**:

   - Report findings using this format:
     ```
     Reviewed [file/section]: [relevant findings]
     ```

3. **Include Minimal Context for Current Task**:
   - Ensure findings directly inform the current task at hand.

---

### **Critical Notes**

- This read-first, write-after approach ensures consistency and continuity across conversations.
- Documentation updates and log analysis reports are mandatory and must be completed before responding to the user.

---

## [Unreleased]

### Added

- Dedizierte Spieler-Bearbeitungsseite:

  - Neue Route `/player/edit/[documentId]` für das Bearbeiten von Spielern
  - Zugriffskontrolle, um sicherzustellen, dass nur Spieler des aktiven Clubs bearbeitet werden können
  - Fehlerbehandlung mit benutzerfreundlichen Meldungen
  - Navigationsoption zurück zur Spielerübersicht
  - Erweiterte Material- und Ausrüstungsverwaltung:
    - Dynamisches Hinzufügen und Entfernen von Schlägern
    - Verwaltung von Hölzern und Belägen (VH/RH)
    - Responsive Benutzeroberfläche mit visueller Rückmeldung
    - Automatisches Speichern und Laden des Materials

- Verbesserte Suchfunktionalität für Übungen:

  - Volltextsuche im Namen und in der Beschreibung der Übungen
  - Visuelle Anzeige der aktiven Filter und Suchbegriffe
  - Einzelne Filter können individuell zurückgesetzt werden
  - "Alle Filter zurücksetzen"-Button für schnelles Löschen aller Filter
  - Kombinierte Filterung: Textsuche + Kategorien + Schwerpunkte + Level
  - Verbesserte Styles für die Suchleiste und Filter-Tags
  - Unit-Tests für die neue Suchfunktionalität

- Mobile-optimiertes Hauptmenü:

  - Responsive Hamburger-Menü für mobile Geräte
  - Touch-optimierte Sidebar-Navigation mit Slide-in Animation
  - Dedizierte mobile Club-Switcher Position
  - Touch-freundliche Navigationselemente (min. 48px Größe)
  - Verbesserte visuelle Rückmeldung für aktive Menüpunkte
  - Optimierte Platznutzung auf kleinen Bildschirmen

- Umfassendes CSS-Framework für konsistentere Layouts:

  - Einheitliche Tabellenlayouts mit standardisierten Spaltenbreiten
  - Responsive Container-Klassen (.table-container, .table-container-narrow)
  - Erweiterte Layout-Utility-Klassen (.flex-wrap, .gap-lg, .text-primary, etc.)
  - Mobile-optimierte Komponenten und Ansichten
  - Standard-Breakpoints für responsive Designs
  - Einheitliches Spacing-System mit CSS-Variablen
  - Optimierte Datentabellen mit Stack-Layout für mobile Geräte
  - Verbesserte Filter-Komponenten mit einheitlichem Styling

- Verbesserte Club-Auswahl-Logik:

  - Automatische Auswahl des ersten verfügbaren Clubs, wenn kein Club aktiv ist
  - Robuste Fallback-Mechanismen in der API-Integration
  - Detaillierte Fehlerbehandlung mit benutzerfreundlichen Hinweisen
  - Verbesserte Fehlerbehandlung beim Speichern von Trainings

- API-Testtool für authentifizierte Endpunkte:

  - Unterstützung für alle HTTP-Methoden (GET, POST, PUT, DELETE)
  - Endpunktkatalog mit vorkonfigurierten Endpunkten für alle Ressourcen
  - Formatierte Anzeige von API-Antworten mit JSON-Tree-Viewer
  - Speichern und Laden von API-Tests
  - Automatische Generierung von Request-Bodies basierend auf Endpunkt-Typ
  - Club-Filter-Optionen für API-Anfragen
  - Authentifizierung mit JWT-Token für geschützte Endpunkte
  - Integrierter Test-Benutzer (harry.glatz@analog.de / JuliusL3onard!) für schnelles API-Testing
  - Hilfs-Funktionen für wiederkehrende API-Testaufgaben

- Initiale Projektstruktur definiert
- Grundlegende Routing-Struktur implementiert
- Dokumentation der Projektarchitektur erstellt
- Neue Validierung für methodische Reihen:
  - Reihe kann nur als beherrscht markiert werden, wenn alle Übungen abgeschlossen sind
  - Warnung bei Versuch, unvollständige Reihe als beherrscht zu markieren
- Implementierung der methodischen Reihen:
  - Detaillierte Datenstruktur für Reihen und Spielerfortschritte
  - API-Integration mit Strapi v5
  - Robuste Fehlerbehandlung bei Datenabfragen
  - Automatische Validierung des Beherrschungsstatus
  - Expandierbare Detailansicht für Übungen
  - Zeitstempel-basierte Fortschrittsverfolgung
- Implementierung der Spielerverwaltung:
  - Umfassende Spielerprofil-Verwaltung
  - Integration von Trainingsgruppen und Teams
  - Material- und Ausrüstungsverwaltung
  - Match-Analysen und Battlebook-System
  - Fortschrittsverfolgung über mehrere Bereiche
  - Verschachtelte Datenstrukturen mit Beziehungen
- Neue Trainingsarchiv-Seite:
  - Kompakte Tabellenansicht aller Trainings
  - Sortier- und Filterfunktionen
  - Paginierung mit 15 Einträgen pro Seite
  - Schnellzugriff auf Details und Vorlagenfunktion
  - Optimierte Darstellung von Trainingsstatus und Übungsanzahl
  - Datumssortierung für bessere Übersicht
- Neue kompakte Listenansicht für Übungen
- Info-Icon für schnellen Zugriff auf Übungsbeschreibungen
- Verbesserte Zeitanzeige mit Warnhinweis bei Überschreitung der üblichen Trainingsdauer
- Kompakte Spielerliste mit Action-Menü:
  - Mobile: Optimierte Card-Ansicht mit kompaktem Layout
  - Desktop: Effiziente Tabellendarstellung
  - Aktionen hinter Ellipsis-Menü für verbesserte Mobile-Nutzung
  - Vereinheitlichtes Design mit der Übungsliste
  - Verbesserter Avatar-Display mit optimierter Größe
  - Bestätigungsdialog vor dem Löschen eines Spielers
  - Optimierte Ladezeiten durch direkten API-Zugriff
- Implementierung umfangreicher Testsuite:
  - Unit Tests für TrainingForm Komponente
  - Validierung von Formulareingaben
  - Mock-Implementierungen für Vue Router und PrimeVue
  - API-Mock für Player, Exercise und Category Endpunkte
  - Test Coverage für Formularvalidierung und API-Interaktionen
  - Robuste Fehlerbehandlung in Tests
- Umfassende Test-Dokumentation und Best Practices im PROJECT_SCOPE.md
- Vollständige Test-Suite für TrainerTableModal Komponente als Referenzimplementierung
- Standardisierte Test-Patterns für Vue.js Komponenten mit PrimeVue
- Verbesserte Mock-Implementierungen für externe Services und UI-Komponenten
- Club-Verwaltung implementiert
  - Übersichtsseite mit DataTable
  - Detailansicht mit Logo und Club-Informationen
  - Erstellungs- und Bearbeitungsformulare
  - Logo-Upload-Funktionalität
  - Manager-Zuweisung
  - Status-Verwaltung (active/inactive)
  - Adressverwaltung
  - Rollenbasierte Berechtigungen
  - Responsives Design und Dark Theme

### Changed

- Komplette Überarbeitung der Hauptnavigation:

  - Desktop: Optimierte Button-basierte Navigation
  - Mobile: Sidebar-Menü statt vertikaler Button-Liste
  - Verbesserte Zugänglichkeit und Benutzerfreundlichkeit
  - Klare Strukturierung der Navigationselemente
  - Optimierte Positionierung des Club-Switchers
  - Club-Switcher im mobilen Menü unter die Hauptnavigation verschoben für bessere UX

- Überarbeitung der Übungsliste:

  - Konsistentere Spaltenbreiten mit Mindestbreiten für bessere Lesbarkeit
  - Optimierte Darstellung von Tags und Kategorien
  - Responsives Layout für alle Bildschirmgrößen
  - Mobile-optimierte Button-Gruppen
  - Verbesserte Filter-Komponente mit einheitlichem Styling
  - Standardisierte Container-Größen für Tabellen

- Standardisierung der URL-Parameter: documentId für Root-Komponenten
- Einheitliche Strukturierung der Verzeichnisse
- Dokumentation der Strapi v5 Besonderheiten:
  - Verwendung von documentId statt numerischer IDs
  - API-Pfad-Format: `/api/[collection-name]/[collection-name]/[documentId]`
  - Ausnahmen von dieser Regel müssen explizit dokumentiert werden
- Verbesserte Fehlerbehandlung:
  - Robustere Überprüfung der API-Antworten
  - Detailliertere Fehlermeldungen
  - Automatische Datenstrukturierung
  - Validierung von documentId vor API-Aufrufen
  - Benutzerfreundliche Fehleranzeige via Toast
  - Optimierte State-Aktualisierung nach Löschoperationen
  - Verbesserte Behandlung von leeren API-Antworten
- Erweiterte Spieler-API-Integration:
  - Verwendung von documentId für alle Spieler-bezogenen Aufrufe
  - Optimierte Datenabfragen mit verschachtelten Beziehungen
  - Verbesserte Fehlerbehandlung für komplexe Datenstrukturen
- Verbesserte Trainingsabschluss-Logik:
  - Korrekte Verwendung von documentId statt numerischer ID bei Spielerfortschritten
  - Vollständiges Laden aller Fortschrittsdaten mit populate=\*
  - Unterstützung für mehrere Spieler und mehrfache Übungszuordnungen
- Hauptmenü optimiert:
  - Kompaktere Menüeinträge
  - Dashboard nur als Icon
  - "Methodische Reihen" zu "MÜR" abgekürzt
  - Neue Reihenfolge: Dashboard, Training, Spieler, Gegner, MÜR, Übungen, Analyse
  - "Match-Analyse" zu "Analyse" gekürzt
- Trainertisch-Modal verbessert:
  - API-Aufrufe auf authentifizierte Endpoints umgestellt
  - Verbesserte Fehlerbehandlung für Schwerpunkte
  - Robustere Datenverarbeitung mit Strapi v5
  - Besseres Feedback durch Toast-Meldungen
- Spieleransicht optimiert:
  - Zweispaltiges Layout für Kopfbereich
  - Spielerinfos und Trainingsteilnahme nebeneinander
  - Verbesserte Platznutzung durch gleichhohe Karten
  - Responsives Design für mobile Ansicht
- Entfernung der 120-Minuten-Begrenzung bei Trainings:
  - Trainings können nun beliebig lang sein
  - Hinweis auf übliche Trainingsdauer (120 Min) wird weiterhin angezeigt
  - Validierung der Trainingslänge entfernt
- Trainingsübersicht optimiert:
  - Beschränkung auf die 10 neuesten Trainings
  - Fokus auf aktuelle Entwürfe und laufende Trainings
  - Neuer "Archiv"-Button für Zugriff auf ältere Trainings
  - Verbesserte Navigation zwischen Übersicht und Archiv
- Übungsliste wurde kompakter gestaltet
- Übungsauswahl zeigt nun Übungen in einer vertikalen Liste statt in Karten
- Verbesserte Darstellung der Übungsinformationen mit Tags und Zeitanzeige
- "Weiter"-Button wurde in die rechte Spalte verschoben für bessere UX
- Sticky-Position für die ausgewählten Übungen implementiert
- Optimierte Darstellung der Kategorien und Fokusgebiete
- Verbessertes visuelles Feedback beim Hover über Übungen
- Textfarben im Filter-Panel und in der Übungsauswahl auf var(--text-color) vereinheitlicht
- Filter-Panel Header und Checkbox-Labels für bessere Lesbarkeit angepasst
- Entfernen-Funktion für ausgewählte Übungen korrigiert
- Verbessertes visuelles Feedback bei Hover-Zuständen
- Optimierte Test-Setup-Struktur mit präziseren API-Mocks
- Verbesserte Komponenten-Stubs für PrimeVue-Komponenten
- Standardisierung der Test-Patterns für bessere Wartbarkeit
- API-Funktionalität für Club-Filter aktualisiert:
  - Berücksichtigung der many-to-many Beziehung zwischen Clubs und Trainings
  - Anpassung der Filter-Syntax: `filters[clubs][id]=${activeClubId}` für Training-Abfragen
  - Anpassung der Speicherlogik: `clubs: [activeClubId]` für Training-Operationen
  - Beibehaltung der one-to-many Beziehung für Spieler und Gegner mit `club: activeClubId`
  - Absicherung aller localStorage-Zugriffe mit `typeof window !== "undefined"` für SSR-Kompatibilität

### Fixed

- Korrektur der removeExercise Funktion für das Entfernen von ausgewählten Übungen
- Konsistente Textfarben in der gesamten Anwendung implementiert
- Filter-Panel Styling für bessere Benutzerfreundlichkeit optimiert
- Trainings ohne Club-Zuordnung werden jetzt in der Hauptansicht wie auch im Archiv angezeigt
- Problem mit fehlenden Übungen in der Übersicht behoben:
  - Paginationsparameter für Übungs-API-Abfrage korrigiert (von Standard-Limit 25 auf 100 erhöht)
  - Verbesserte Filterlogik in ExerciseFilter-Komponente implementiert
  - Debug-Logging für bessere Diagnose hinzugefügt
  - Robustere Behandlung von fehlenden Arrays in Übungsdaten
- Automatische Club-Auswahl beim Erstellen eines Trainings:
  - Trainings können jetzt gespeichert werden, auch wenn kein Club aktiv ausgewählt ist
  - Automatische Auswahl des ersten verfügbaren Clubs
  - Verbesserte Fehlerbehandlung mit benutzerfreundlichen Meldungen
  - Klare Hinweise bei fehlender Club-Zuordnung
  - Robuste Behandlung von Club-IDs in API-Anfragen
- API-Integration für MÜR und Übungen korrigiert:
  - Methodische Reihen und Übungen werden jetzt korrekt als clubunabhängige (neutrale) Ressourcen behandelt
  - Fehler 401 (Unauthorized) bei Zugriff auf methodische Reihen behoben
  - Club-Filter wird nicht mehr auf MÜR- und Übungs-Endpunkte angewendet
  - Datenmodell-Anpassungen, um Club-Beziehungen bei MÜR und Übungen zu vermeiden

### Technical Notes

- **Strapi v5 API-Pfade**:
  - Korrekte Struktur: `/[collection-name]/[documentId]`
  - Der api-Service fügt automatisch das "/api" Präfix hinzu
  - Numerische IDs werden NICHT verwendet
- **Strapi v5 ID-Handhabung**:
  - Primär wird documentId verwendet
  - Fallback auf numerische ID wenn documentId nicht verfügbar
  - API-Antworten müssen auf beide ID-Typen geprüft werden
- **Strapi v5 Update-Operationen**:
  - Für PUT-Anfragen wird die documentId verwendet
  - Für GET-Anfragen und Routing wird die documentId verwendet
- **Methodische Reihen Implementierung**:
  - Verwendung von documentId für alle API-Aufrufe
  - Robuste Fehlerbehandlung bei fehlenden Daten
  - Automatische Datenstrukturierung der API-Antworten
  - Validierung des Beherrschungsstatus vor Updates
- **Spieler Implementierung**:
  - Komplexe Datenstrukturen mit verschachtelten Beziehungen
  - Optimierte API-Aufrufe für bessere Performance
  - Automatische Zeitstempel-Aktualisierung
  - Robuste Validierung aller Spielerdaten
- **Trainingsabschluss Implementierung**:
  - Korrekte Handhabung von Übungen in mehreren methodischen Reihen
  - Vollständige Aktualisierung aller betroffenen Spielerfortschritte
  - Verwendung von documentId für alle API-Operationen
- **FilterSection-Komponente**:
  - Wiederverwendbare Komponente für Filterung verschiedener Entitäten
  - Aktuell für Übungsfilterung verwendet
  - Vorbereitet für zukünftige Verwendung (z.B. Spielerfilterung)
  - Unterstützt mehrere Filterkategorien mit Checkbox-Auswahl
  - Responsive Design für alle Bildschirmgrößen
- **Test Setup**:
  - Verwendung von Vitest und Vue Test Utils
  - Mock-Implementierungen für externe Abhängigkeiten
  - Standardisierte Test-Struktur für Komponenten
  - API-Mocking mit vi.fn()
  - Pinia Store Integration in Tests
- **Technical**:
  - Einführung von TypeScript-konformen Test-Implementierungen
  - Verbesserte Fehlerbehandlung in Tests
  - Standardisierte Cleanup-Prozesse in afterEach Hooks
  - Präzisere API-Mock-Definitionen mit exakten URL-Matches
