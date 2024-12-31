# Trainings-Management System - Project Scope

## **Project Overview**
Ein System zur Verwaltung von Trainingseinheiten, methodischen Reihen, Spielern und Gegnern.

## **Core Objectives**
1. Verwaltung von Trainingseinheiten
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
  - Ausnahmen müssen explizit dokumentiert werden

### **Functions**
- CRUD-Operationen für Trainings
- CRUD-Operationen für methodische Reihen
- Spieler- und Gegnerverwaltung
- Dokumentenbasierte ID-Verwaltung

### **UI Features**
- Responsive Design
- Dynamische Routing-Struktur mit [id] und [documentId] Pattern
- Detailansichten für alle Hauptentitäten

### **User Features**
- Trainings erstellen und bearbeiten
- Methodische Reihen verwalten
- Spieler- und Gegnerprofile pflegen

## **Data Structures**
- Trainings
- Methodische Reihen
- Spieler
- Gegner